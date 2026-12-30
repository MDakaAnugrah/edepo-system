import { Router } from "express";
import pool from "../db.js";

const router = Router();

router.get("/", async (req, res) => {
  const yardIds = req.user.yard_ids;

  const [[stock]] = await pool.query(
    `SELECT COUNT(*) AS total, COUNT(CASE WHEN is_damaged = 1 THEN 1 END) AS damaged,
       COUNT(CASE WHEN block_reason IS NOT NULL THEN 1 END) AS blocked
     FROM container_visits WHERE status = 'in_yard' AND yard_id IN (?)`,
    [yardIds]
  );
  const [[today]] = await pool.query(
    `SELECT COUNT(CASE WHEN DATE(arrived_at) = CURDATE() THEN 1 END) AS arrived,
       COUNT(CASE WHEN DATE(departed_at) = CURDATE() THEN 1 END) AS departed
     FROM container_visits WHERE yard_id IN (?)`,
    [yardIds]
  );
  // Pekerjaan yang menunggu, ditampilkan sebagai daftar tugas
  const [[tasks]] = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM container_visits WHERE status = 'expected' AND yard_id IN (?)) AS waiting_in,
       (SELECT COUNT(*) FROM container_visits WHERE status IN ('checked_in', 'on_survey') AND yard_id IN (?)) AS survey_in,
       (SELECT COUNT(*) FROM container_visits WHERE status = 'surveyed' AND yard_id IN (?)) AS complete_in,
       (SELECT COUNT(*) FROM eors e JOIN container_visits v ON v.id = e.visit_id
         WHERE e.status <> 'completed' AND v.yard_id IN (?)) AS repair,
       (SELECT COUNT(*) FROM release_orders r JOIN delivery_orders d ON d.id = r.do_id
         WHERE r.status = 'waiting' AND d.yard_id IN (?)) AS waiting_out,
       (SELECT COUNT(*) FROM release_orders r JOIN delivery_orders d ON d.id = r.do_id
         WHERE r.status IN ('checked_in', 'on_survey') AND d.yard_id IN (?)) AS survey_out,
       (SELECT COUNT(*) FROM release_orders r JOIN delivery_orders d ON d.id = r.do_id
         WHERE r.status = 'surveyed' AND d.yard_id IN (?)) AS complete_out,
       (SELECT COUNT(*) FROM payments p JOIN container_visits v ON v.id = p.visit_id
         WHERE p.status = 'unpaid' AND p.direction = 'IN' AND v.yard_id IN (?)) AS unpaid_in,
       (SELECT COUNT(*) FROM payments p JOIN container_visits v ON v.id = p.visit_id
         WHERE p.status = 'unpaid' AND p.direction = 'OUT' AND v.yard_id IN (?)) AS unpaid_out`,
    Array(9).fill(yardIds)
  );
  const [yards] = await pool.query(
    `SELECT y.id, y.name,
       (SELECT COALESCE(SUM(b.bays * b.tiers), 0) FROM yard_blocks b WHERE b.yard_id = y.id) AS capacity,
       (SELECT COUNT(*) FROM container_visits v WHERE v.yard_id = y.id AND v.status = 'in_yard') AS used
     FROM yards y WHERE y.id IN (?) ORDER BY y.id`,
    [yardIds]
  );
  const [months] = await pool.query(
    `SELECT month, SUM(kind = 'in') AS arrived, SUM(kind = 'out') AS departed FROM (
       SELECT DATE_FORMAT(arrived_at, '%Y-%m') AS month, 'in' AS kind FROM container_visits
         WHERE yard_id IN (?) AND arrived_at >= DATE_FORMAT(NOW() - INTERVAL 11 MONTH, '%Y-%m-01')
       UNION ALL
       SELECT DATE_FORMAT(departed_at, '%Y-%m'), 'out' FROM container_visits
         WHERE yard_id IN (?) AND departed_at >= DATE_FORMAT(NOW() - INTERVAL 11 MONTH, '%Y-%m-01')
     ) moves GROUP BY month ORDER BY month`,
    [yardIds, yardIds]
  );
  const [durations] = await pool.query(
    `SELECT bucket, COUNT(*) AS total FROM (
       SELECT CASE WHEN DATEDIFF(NOW(), arrived_at) <= 7 THEN 1 WHEN DATEDIFF(NOW(), arrived_at) <= 30 THEN 2
         WHEN DATEDIFF(NOW(), arrived_at) <= 90 THEN 3 ELSE 4 END AS bucket
       FROM container_visits WHERE status = 'in_yard' AND yard_id IN (?)
     ) ages GROUP BY bucket`,
    [yardIds]
  );

  res.json({
    stock,
    today,
    tasks,
    yards: yards.map((yard) => ({ ...yard, capacity: Number(yard.capacity) })),
    months: months.map((row) => ({ month: row.month, arrived: Number(row.arrived), departed: Number(row.departed) })),
    durations: ["0-7 hari", "8-30 hari", "31-90 hari", "Lebih dari 90 hari"].map((label, index) => ({
      label,
      total: durations.find((row) => row.bucket === index + 1)?.total ?? 0,
    })),
  });
});

export default router;
