// Nomor urut per depot per bulan, contoh IN-NRT-2612-00001
export default async function nextRefNo(connection, table, type, yardId, suffix = "") {
  const [[{ prefix }]] = await connection.query(
    "SELECT CONCAT(?, '-', code, '-', DATE_FORMAT(NOW(), '%y%m'), '-', ?) AS prefix FROM yards WHERE id = ?",
    [type, suffix, yardId]
  );
  const [[{ last }]] = await connection.query("SELECT MAX(ref_no) AS last FROM ?? WHERE ref_no LIKE ?", [
    table,
    `${prefix}%`,
  ]);
  const number = last ? Number(last.slice(-5)) + 1 : 1;
  return prefix + String(number).padStart(5, "0");
}
