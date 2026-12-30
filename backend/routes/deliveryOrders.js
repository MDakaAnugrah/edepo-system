import { Router } from "express";
import pool, { inTransaction, paginate } from "../db.js";
import fail from "../fail.js";
import { checkYard } from "../middleware/access.js";
import { clean, readText } from "../visitRules.js";

const router = Router();

const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value ?? "");

function readForm(body) {
  const form = {
    do_no: clean(body?.do_no),
    yard_id: body?.yard_id,
    shipping_line_id: body?.shipping_line_id,
    consignee_id: body?.consignee_id,
    do_date: body?.do_date,
    expired_date: body?.expired_date,
    vessel: readText(body?.vessel, 100),
    voyage: readText(body?.voyage, 50),
    destination: readText(body?.destination, 100),
    remark: readText(body?.remark, 255),
  };
  if (!form.do_no || form.do_no.length > 50) throw fail(400, "Nomor DO wajib diisi, maksimal 50 karakter.");
  if (!form.yard_id || !form.shipping_line_id || !form.consignee_id) {
    throw fail(400, "Depot, shipping line, dan consignee wajib diisi.");
  }
  if (!isDate(form.do_date) || !isDate(form.expired_date)) throw fail(400, "Tanggal DO dan expired wajib diisi.");
  if (form.expired_date < form.do_date) throw fail(400, "Tanggal expired tidak boleh sebelum tanggal DO.");
  return form;
}

function readItems(body) {
  const items = Array.isArray(body?.items) ? body.items : [];
  if (!items.length) throw fail(400, "Tambahkan minimal satu tipe container.");
  const codes = items.map((item) => item.iso_code);
  if (new Set(codes).size !== codes.length) throw fail(400, "Tipe container yang sama cukup satu baris.");
  return items.map((item) => {
    const quantity = Number(item.quantity);
    if (!item.iso_code || !Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
      throw fail(400, "Isi tipe dan jumlah container dengan benar.");
    }
    return [item.iso_code, quantity];
  });
}

async function findOrder(req) {
  const [rows] = await pool.query(
    "SELECT d.*, (SELECT COUNT(*) FROM release_orders r WHERE r.do_id = d.id) AS used FROM delivery_orders d WHERE d.id = ?",
    [req.params.id]
  );
  if (!rows[0]) throw fail(404, "Delivery Order tidak ditemukan.");
  checkYard(req.user, rows[0].yard_id);
  return rows[0];
}

const saveItems = (connection, id, items) =>
  connection.query("INSERT INTO delivery_order_items (do_id, iso_code, quantity) VALUES ?", [
    items.map((item) => [id, ...item]),
  ]);

router.get("/", async (req, res) => {
  const search = `%${req.query.search ?? ""}%`;
  const list = await paginate(
    `SELECT d.*, y.code AS yard_code, l.name AS line_name, c.name AS consignee_name, d.expired_date < CURDATE() AS is_expired,
       (SELECT SUM(i.quantity) FROM delivery_order_items i WHERE i.do_id = d.id) AS quantity,
       (SELECT COUNT(*) FROM release_orders r WHERE r.do_id = d.id) AS used
     FROM delivery_orders d
     JOIN yards y ON y.id = d.yard_id
     JOIN shipping_lines l ON l.id = d.shipping_line_id
     JOIN consignees c ON c.id = d.consignee_id
     WHERE d.yard_id IN (?) AND (d.do_no LIKE ? OR c.name LIKE ?)
     ORDER BY d.id DESC`,
    [req.user.yard_ids, search, search],
    req.query.page
  );
  const [items] = await pool.query("SELECT do_id, iso_code, quantity FROM delivery_order_items WHERE do_id IN (?)", [
    [0, ...list.rows.map((row) => row.id)],
  ]);
  list.rows.forEach((row) => {
    row.items = items.filter((item) => item.do_id === row.id);
  });
  res.json(list);
});

router.post("/", async (req, res) => {
  const form = readForm(req.body);
  const items = readItems(req.body);
  checkYard(req.user, form.yard_id);
  await inTransaction(async (connection) => {
    const [result] = await connection.query("INSERT INTO delivery_orders SET ?", { ...form, created_by: req.user.id });
    await saveItems(connection, result.insertId, items);
  });
  res.status(201).json({ message: `Delivery Order ${form.do_no} dibuat.` });
});

router.put("/:id", async (req, res) => {
  const order = await findOrder(req);
  const form = readForm(req.body);
  const items = readItems(req.body);
  checkYard(req.user, form.yard_id);
  if (order.used) {
    if (Number(form.yard_id) !== order.yard_id || Number(form.shipping_line_id) !== order.shipping_line_id) {
      throw fail(409, "Depot dan shipping line tidak bisa diubah karena DO ini sudah dipakai.");
    }
    const [used] = await pool.query(
      "SELECT iso_code, COUNT(*) AS total FROM release_orders WHERE do_id = ? GROUP BY iso_code",
      [order.id]
    );
    for (const row of used) {
      const quantity = items.find(([isoCode]) => isoCode === row.iso_code)?.[1] ?? 0;
      if (quantity < row.total) throw fail(409, `${row.iso_code} sudah dipakai ${row.total}, jumlahnya tidak boleh kurang.`);
    }
  }
  await inTransaction(async (connection) => {
    await connection.query("UPDATE delivery_orders SET ? WHERE id = ?", [form, order.id]);
    await connection.query("DELETE FROM delivery_order_items WHERE do_id = ?", [order.id]);
    await saveItems(connection, order.id, items);
  });
  res.json({ message: `Delivery Order ${form.do_no} diperbarui.` });
});

router.delete("/:id", async (req, res) => {
  if (req.user.role !== "admin") throw fail(403, "Hanya admin yang bisa menghapus Delivery Order.");
  const order = await findOrder(req);
  if (order.used) throw fail(409, "Delivery Order ini sudah dipakai Release Order.");
  await pool.query("DELETE FROM delivery_orders WHERE id = ?", [order.id]);
  res.json({ message: `Delivery Order ${order.do_no} dihapus.` });
});

export default router;
