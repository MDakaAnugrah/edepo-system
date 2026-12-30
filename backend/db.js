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
pool.on("connection", (connection) => connection.query("SET time_zone = '+07:00'"));

export default pool;

// Beberapa query yang harus berhasil semua atau batal semua
export async function inTransaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

// Bentuk hasilnya dipakai komponen ListPage di frontend
export async function paginate(sql, params, page) {
  const size = 10;
  const current = Math.max(1, Number(page) || 1);
  const [rows] = await pool.query(`${sql} LIMIT ? OFFSET ?`, [...params, size, (current - 1) * size]);
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM (${sql}) list`, params);
  return { rows, total, pages: Math.max(1, Math.ceil(total / size)) };
}
