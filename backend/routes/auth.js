import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../db.js";
import loadUser from "../loadUser.js";
import requireLogin from "../middleware/requireLogin.js";

const router = Router();

const cookieOptions = {
  httpOnly: true, // tidak bisa dibaca JavaScript di browser
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production", // wajib HTTPS saat online
};

router.post("/login", async (req, res) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== "string" || typeof password !== "string") {
    return res
      .status(400)
      .json({ message: "Username dan password wajib diisi." });
  }

  // Username selalu disimpan lowercase, jadi ADMIN dan admin sama saja
  const [rows] = await pool.query(
    "SELECT id, password_hash FROM users WHERE username = ? AND is_active = 1",
    [username.trim().toLowerCase()],
  );
  const account = rows[0];

  if (!account || !(await bcrypt.compare(password, account.password_hash))) {
    return res.status(401).json({ message: "Username atau password salah." });
  }

  const token = jwt.sign({ id: account.id }, process.env.JWT_SECRET, {
    expiresIn: "8h",
  });
  res.cookie("session", token, {
    ...cookieOptions,
    maxAge: 8 * 60 * 60 * 1000,
  });
  res.json({ user: await loadUser(account.id) });
});

router.get("/me", requireLogin, (req, res) => {
  res.json({ user: req.user });
});

router.post("/logout", (req, res) => {
  res.clearCookie("session", cookieOptions);
  res.json({ message: "Berhasil keluar." });
});

export default router;
