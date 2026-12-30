import { Router } from "express";
import pool from "../db.js";

const router = Router();

router.get("/", async (req, res) => {
  const yardIds = req.user.yard_ids;

  const [[totals]] = await pool.query(
    `
    SELECT
      COUNT(CASE WHEN status = 'in_yard' THEN 1 END) AS in_yard,
      COUNT(CASE WHEN status = 'in_yard' AND is_damaged = 1 THEN 1 END) AS damaged,
      COUNT(CASE WHEN status = 'expected' THEN 1 END) AS expected,
      COUNT(CASE WHEN status = 'expected' AND eta < CURDATE() THEN 1 END) AS late
    FROM container_visits WHERE yard_id IN (?)`,
    [yardIds],
  );

  const [yards] = await pool.query(
    `
    SELECT y.id, y.name,
      (SELECT SUM(b.bays * b.tiers) FROM yard_blocks b WHERE b.yard_id = y.id) AS capacity,
      (SELECT COUNT(*) FROM container_visits v WHERE v.yard_id = y.id AND v.status = 'in_yard') AS used
    FROM yards y WHERE y.id IN (?) ORDER BY y.id`,
    [yardIds],
  );

  const [days] = await pool.query(
    `
    SELECT d.day,
      (SELECT COUNT(*) FROM container_visits WHERE DATE(arrived_at) = d.day AND yard_id IN (?)) AS arrived,
      (SELECT COUNT(*) FROM container_visits WHERE DATE(departed_at) = d.day AND yard_id IN (?)) AS departed
    FROM (
      SELECT CURDATE() - INTERVAL 6 DAY AS day
      UNION ALL SELECT CURDATE() - INTERVAL 5 DAY
      UNION ALL SELECT CURDATE() - INTERVAL 4 DAY
      UNION ALL SELECT CURDATE() - INTERVAL 3 DAY
      UNION ALL SELECT CURDATE() - INTERVAL 2 DAY
      UNION ALL SELECT CURDATE() - INTERVAL 1 DAY
      UNION ALL SELECT CURDATE()
    ) d ORDER BY d.day`,
    [yardIds, yardIds],
  );

  const [upcoming] = await pool.query(
    `
    SELECT v.id, v.container_no, v.eta, v.eta < CURDATE() AS is_late, y.name AS yard_name
    FROM container_visits v JOIN yards y ON y.id = v.yard_id
    WHERE v.status = 'expected' AND v.yard_id IN (?)
    ORDER BY v.eta IS NULL, v.eta, v.id LIMIT 5`,
    [yardIds],
  );

  res.json({
    totals,
    yards: yards.map((yard) => ({ ...yard, capacity: Number(yard.capacity) })),
    days,
    upcoming,
  });
});

export default router;
