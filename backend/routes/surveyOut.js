import { Router } from "express";
import pool from "../db.js";
import fail from "../fail.js";
import { findRelease, listReleases } from "../releaseRules.js";
import { clean, readText } from "../visitRules.js";

const router = Router();

// Container yang boleh dibawa keluar: cocok dengan DO, tidak rusak, tidak diblokir, belum dipilih truk lain
async function findCandidates(release) {
  const [rows] = await pool.query(
    `SELECT v.id, v.container_no, v.yard_slot, v.grade, DATEDIFF(NOW(), v.arrived_at) AS days,
       EXISTS (SELECT 1 FROM container_visits a WHERE a.yard_id = v.yard_id AND a.yard_slot = CONCAT(
         SUBSTRING_INDEX(v.yard_slot, '-', 2), '-', CAST(SUBSTRING_INDEX(v.yard_slot, '-', -1) AS UNSIGNED) + 1)) AS is_buried
     FROM container_visits v
     WHERE v.status = 'in_yard' AND v.yard_id = ? AND v.shipping_line_id = ? AND v.iso_code = ?
       AND v.is_damaged = 0 AND v.block_reason IS NULL
       AND NOT EXISTS (SELECT 1 FROM release_orders r WHERE r.visit_id = v.id)
     ORDER BY is_buried, v.arrived_at`,
    [release.yard_id, release.shipping_line_id, release.iso_code]
  );
  return rows;
}

router.get("/", async (req, res) => {
  const statuses = ["checked_in", "on_survey", "surveyed"];
  res.json(await listReleases({ user: req.user, statuses, search: req.query.search, page: req.query.page }));
});

router.get("/:id", async (req, res) => {
  const release = await findRelease(req, ["checked_in", "on_survey", "surveyed", "completed"]);
  res.json({ release, containers: release.status === "on_survey" ? await findCandidates(release) : [] });
});

router.post("/:id/start", async (req, res) => {
  const release = await findRelease(req, ["checked_in"]);
  await pool.query("UPDATE release_orders SET status = 'on_survey', surveyor = ? WHERE id = ?", [
    req.user.name,
    release.id,
  ]);
  res.json({ message: `Survey ${release.ref_no} dimulai.` });
});

router.post("/:id/finish", async (req, res) => {
  const release = await findRelease(req, ["on_survey"]);
  const seal = readText(clean(req.body?.seal_no), 30);
  const candidates = await findCandidates(release);
  const container = candidates.find((item) => item.id === Number(req.body?.visit_id));
  if (!container) throw fail(400, "Pilih container yang akan dikeluarkan.");
  if (!seal) throw fail(400, "Nomor seal wajib diisi.");

  await pool.query(
    `UPDATE release_orders
     SET status = 'surveyed', visit_id = ?, seal_no = ?, notes = ?, surveyor = ?, surveyed_at = NOW() WHERE id = ?`,
    [container.id, seal, readText(req.body.notes, 255), req.user.name, release.id]
  );
  res.json({ message: `Survey ${container.container_no} selesai, menunggu Completed Out dari admin.` });
});

export default router;
