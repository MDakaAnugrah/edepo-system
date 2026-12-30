// ExcelJS cukup besar, jadi baru dimuat saat dipakai
const loadExcel = async () => (await import("exceljs")).default;

// columns: [{ header, key }]
export async function downloadExcel(fileName, columns, rows) {
  const ExcelJS = await loadExcel();
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Data");
  sheet.columns = columns.map((column) => ({
    ...column,
    width: Math.max(14, column.header.length + 2),
  }));
  sheet.getRow(1).font = { bold: true };
  sheet.addRows(rows);

  const url = URL.createObjectURL(
    new Blob([await workbook.xlsx.writeBuffer()]),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

// Baris pertama = judul kolom. Hasilnya array of object.
export async function readExcel(file) {
  const ExcelJS = await loadExcel();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const sheet = workbook.worksheets[0];
  const headers = sheet.getRow(1).values.map((value) => String(value).trim());

  const rows = [];
  sheet.eachRow((row, number) => {
    if (number === 1) return;
    const item = {};
    headers.forEach((header, index) => {
      const { value } = row.getCell(index);
      item[header] =
        value instanceof Date ? value.toISOString().slice(0, 10) : value;
    });
    rows.push(item);
  });
  return rows;
}
