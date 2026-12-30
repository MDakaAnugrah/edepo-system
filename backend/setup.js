// npm run db:setup  -> hapus dan buat ulang edepot_db, lalu isi data demo
import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";

// Pengaman: jangan sampai database lain ikut terhapus
if (process.env.DB_DEPOT !== "edepot_db") {
  console.error('Dibatalkan. DB_DEPOT di .env harus "edepot_db".');
  process.exit(1);
}

const connection = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: process.env.DB_SSL === "true" ? { minVersion: "TLSv1.2" } : undefined,
  multipleStatements: true,
});

await connection.query("SET time_zone = '+07:00'");
await connection.query(await readFile(new URL("../database/schema.sql", import.meta.url), "utf8"));
await connection.query(await readFile(new URL("./seed.sql", import.meta.url), "utf8"));
await connection.end();
console.log("Database edepot_db siap. Login: admin, operator, atau surveyor. Password: demo1234");
