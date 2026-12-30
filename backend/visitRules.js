// Fungsi yang dipakai bersama oleh routes/storing.js dan routes/visits.js
import pool from "./db.js";
import fail from "./fail.js";
import { checkYard } from "./middleware/access.js";

const PAGE_SIZE = 10;

export const clean = (value) =>
  String(value ?? "")
    .trim()
    .toUpperCase();

export const readText = (value, max) =>
  String(value ?? "")
    .trim()
    .slice(0, max) || null;

export function readContainerNo(body) {
  const containerNo = clean(body?.container_no);
  if (!/^[A-Z]{3}U\d{7}$/.test(containerNo)) {
    throw fail(
      400,
      "Format nomor container harus XXXU0000000: 3 huruf, huruf U, lalu 7 angka.",
    );
  }
  return containerNo;
}

// Container yang sama tidak boleh masuk lagi sebelum keluar
export async function checkDuplicate(containerNo, exceptId = 0) {
  const [rows] = await pool.query(
    "SELECT ref_no, status FROM container_visits WHERE container_no = ? AND status <> 'released' AND id <> ?",
    [containerNo, exceptId],
  );
  if (!rows[0]) return;
  const place =
    rows[0].status === "in_yard" ? "masih ada di stock" : "masih diproses";
  throw fail(409, `${containerNo} ${place} (${rows[0].ref_no}).`);
}

// Hanya menampilkan container di depot yang boleh diakses user
export async function listVisits({
  user,
  where,
  params: filters,
  order,
  page,
  all,
}) {
  const condition = ["v.yard_id IN (?)", ...where].join(" AND ");
  const params = [user.yard_ids, ...filters];
  const limit = all ? 5000 : PAGE_SIZE;
  const current = all ? 1 : Math.max(1, Number(page) || 1);

  const [rows] = await pool.query(
    `SELECT v.*, y.name AS yard_name, y.code AS yard_code, l.name AS line_name, l.code AS line_code,
       t.label AS type_label, t.length_ft AS size, s.name AS service_name, c.name AS consignee_name
     FROM container_visits v
     JOIN yards y ON y.id = v.yard_id
     JOIN shipping_lines l ON l.id = v.shipping_line_id
     JOIN container_types t ON t.iso_code = v.iso_code
     LEFT JOIN services s ON s.id = v.service_id
     LEFT JOIN consignees c ON c.id = v.consignee_id
     WHERE ${condition} ORDER BY ${order} LIMIT ? OFFSET ?`,
    [...params, limit, (current - 1) * limit],
  );
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM container_visits v WHERE ${condition}`,
    params,
  );
  return { rows, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

// statuses = daftar status yang boleh diproses
export async function findVisit(req, statuses) {
  const [rows] = await pool.query(
    "SELECT * FROM container_visits WHERE id = ?",
    [req.params.id],
  );
  if (!rows[0]) throw fail(404, "Container tidak ditemukan.");
  checkYard(req.user, rows[0].yard_id);
  if (!statuses.includes(rows[0].status))
    throw fail(409, "Status container sudah berubah. Muat ulang halaman.");
  return rows[0];
}

export function readTruck(body) {
  const truck = clean(body?.truck);
  if (!truck || truck.length > 20)
    throw fail(400, "Nomor truk wajib diisi, maksimal 20 karakter.");
  return truck;
}

async function occupantOf(yardId, slot) {
  const [rows] = await pool.query(
    "SELECT id, container_no FROM container_visits WHERE yard_id = ? AND yard_slot = ?",
    [yardId, slot],
  );
  return rows[0];
}

export async function checkNothingAbove(visit) {
  const [block, bay, tier] = visit.yard_slot.split("-");
  const above = await occupantOf(
    visit.yard_id,
    `${block}-${bay}-${Number(tier) + 1}`,
  );
  if (above)
    throw fail(
      409,
      `Pindahkan dulu ${above.container_no} yang ada di atasnya.`,
    );
}

export async function checkSlot(visit, slot) {
  const match = /^([A-Z0-9]+)-(\d{2})-(\d)$/.exec(slot ?? "");
  if (!match) throw fail(400, "Pilih slot di denah yard.");
  const [, code, bay, tier] = match;

  const [blocks] = await pool.query(
    "SELECT id FROM yard_blocks WHERE yard_id = ? AND code = ? AND bays >= ? AND tiers >= ?",
    [visit.yard_id, code, Number(bay), Number(tier)],
  );
  if (!blocks.length || Number(bay) < 1 || Number(tier) < 1)
    throw fail(400, "Slot tidak ada di yard ini.");

  if (await occupantOf(visit.yard_id, slot))
    throw fail(409, `Slot ${slot} sudah terisi.`);

  if (Number(tier) > 1) {
    const below = await occupantOf(
      visit.yard_id,
      `${code}-${bay}-${Number(tier) - 1}`,
    );
    if (!below || below.id === visit.id)
      throw fail(409, "Slot di bawahnya masih kosong.");
  }
}
