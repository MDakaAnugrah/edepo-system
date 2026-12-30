import { Router } from "express";
import pool, { paginate } from "../db.js";
import fail from "../fail.js";
import { checkMenu, checkYard } from "../middleware/access.js";

const router = Router();

const SELECT_PAYMENT = `
  SELECT p.*, v.container_no, v.iso_code, v.yard_id, v.ref_no AS order_no, y.code AS yard_code, y.name AS yard_name,
    y.address AS yard_address, l.name AS line_name, c.name AS consignee_name
  FROM payments p
  JOIN container_visits v ON v.id = p.visit_id
  JOIN yards y ON y.id = v.yard_id
  JOIN shipping_lines l ON l.id = v.shipping_line_id
  LEFT JOIN consignees c ON c.id = v.consignee_id`;

const menuOf = (direction) => (direction === "OUT" ? "payment-out" : "payment-in");

async function findPayment(req) {
  const [rows] = await pool.query(`${SELECT_PAYMENT} WHERE p.id = ?`, [req.params.id]);
  if (!rows[0]) throw fail(404, "Tagihan tidak ditemukan.");
  checkMenu(req.user, menuOf(rows[0].direction));
  checkYard(req.user, rows[0].yard_id);
  return rows[0];
}

router.get("/", async (req, res) => {
  const { status, search = "", page } = req.query;
  const direction = req.query.direction === "OUT" ? "OUT" : "IN";
  checkMenu(req.user, menuOf(direction));
  res.json(
    await paginate(
      `${SELECT_PAYMENT}
       WHERE p.direction = ? AND v.yard_id IN (?) AND (p.ref_no LIKE ? OR v.container_no LIKE ? OR c.name LIKE ?)
         ${status ? "AND p.status = ?" : ""}
       ORDER BY p.status = 'unpaid' DESC, p.created_at DESC, p.id DESC`,
      [direction, req.user.yard_ids, ...Array(3).fill(`%${search}%`), ...(status ? [status] : [])],
      page
    )
  );
});

router.get("/:id", async (req, res) => {
  const payment = await findPayment(req);
  const [items] = await pool.query("SELECT * FROM payment_items WHERE payment_id = ? ORDER BY id", [payment.id]);
  res.json({ payment, items });
});

router.post("/:id/pay", async (req, res) => {
  const payment = await findPayment(req);
  if (payment.status === "paid") throw fail(409, "Tagihan ini sudah lunas.");
  if (!["cash", "transfer"].includes(req.body?.method)) throw fail(400, "Pilih metode pembayaran.");
  await pool.query("UPDATE payments SET status = 'paid', method = ?, paid_at = NOW(), received_by = ? WHERE id = ?", [
    req.body.method,
    req.user.name,
    payment.id,
  ]);
  res.json({ message: `${payment.ref_no} lunas.` });
});

export default router;
