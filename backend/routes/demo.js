import { readFile } from "node:fs/promises";
import { Router } from "express";
import mysql from "mysql2/promise";
import { adminOnly } from "../middleware/access.js";

const router = Router();

// Kembalikan semua data demo ke kondisi awal
router.post("/reset", adminOnly, async (req, res) => {
  const seed = await readFile(new URL("../seed.sql", import.meta.url), "utf8");
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DEPOT,
    ssl: process.env.DB_SSL === "true" ? { minVersion: "TLSv1.2" } : undefined,
    multipleStatements: true, // hanya untuk file seed ini
  });
  try {
    await connection.query("SET time_zone = '+07:00'");
    await connection.query(`START TRANSACTION;\n${seed}\nCOMMIT;`);
  } finally {
    await connection.end();
  }
  res.json({ message: "Data demo kembali seperti semula." });
});

export default router;
