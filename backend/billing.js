import nextRefNo from "./refNo.js";

const TAX_RATE = 0.11; // PPN 11%

async function savePayment(connection, direction, visit, items) {
  const subtotal = items.reduce((sum, item) => sum + item.quantity * Number(item.price), 0);
  const tax = Math.round(subtotal * TAX_RATE);
  const [result] = await connection.query("INSERT INTO payments SET ?, created_at = NOW()", {
    ref_no: await nextRefNo(connection, "payments", "INV", visit.yard_id, direction === "IN" ? "I" : "O"),
    direction,
    visit_id: visit.id,
    subtotal,
    tax,
    total: subtotal + tax,
  });
  for (const item of items) {
    await connection.query("INSERT INTO payment_items SET ?", { ...item, payment_id: result.insertId });
  }
}

// Tagihan masuk: service + cleaning (kalau ada) + administrasi
export async function billGateIn(connection, visit) {
  const [services] = await connection.query(
    "SELECT name AS description, 1 AS quantity, price FROM services WHERE id IN (?, ?) OR code = 'ADMIN'",
    [visit.service_id, visit.cleaning_id]
  );
  await savePayment(connection, "IN", visit, services);
}

// Tagihan keluar: lift on + penumpukan setelah masa bebas biaya + administrasi
export async function billGateOut(connection, visit) {
  const [[{ storageDays }]] = await connection.query(
    `SELECT GREATEST(DATEDIFF(NOW(), v.arrived_at) - l.free_days, 0) AS storageDays
     FROM container_visits v JOIN shipping_lines l ON l.id = v.shipping_line_id WHERE v.id = ?`,
    [visit.id]
  );
  const [services] = await connection.query(
    `SELECT name AS description, IF(code = 'STORAGE', ?, 1) AS quantity, price
     FROM services WHERE code IN ('LIFTON', 'ADMIN') OR (code = 'STORAGE' AND ? > 0)`,
    [storageDays, storageDays]
  );
  await savePayment(connection, "OUT", visit, services);
}
