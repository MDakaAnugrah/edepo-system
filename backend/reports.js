// Satu entri = satu menu Report. {filter:kolom} diganti kondisi depot, shipping line, dan tanggal.
const VISIT_JOIN = `
  JOIN yards y ON y.id = v.yard_id
  JOIN shipping_lines l ON l.id = v.shipping_line_id`;

const reports = {
  "move-in": {
    title: "Move In Report",
    columns: { tanggal: "Tanggal masuk", ref_no: "No order", container_no: "Container", iso_code: "ISO", size: "Size", yard: "Depot", line: "Shipping line", consignee: "Consignee", grade: "Grade", truck: "Truk", surveyor: "Surveyor" },
    dates: ["tanggal"],
    sql: `SELECT v.arrived_at AS tanggal, v.ref_no, v.container_no, v.iso_code, t.length_ft AS size, y.code AS yard, l.name AS line,
        c.name AS consignee, v.grade, v.arrival_truck AS truck, v.surveyor
      FROM container_visits v ${VISIT_JOIN}
      JOIN container_types t ON t.iso_code = v.iso_code
      LEFT JOIN consignees c ON c.id = v.consignee_id
      WHERE {filter:v.arrived_at} ORDER BY v.arrived_at DESC`,
  },
  "move-out": {
    title: "Move Out Report",
    columns: { tanggal: "Tanggal keluar", container_no: "Container", iso_code: "ISO", yard: "Depot", line: "Shipping line", do_no: "No DO", seal_no: "Seal", truck: "Truk", masuk: "Tanggal masuk", hari: "Lama (hari)" },
    dates: ["tanggal", "masuk"],
    numbers: ["hari"],
    sql: `SELECT v.departed_at AS tanggal, v.container_no, v.iso_code, y.code AS yard, l.name AS line, d.do_no, r.seal_no,
        v.departure_truck AS truck, v.arrived_at AS masuk, DATEDIFF(v.departed_at, v.arrived_at) AS hari
      FROM container_visits v ${VISIT_JOIN}
      LEFT JOIN release_orders r ON r.visit_id = v.id
      LEFT JOIN delivery_orders d ON d.id = r.do_id
      WHERE {filter:v.departed_at} ORDER BY v.departed_at DESC`,
  },
  duration: {
    title: "Duration Report",
    noDate: true,
    columns: { container_no: "Container", iso_code: "ISO", yard: "Depot", line: "Shipping line", slot: "Slot", masuk: "Tanggal masuk", hari: "Lama (hari)", kelompok: "Kelompok" },
    dates: ["masuk"],
    numbers: ["hari"],
    sql: `SELECT v.container_no, v.iso_code, y.code AS yard, l.name AS line, v.yard_slot AS slot, v.arrived_at AS masuk,
        DATEDIFF(NOW(), v.arrived_at) AS hari,
        CASE WHEN DATEDIFF(NOW(), v.arrived_at) <= 7 THEN '0-7 hari' WHEN DATEDIFF(NOW(), v.arrived_at) <= 30 THEN '8-30 hari'
          WHEN DATEDIFF(NOW(), v.arrived_at) <= 90 THEN '31-90 hari' ELSE 'Lebih dari 90 hari' END AS kelompok
      FROM container_visits v ${VISIT_JOIN}
      WHERE {filter} AND v.status = 'in_yard' ORDER BY hari DESC`,
  },
  "recap-stock": {
    title: "Recap Stock Report",
    noDate: true,
    columns: { yard: "Depot", line: "Shipping line", size20: "20", size40: "40", size45: "45", box: "Total box", teus: "Total TEUs", rusak: "Rusak" },
    numbers: ["size20", "size40", "size45", "box", "teus", "rusak"],
    sql: `SELECT y.code AS yard, l.name AS line, COUNT(CASE WHEN t.length_ft = 20 THEN 1 END) AS size20,
        COUNT(CASE WHEN t.length_ft = 40 THEN 1 END) AS size40, COUNT(CASE WHEN t.length_ft = 45 THEN 1 END) AS size45,
        COUNT(*) AS box, SUM(IF(t.length_ft = 20, 1, 2)) AS teus, COUNT(CASE WHEN v.is_damaged = 1 THEN 1 END) AS rusak
      FROM container_visits v ${VISIT_JOIN}
      JOIN container_types t ON t.iso_code = v.iso_code
      WHERE {filter} AND v.status = 'in_yard' GROUP BY y.code, l.name ORDER BY y.code, l.name`,
  },
  activity: {
    title: "Activity Report",
    columns: { tanggal: "Tanggal", masuk: "Move in", keluar: "Move out", survey: "Survey", perbaikan: "Perbaikan selesai" },
    dates: ["tanggal"],
    numbers: ["masuk", "keluar", "survey", "perbaikan"],
    sql: `SELECT a.tanggal, SUM(a.kind = 'in') AS masuk, SUM(a.kind = 'out') AS keluar, SUM(a.kind = 'survey') AS survey,
        SUM(a.kind = 'repair') AS perbaikan
      FROM (
        SELECT DATE(v.arrived_at) AS tanggal, 'in' AS kind FROM container_visits v WHERE {filter:v.arrived_at}
        UNION ALL SELECT DATE(v.departed_at), 'out' FROM container_visits v WHERE {filter:v.departed_at}
        UNION ALL SELECT DATE(v.surveyed_at), 'survey' FROM container_visits v WHERE {filter:v.surveyed_at}
        UNION ALL SELECT DATE(e.completed_at), 'repair' FROM eors e JOIN container_visits v ON v.id = e.visit_id
          WHERE {filter:e.completed_at}
      ) a GROUP BY a.tanggal ORDER BY a.tanggal DESC`,
  },
  billing: {
    title: "Billing Report",
    columns: { tanggal: "Tanggal", ref_no: "No tagihan", arah: "Arah", container_no: "Container", yard: "Depot", line: "Shipping line", consignee: "Consignee", subtotal: "Subtotal", tax: "PPN", total: "Total", status: "Status", metode: "Metode" },
    dates: ["tanggal"],
    numbers: ["subtotal", "tax", "total"],
    sql: `SELECT p.created_at AS tanggal, p.ref_no, p.direction AS arah, v.container_no, y.code AS yard, l.name AS line,
        c.name AS consignee, p.subtotal, p.tax, p.total, IF(p.status = 'paid', 'Lunas', 'Belum lunas') AS status, p.method AS metode
      FROM payments p JOIN container_visits v ON v.id = p.visit_id ${VISIT_JOIN}
      LEFT JOIN consignees c ON c.id = v.consignee_id
      WHERE {filter:p.created_at} ORDER BY p.created_at DESC, p.id DESC`,
  },
  eor: {
    title: "E.O.R Report",
    columns: { tanggal: "Tanggal", ref_no: "No EOR", container_no: "Container", yard: "Depot", line: "Shipping line", jam: "Jam kerja", labour: "Biaya jasa", material: "Material", total: "Total", status: "Status" },
    dates: ["tanggal"],
    numbers: ["jam", "labour", "material", "total"],
    sql: `SELECT e.created_at AS tanggal, e.ref_no, v.container_no, y.code AS yard, l.name AS line, SUM(i.man_hours) AS jam,
        SUM(i.man_hours) * e.labour_rate AS labour, SUM(i.material_cost * i.quantity) AS material,
        SUM(i.man_hours) * e.labour_rate + SUM(i.material_cost * i.quantity) AS total,
        CASE e.status WHEN 'draft' THEN 'Draft' WHEN 'approved' THEN 'Disetujui' ELSE 'Selesai' END AS status
      FROM eors e JOIN container_visits v ON v.id = e.visit_id ${VISIT_JOIN}
      JOIN damage_items i ON i.visit_id = v.id
      WHERE {filter:e.created_at}
      GROUP BY e.id, e.created_at, e.ref_no, v.container_no, y.code, l.name, e.labour_rate, e.status ORDER BY e.id DESC`,
  },
};

const ediColumns = { tanggal: "Tanggal", container_no: "Container", iso_code: "ISO", yard: "Depot", line: "Shipping line", file_name: "File EDI" };
const ediSql = (condition) => `
  SELECT g.id AS edi_id, g.created_at AS tanggal, g.direction AS arah, v.container_no, v.iso_code, y.code AS yard, l.name AS line, g.file_name
  FROM edi_logs g JOIN container_visits v ON v.id = g.visit_id ${VISIT_JOIN}
  WHERE {filter:g.created_at} ${condition} ORDER BY g.id DESC`;

reports["edi-in"] = { title: "EDI In Report", columns: ediColumns, dates: ["tanggal"], sql: ediSql("AND g.direction = 'IN'") };
reports["edi-out"] = { title: "EDI Out Report", columns: ediColumns, dates: ["tanggal"], sql: ediSql("AND g.direction = 'OUT'") };
reports["edi-log"] = { title: "EDI Log Report", columns: { arah: "Arah", ...ediColumns }, dates: ["tanggal"], sql: ediSql("") };

export default reports;
