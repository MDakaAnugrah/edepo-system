// Contoh pesan CODECO (EDIFACT) saat container masuk atau keluar.
// Di demo ini hanya disimpan, tidak dikirim ke shipping line.
export default async function saveEdi(connection, direction, visit) {
  const [[data]] = await connection.query(
    `SELECT y.code AS yard, l.code AS line, DATE_FORMAT(NOW(), '%y%m%d:%H%i') AS prepared,
       DATE_FORMAT(NOW(), '%Y%m%d%H%i') AS moved, DATE_FORMAT(NOW(), '%y%m%d%H%i%s') AS stamp
     FROM yards y, shipping_lines l WHERE y.id = ? AND l.id = ?`,
    [visit.yard_id, visit.shipping_line_id]
  );
  const reference = `${data.stamp}${visit.id}`;
  const segments = [
    `UNH+1+CODECO:D:95B:UN`,
    `BGM+${direction === "IN" ? 34 : 36}+${reference}+9`,
    `NAD+CF+${data.line}`,
    `EQD+CN+${visit.container_no}+${visit.iso_code}:102:5++${direction === "IN" ? 3 : 2}+${visit.load_status === "LD" ? 5 : 4}`,
    `DTM+7:${data.moved}:203`,
    `LOC+165+${data.yard}`,
  ];
  const content = [
    `UNB+UNOA:2+${data.yard}+${data.line}+${data.prepared}+${reference}`,
    ...segments,
    `UNT+${segments.length + 1}+1`,
    `UNZ+1+${reference}`,
  ].join("'\n");

  await connection.query("INSERT INTO edi_logs SET ?, created_at = NOW()", {
    direction,
    visit_id: visit.id,
    file_name: `CODECO_${direction}_${visit.container_no}_${data.stamp}.edi`,
    content: `${content}'`,
  });
}
