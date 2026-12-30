import { Router } from "express";
import pool from "../db.js";
import fail from "../fail.js";
import { checkMenu, checkYard } from "../middleware/access.js";
import reports from "../reports.js";

const router = Router();
const MAX_ROWS = 5000;

const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value ?? "");

// Ubah {filter} menjadi kondisi SQL dan kumpulkan parameternya sesuai urutan
function buildQuery(sql, user, { yard_id, shipping_line_id, from, to }) {
  const params = [];
  const text = sql.replace(/\{filter(?::([\w.]+))?\}/g, (_match, dateColumn) => {
    const conditions = ["v.yard_id IN (?)"];
    params.push(yard_id ? [yard_id] : user.yard_ids);
    if (shipping_line_id) {
      conditions.push("v.shipping_line_id = ?");
      params.push(shipping_line_id);
    }
    if (dateColumn) {
      conditions.push(`${dateColumn} >= ? AND ${dateColumn} < ? + INTERVAL 1 DAY`);
      params.push(from, to);
    }
    return conditions.join(" AND ");
  });
  return [`${text} LIMIT ${MAX_ROWS}`, params];
}

router.get("/filters", async (req, res) => {
  const [yards] = await pool.query("SELECT id, name FROM yards WHERE id IN (?) ORDER BY id", [req.user.yard_ids]);
  const [lines] = await pool.query("SELECT id, name FROM shipping_lines ORDER BY name");
  res.json({ yards, lines });
});

router.get("/edi/:id", async (req, res) => {
  checkMenu(req.user, "report-edi-in", "report-edi-out", "report-edi-log");
  const [rows] = await pool.query(
    "SELECT g.file_name, g.content, v.yard_id FROM edi_logs g JOIN container_visits v ON v.id = g.visit_id WHERE g.id = ?",
    [req.params.id]
  );
  if (!rows[0]) throw fail(404, "File EDI tidak ditemukan.");
  checkYard(req.user, rows[0].yard_id);
  res.json(rows[0]);
});

router.get("/:type", async (req, res) => {
  const { type } = req.params;
  if (!Object.hasOwn(reports, type)) throw fail(404, "Report tidak ditemukan.");
  checkMenu(req.user, `report-${type}`);
  if (req.query.yard_id) checkYard(req.user, req.query.yard_id);

  const { sql, title, columns, noDate = false, dates = [], numbers = [] } = reports[type];
  if (!noDate && (!isDate(req.query.from) || !isDate(req.query.to))) throw fail(400, "Isi periode report.");
  const [rows] = await pool.query(...buildQuery(sql, req.user, req.query));
  // SUM dan DECIMAL datang sebagai teks, jadi diubah ke angka
  rows.forEach((row) => numbers.forEach((key) => { row[key] = Number(row[key]); }));
  res.json({ title, columns, noDate, dates, numbers, rows });
});

export default router;
