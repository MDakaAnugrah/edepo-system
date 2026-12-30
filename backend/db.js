import mysql from "mysql2/promise";

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DEPOT,
  // TiDB Cloud wajib TLS, MySQL di laptop tidak
  ssl: process.env.DB_SSL === "true" ? { minVersion: "TLSv1.2" } : undefined,
  connectionLimit: 5,
  dateStrings: true, // tanggal dikirim apa adanya, tidak digeser zona waktu
});

// Server TiDB memakai UTC, jadi samakan ke WIB
pool.on("connection", (connection) =>
  connection.query("SET time_zone = '+07:00'"),
);

export default pool;
