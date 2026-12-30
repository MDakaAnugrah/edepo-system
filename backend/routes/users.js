import { Router } from "express";
import bcrypt from "bcryptjs";
import pool from "../db.js";
import fail from "../fail.js";
import { readText } from "../visitRules.js";

const router = Router();

const DEMO_IDS = [1, 2, 99]; // akun demo tidak boleh diubah pengunjung
const ROLES = ["admin", "operator", "surveyor"];

function checkNotDemo(id) {
  if (DEMO_IDS.includes(Number(id)))
    throw fail(
      403,
      "Akun demo tidak bisa diubah. Buat user baru untuk mencoba.",
    );
}

function readForm(body) {
  const row = {
    full_name: readText(body?.full_name, 100),
    username: String(body?.username ?? "")
      .trim()
      .toLowerCase(),
    employee_id: readText(body?.employee_id, 30),
    position: readText(body?.position, 100),
    email: readText(body?.email, 150),
    phone: readText(body?.phone, 30),
    role: body?.role,
    is_active: Number(body?.is_active) === 1,
  };
  if (!row.full_name) throw fail(400, "Nama wajib diisi.");
  if (!/^[a-z0-9._-]{3,50}$/.test(row.username)) {
    throw fail(
      400,
      "Username minimal 3 karakter: huruf, angka, titik, strip, atau garis bawah.",
    );
  }
  if (!ROLES.includes(row.role)) throw fail(400, "Pilih role.");
  return row;
}

async function hashPassword(password) {
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 72
  ) {
    throw fail(400, "Password harus 8 sampai 72 karakter.");
  }
  return bcrypt.hash(password, 10);
}

// Ganti semua centang akses user dengan yang baru
async function saveAccess(connection, userId, body) {
  const menus = [...new Set(body.menus ?? [])].filter((menu) =>
    /^[a-z-]{1,30}$/.test(menu),
  );
  const yardIds = [...new Set((body.yard_ids ?? []).map(Number))].filter(
    (id) => id > 0,
  );

  await connection.query("DELETE FROM user_menus WHERE user_id = ?", [userId]);
  await connection.query("DELETE FROM user_yards WHERE user_id = ?", [userId]);
  if (menus.length) {
    await connection.query("INSERT INTO user_menus (user_id, menu) VALUES ?", [
      menus.map((menu) => [userId, menu]),
    ]);
  }
  if (yardIds.length) {
    await connection.query(
      "INSERT INTO user_yards (user_id, yard_id) VALUES ?",
      [yardIds.map((id) => [userId, id])],
    );
  }
}

// Data user dan aksesnya harus tersimpan bersamaan
async function inTransaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await work(connection);
    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

router.get("/", async (req, res) => {
  const [users] = await pool.query(
    `SELECT id, full_name, username, employee_id, position, email, phone, role, is_active
     FROM users ORDER BY full_name`,
  );
  const [menus] = await pool.query("SELECT user_id, menu FROM user_menus");
  const [yards] = await pool.query("SELECT user_id, yard_id FROM user_yards");
  const [depots] = await pool.query(
    "SELECT id, code, name FROM yards ORDER BY code",
  );
  res.json({
    depots,
    users: users.map((user) => ({
      ...user,
      menus: menus
        .filter((item) => item.user_id === user.id)
        .map((item) => item.menu),
      yard_ids: yards
        .filter((item) => item.user_id === user.id)
        .map((item) => item.yard_id),
    })),
  });
});

router.post("/", async (req, res) => {
  const row = readForm(req.body);
  row.password_hash = await hashPassword(req.body.password);
  await inTransaction(async (connection) => {
    const [result] = await connection.query("INSERT INTO users SET ?", row);
    await saveAccess(connection, result.insertId, req.body);
  });
  res
    .status(201)
    .json({ message: `User ${row.username.toUpperCase()} ditambahkan.` });
});

router.put("/:id", async (req, res) => {
  const { id } = req.params;
  checkNotDemo(id);
  const row = readForm(req.body);
  if (Number(id) === req.user.id && (row.role !== "admin" || !row.is_active)) {
    throw fail(
      400,
      "Anda tidak bisa menurunkan role atau menonaktifkan akun sendiri.",
    );
  }
  if (req.body.password)
    row.password_hash = await hashPassword(req.body.password);
  await inTransaction(async (connection) => {
    await connection.query("UPDATE users SET ? WHERE id = ?", [row, id]);
    await saveAccess(connection, id, req.body);
  });
  res.json({ message: `User ${row.username.toUpperCase()} diperbarui.` });
});

router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  checkNotDemo(id);
  if (Number(id) === req.user.id)
    throw fail(400, "Anda tidak bisa menghapus akun sendiri.");
  await pool.query("DELETE FROM users WHERE id = ?", [id]);
  res.json({ message: "User dihapus." });
});

export default router;
