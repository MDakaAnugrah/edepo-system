import { Router } from "express";
import { billGateOut } from "../billing.js";
import pool, { inTransaction } from "../db.js";
import saveEdi from "../edi.js";
import fail from "../fail.js";
import nextRefNo from "../refNo.js";
import { findRelease, listReleases } from "../releaseRules.js";
import { checkNothingAbove, readText, readTruck } from "../visitRules.js";

const router = Router();

const OPEN = ["waiting", "checked_in", "on_survey", "surveyed"];

function checkAdmin(req) {
  if (req.user.role !== "admin") throw fail(403, "Hanya admin yang bisa melakukan ini.");
}

// Sisa kuota tiap tipe container di DO yang belum expired
const SELECT_QUOTA = `
  SELECT d.id AS do_id, d.do_no, d.yard_id, l.name AS line_name, c.name AS consignee_name, i.iso_code, t.label AS type_label,
    i.quantity - (SELECT COUNT(*) FROM release_orders r WHERE r.do_id = d.id AND r.iso_code = i.iso_code) AS remaining
  FROM delivery_orders d
  JOIN delivery_order_items i ON i.do_id = d.id
  JOIN shipping_lines l ON l.id = d.shipping_line_id
  JOIN consignees c ON c.id = d.consignee_id
  JOIN container_types t ON t.iso_code = i.iso_code
  WHERE d.expired_date >= CURDATE() AND d.yard_id IN (?)`;

router.get("/", async (req, res) => {
  const { status, search, page } = req.query;
  res.json(await listReleases({ user: req.user, statuses: status ? [status] : OPEN, search, page }));
});

router.get("/quota", async (req, res) => {
  const [rows] = await pool.query(`${SELECT_QUOTA} HAVING remaining > 0 ORDER BY d.do_no, i.iso_code`, [
    req.user.yard_ids,
  ]);
  res.json({ rows });
});

router.post("/", async (req, res) => {
  const quantity = Number(req.body?.quantity);
  if (!Number.isInteger(quantity) || quantity < 1) throw fail(400, "Jumlah container minimal 1.");

  await inTransaction(async (connection) => {
    // Kunci DO supaya dua orang tidak memakai sisa kuota yang sama
    await connection.query("SELECT id FROM delivery_orders WHERE id = ? FOR UPDATE", [req.body.do_id]);
    const [rows] = await connection.query(`${SELECT_QUOTA} AND d.id = ? AND i.iso_code = ?`, [
      req.user.yard_ids,
      req.body.do_id,
      req.body.iso_code,
    ]);
    const quota = rows[0];
    if (!quota) throw fail(400, "Pilih DO dan tipe container yang masih berlaku.");
    if (quantity > quota.remaining) throw fail(409, `Sisa kuota ${quota.iso_code} di DO ini hanya ${quota.remaining}.`);

    for (let i = 0; i < quantity; i += 1) {
      await connection.query("INSERT INTO release_orders SET ?", {
        ref_no: await nextRefNo(connection, "release_orders", "OUT", quota.yard_id),
        do_id: quota.do_id,
        iso_code: quota.iso_code,
        created_by: req.user.id,
      });
    }
  });
  res.status(201).json({ message: `${quantity} Release Order dibuat.` });
});

router.post("/:id/check-in", async (req, res) => {
  const release = await findRelease(req, ["waiting"]);
  const truck = readTruck(req.body);
  const driver = readText(req.body.driver_name, 100);
  if (!driver) throw fail(400, "Nama sopir wajib diisi.");
  await pool.query(
    "UPDATE release_orders SET status = 'checked_in', truck_no = ?, driver_name = ?, checked_in_at = NOW() WHERE id = ?",
    [truck, driver, release.id]
  );
  res.json({ message: `Sopir ${driver} sudah check in untuk ${release.ref_no}.` });
});

// Kembali ke Waiting, container yang sudah dipilih dilepas lagi
router.post("/:id/cancel", async (req, res) => {
  const release = await findRelease(req, ["checked_in", "on_survey", "surveyed"]);
  await pool.query(
    `UPDATE release_orders
     SET status = 'waiting', truck_no = NULL, driver_name = NULL, checked_in_at = NULL, visit_id = NULL,
       seal_no = NULL, notes = NULL, surveyor = NULL, surveyed_at = NULL
     WHERE id = ?`,
    [release.id]
  );
  res.json({ message: `${release.ref_no} kembali ke Waiting.` });
});

// Completed Out: container keluar dari stock, tagihan dan EDI dibuat
router.post("/:id/complete", async (req, res) => {
  checkAdmin(req);
  const release = await findRelease(req, ["surveyed"]);
  const [[visit]] = await pool.query("SELECT * FROM container_visits WHERE id = ?", [release.visit_id]);
  if (visit.block_reason) throw fail(409, `${visit.container_no} sedang diblokir: ${visit.block_reason}.`);
  await checkNothingAbove(visit);

  await inTransaction(async (connection) => {
    await connection.query(
      `UPDATE container_visits
       SET status = 'released', departed_at = NOW(), departure_truck = ?, yard_slot = NULL WHERE id = ?`,
      [release.truck_no, visit.id]
    );
    await connection.query(
      "UPDATE release_orders SET status = 'completed', completed_at = NOW(), completed_by = ? WHERE id = ?",
      [req.user.name, release.id]
    );
    await billGateOut(connection, visit);
    await saveEdi(connection, "OUT", visit);
  });
  res.json({ message: `${visit.container_no} Completed Out. Tagihan keluar sudah dibuat.` });
});

router.delete("/:id", async (req, res) => {
  checkAdmin(req);
  const release = await findRelease(req, OPEN);
  await pool.query("DELETE FROM release_orders WHERE id = ?", [release.id]);
  res.json({ message: `${release.ref_no} dihapus.` });
});

export default router;
