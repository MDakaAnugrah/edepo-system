// Dipakai bersama oleh routes/releaseOrders.js dan routes/surveyOut.js
import pool, { paginate } from "./db.js";
import fail from "./fail.js";
import { checkYard } from "./middleware/access.js";

const SELECT_RELEASE = `
  SELECT r.*, d.do_no, d.yard_id, d.shipping_line_id, d.vessel, d.voyage, d.destination, y.code AS yard_code, y.name AS yard_name,
    l.name AS line_name, c.name AS consignee_name, t.label AS type_label, v.container_no, v.yard_slot, v.grade
  FROM release_orders r
  JOIN delivery_orders d ON d.id = r.do_id
  JOIN yards y ON y.id = d.yard_id
  JOIN shipping_lines l ON l.id = d.shipping_line_id
  JOIN consignees c ON c.id = d.consignee_id
  JOIN container_types t ON t.iso_code = r.iso_code
  LEFT JOIN container_visits v ON v.id = r.visit_id`;

export function listReleases({ user, statuses, search = "", page }) {
  const like = `%${search}%`;
  return paginate(
    `${SELECT_RELEASE}
     WHERE d.yard_id IN (?) AND r.status IN (?)
       AND (r.ref_no LIKE ? OR d.do_no LIKE ? OR v.container_no LIKE ? OR r.truck_no LIKE ?)
     ORDER BY FIELD(r.status, 'surveyed', 'on_survey', 'checked_in', 'waiting', 'completed'), r.id DESC`,
    [user.yard_ids, statuses, like, like, like, like],
    page
  );
}

export async function findRelease(req, statuses) {
  const [rows] = await pool.query(`${SELECT_RELEASE} WHERE r.id = ?`, [req.params.id]);
  if (!rows[0]) throw fail(404, "Release Order tidak ditemukan.");
  checkYard(req.user, rows[0].yard_id);
  if (!statuses.includes(rows[0].status)) throw fail(409, "Status sudah berubah. Muat ulang halaman.");
  return rows[0];
}
