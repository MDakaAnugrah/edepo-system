import { Router } from "express";
import pool from "../db.js";
import fail from "../fail.js";
import { allowMenu } from "../middleware/access.js";
import {
  checkNothingAbove,
  checkSlot,
  findVisit,
  listVisits,
  readTruck,
} from "../visitRules.js";

const router = Router();

// Riwayat semua container
router.get("/", allowMenu("riwayat"), async (req, res) => {
  const { status, search, page } = req.query;
  const where = [];
  const params = [];

  if (status) {
    where.push("v.status = ?");
    params.push(status);
  }
  if (search) {
    where.push("(v.container_no LIKE ? OR v.bl_number LIKE ?)");
    params.push(`%${search}%`, `%${search}%`);
  }
  res.json(
    await listVisits({
      user: req.user,
      where,
      params,
      order: "v.id DESC",
      page,
    }),
  );
});

router.post("/:id/move", allowMenu("yard"), async (req, res) => {
  const visit = await findVisit(req, ["in_yard"]);
  await checkNothingAbove(visit);
  await checkSlot(visit, req.body?.yard_slot);
  await pool.query("UPDATE container_visits SET yard_slot = ? WHERE id = ?", [
    req.body.yard_slot,
    visit.id,
  ]);
  res.json({
    message: `${visit.container_no} pindah ke ${req.body.yard_slot}.`,
  });
});

router.post("/:id/repair", allowMenu("yard"), async (req, res) => {
  const visit = await findVisit(req, ["in_yard"]);
  await pool.query("UPDATE container_visits SET is_damaged = 0 WHERE id = ?", [
    visit.id,
  ]);
  res.json({ message: `${visit.container_no} selesai diperbaiki.` });
});

// Gate out: slot dikosongkan supaya bisa dipakai lagi
router.post("/:id/gate-out", allowMenu("yard"), async (req, res) => {
  const visit = await findVisit(req, ["in_yard"]);
  const truck = readTruck(req.body);
  if (visit.is_damaged)
    throw fail(409, "Container rusak harus diperbaiki dulu sebelum keluar.");
  await checkNothingAbove(visit);

  await pool.query(
    `UPDATE container_visits
     SET status = 'released', departed_at = NOW(), departure_truck = ?, yard_slot = NULL
     WHERE id = ?`,
    [truck, visit.id],
  );
  res.json({ message: `${visit.container_no} sudah keluar yard.` });
});

export default router;
