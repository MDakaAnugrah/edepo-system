import { Router } from "express";
import pool from "../db.js";
import fail from "../fail.js";
import { allowMenu } from "../middleware/access.js";
import { clean, findVisit, listVisits, readText } from "../visitRules.js";

const router = Router();

// ---------- Block / Unblock ----------
router.get("/block", allowMenu("block"), async (req, res) => {
  const { status, search = "", page } = req.query;
  const where = ["v.status = 'in_yard'", "v.container_no LIKE ?"];
  if (status) where.push(status === "blocked" ? "v.block_reason IS NOT NULL" : "v.block_reason IS NULL");
  const order = "v.block_reason IS NOT NULL DESC, v.id DESC";
  res.json(await listVisits({ user: req.user, where, params: [`%${search}%`], order, page }));
});

router.post("/block/:id", allowMenu("block"), async (req, res) => {
  const visit = await findVisit(req, ["in_yard"]);
  const reason = readText(req.body?.reason, 255);
  if (!reason) throw fail(400, "Alasan blokir wajib diisi.");
  await pool.query("UPDATE container_visits SET block_reason = ?, blocked_by = ?, blocked_at = NOW() WHERE id = ?", [
    reason,
    req.user.name,
    visit.id,
  ]);
  res.json({ message: `${visit.container_no} diblokir, tidak bisa keluar.` });
});

router.delete("/block/:id", allowMenu("block"), async (req, res) => {
  const visit = await findVisit(req, ["in_yard"]);
  await pool.query("UPDATE container_visits SET block_reason = NULL, blocked_by = NULL, blocked_at = NULL WHERE id = ?", [
    visit.id,
  ]);
  res.json({ message: `Blokir ${visit.container_no} dibuka.` });
});

// ---------- Update In/Out: koreksi data container yang sudah masuk atau keluar ----------
router.get("/inout", allowMenu("update-inout"), async (req, res) => {
  const { status, search = "", page } = req.query;
  const where = ["v.status IN (?)", "(v.container_no LIKE ? OR v.ref_no LIKE ?)"];
  const params = [["in_yard", "released"].includes(status) ? [status] : ["in_yard", "released"], `%${search}%`, `%${search}%`];
  res.json(await listVisits({ user: req.user, where, params, order: "v.arrived_at DESC", page }));
});

// Input datetime-local: 2026-12-30T14:30
function readDateTime(value, label) {
  if (!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(value ?? "")) throw fail(400, `${label} wajib diisi.`);
  return value.slice(0, 16).replace("T", " ");
}

router.put("/inout/:id", allowMenu("update-inout"), async (req, res) => {
  const visit = await findVisit(req, ["in_yard", "released"]);
  const row = {
    arrived_at: readDateTime(req.body?.arrived_at, "Tanggal masuk"),
    arrival_truck: readText(clean(req.body.arrival_truck), 20),
    driver_name: readText(req.body.driver_name, 100),
    grade: clean(req.body.grade),
    remark: readText(req.body.remark, 255),
  };
  if (!["A", "B", "C"].includes(row.grade)) throw fail(400, "Pilih grade container.");
  if (visit.status === "released") {
    row.departed_at = readDateTime(req.body.departed_at, "Tanggal keluar");
    row.departure_truck = readText(clean(req.body.departure_truck), 20);
    if (row.departed_at < row.arrived_at) throw fail(400, "Tanggal keluar tidak boleh sebelum tanggal masuk.");
  }
  await pool.query("UPDATE container_visits SET ? WHERE id = ?", [row, visit.id]);
  res.json({ message: `Data ${visit.container_no} diperbarui.` });
});

export default router;
