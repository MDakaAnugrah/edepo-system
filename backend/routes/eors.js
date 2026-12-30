import { Router } from "express";
import pool, { inTransaction, paginate } from "../db.js";
import fail from "../fail.js";
import { checkYard } from "../middleware/access.js";

const router = Router();

const SELECT_EOR = `
  SELECT e.*, v.container_no, v.iso_code, v.yard_id, v.yard_slot, v.notes, y.code AS yard_code, l.name AS line_name,
    (SELECT COALESCE(SUM(i.man_hours), 0) FROM damage_items i WHERE i.visit_id = v.id) * e.labour_rate AS labour_total,
    (SELECT COALESCE(SUM(i.material_cost * i.quantity), 0) FROM damage_items i WHERE i.visit_id = v.id) AS material_total
  FROM eors e
  JOIN container_visits v ON v.id = e.visit_id
  JOIN yards y ON y.id = v.yard_id
  JOIN shipping_lines l ON l.id = v.shipping_line_id`;

async function findEor(req, statuses) {
  const [rows] = await pool.query(`${SELECT_EOR} WHERE e.id = ?`, [req.params.id]);
  if (!rows[0]) throw fail(404, "EOR tidak ditemukan.");
  checkYard(req.user, rows[0].yard_id);
  if (statuses && !statuses.includes(rows[0].status)) throw fail(409, "Status EOR sudah berubah. Muat ulang halaman.");
  return rows[0];
}

router.get("/", async (req, res) => {
  const { status, search = "", page } = req.query;
  res.json(
    await paginate(
      `${SELECT_EOR} WHERE v.yard_id IN (?) AND (e.ref_no LIKE ? OR v.container_no LIKE ?) ${status ? "AND e.status = ?" : ""}
       ORDER BY FIELD(e.status, 'draft', 'approved', 'completed'), e.id DESC`,
      [req.user.yard_ids, `%${search}%`, `%${search}%`, ...(status ? [status] : [])],
      page
    )
  );
});

router.get("/:id", async (req, res) => {
  const eor = await findEor(req);
  const [items] = await pool.query(
    `SELECT i.*, c.description AS component, d.description AS damage, r.description AS repair
     FROM damage_items i
     JOIN repair_codes c ON c.id = i.component_id
     JOIN repair_codes d ON d.id = i.damage_id
     JOIN repair_codes r ON r.id = i.repair_id
     WHERE i.visit_id = ? ORDER BY i.id`,
    [eor.visit_id]
  );
  res.json({ eor, items });
});

// Simpan estimasi jam kerja dan material
router.put("/:id", async (req, res) => {
  const eor = await findEor(req, ["draft"]);
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  await inTransaction(async (connection) => {
    for (const item of items) {
      const hours = Number(item.man_hours);
      const material = Number(item.material_cost);
      if (!(hours >= 0 && hours < 1000) || !(material >= 0 && material < 1e9)) {
        throw fail(400, "Jam kerja dan biaya material harus angka 0 atau lebih.");
      }
      await connection.query("UPDATE damage_items SET man_hours = ?, material_cost = ? WHERE id = ? AND visit_id = ?", [
        hours,
        material,
        item.id,
        eor.visit_id,
      ]);
    }
  });
  res.json({ message: `Estimasi ${eor.ref_no} disimpan.` });
});

router.post("/:id/approve", async (req, res) => {
  if (req.user.role !== "admin") throw fail(403, "Hanya admin yang bisa menyetujui EOR.");
  const eor = await findEor(req, ["draft"]);
  await pool.query("UPDATE eors SET status = 'approved', approved_by = ?, approved_at = NOW() WHERE id = ?", [
    req.user.name,
    eor.id,
  ]);
  res.json({ message: `${eor.ref_no} disetujui, perbaikan bisa dimulai.` });
});

// Perbaikan selesai: container tidak rusak lagi dan boleh keluar
router.post("/:id/complete", async (req, res) => {
  const eor = await findEor(req, ["approved"]);
  await inTransaction(async (connection) => {
    await connection.query("UPDATE eors SET status = 'completed', completed_at = NOW() WHERE id = ?", [eor.id]);
    await connection.query("UPDATE container_visits SET is_damaged = 0 WHERE id = ?", [eor.visit_id]);
  });
  res.json({ message: `${eor.container_no} selesai diperbaiki.` });
});

export default router;
