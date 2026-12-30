import { Router } from "express";
import pool from "../db.js";
import fail from "../fail.js";
import masters from "../masters.js";
import { checkMenu } from "../middleware/access.js";

const router = Router();

function findMaster(req) {
  if (!Object.hasOwn(masters, req.params.type))
    throw fail(404, "Menu master tidak ditemukan.");
  checkMenu(req.user, req.params.type);
  return { key: "id", ...masters[req.params.type] };
}

function checkCanEdit(req) {
  if (req.user.role !== "admin")
    throw fail(403, "Hanya admin yang bisa mengubah data master.");
}

function readForm(master, body) {
  const row = {};
  for (const field of master.fields) {
    const value = String(body?.[field.name] ?? "").trim();
    if (field.required && !value)
      throw fail(400, `${field.label} wajib diisi.`);
    if (field.maxLength && value.length > field.maxLength) {
      throw fail(400, `${field.label} maksimal ${field.maxLength} karakter.`);
    }
    if (field.options && !Object.hasOwn(field.options, value))
      throw fail(400, `${field.label} tidak valid.`);
    if (field.type === "number" && !(Number(value) >= 0))
      throw fail(400, `${field.label} harus angka 0 atau lebih.`);
    row[field.name] = value || null;
  }
  return row;
}

router.get("/:type", async (req, res) => {
  const { title, table, key, fields } = findMaster(req);
  const columns = fields.map((field) => field.name);
  const [rows] = await pool.query("SELECT ?? FROM ?? ORDER BY ??", [
    [...new Set([key, ...columns])],
    table,
    key,
  ]);
  res.json({ title, key, fields, rows });
});

router.post("/:type", async (req, res) => {
  const master = findMaster(req);
  checkCanEdit(req);
  const row = readForm(master, req.body);
  const [result] = await pool.query("INSERT INTO ?? SET ?", [
    master.table,
    row,
  ]);

  // Depot baru langsung punya satu blok supaya bisa menampung container
  if (req.params.type === "depot") {
    await pool.query(
      "INSERT INTO yard_blocks (yard_id, code, bays, tiers) VALUES (?, 'A', 6, 3)",
      [result.insertId],
    );
  }
  res.status(201).json({ message: `${master.title} ditambahkan.` });
});

router.put("/:type/:id", async (req, res) => {
  const master = findMaster(req);
  checkCanEdit(req);
  const row = readForm(master, req.body);
  delete row[master.key]; // kunci utama tidak ikut berubah
  await pool.query("UPDATE ?? SET ? WHERE ?? = ?", [
    master.table,
    row,
    master.key,
    req.params.id,
  ]);
  res.json({ message: `${master.title} diperbarui.` });
});

router.delete("/:type/:id", async (req, res) => {
  const master = findMaster(req);
  checkCanEdit(req);
  if (req.params.type === "depot") {
    const [used] = await pool.query(
      "SELECT id FROM container_visits WHERE yard_id = ? LIMIT 1",
      [req.params.id],
    );
    if (used.length)
      throw fail(
        409,
        "Depot ini masih punya data container, jadi tidak bisa dihapus.",
      );
    await pool.query("DELETE FROM yard_blocks WHERE yard_id = ?", [
      req.params.id,
    ]);
  }
  await pool.query("DELETE FROM ?? WHERE ?? = ?", [
    master.table,
    master.key,
    req.params.id,
  ]);
  res.json({ message: `${master.title} dihapus.` });
});

export default router;
