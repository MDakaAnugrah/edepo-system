import { useState } from "react";
import { useParams } from "react-router-dom";
import Modal from "../components/Modal.jsx";
import { showError } from "../lib/alert.js";
import { downloadExcel } from "../lib/excel.js";
import { daysAgo, formatDate, today } from "../lib/format.js";
import useApi from "../lib/useApi.js";

const SHOWN = 200; // supaya tabel panjang tetap ringan, Excel tetap berisi semua baris

function EdiFile({ id, onClose }) {
  const { data, error } = useApi(`/reports/edi/${id}`);

  return (
    <Modal title="Isi file EDI" onClose={onClose}>
      {error && <p className="text-rust">{error}</p>}
      {data && (
        <>
          <p className="break-all">{data.file_name}</p>
          <pre className="mt-3 overflow-x-auto rounded-md border border-line bg-white p-4 text-sm">{data.content}</pre>
          <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(data.content)}`} download={data.file_name} className="btn-primary mt-4 inline-block">
            Unduh
          </a>
        </>
      )}
    </Modal>
  );
}

function ReportTable({ type }) {
  const { data: options } = useApi("/reports/filters");
  const [filter, setFilter] = useState({ yard_id: "", shipping_line_id: "", from: daysAgo(30), to: today() });
  const { data, error } = useApi(`/reports/${type}?${new URLSearchParams(filter)}`);
  const [ediId, setEdiId] = useState(null);

  const bind = (name) => ({
    value: filter[name],
    onChange: (e) => setFilter({ ...filter, [name]: e.target.value }),
    className: "input",
  });

  if (!data) return <p className={error ? "text-rust" : ""}>{error || "Memuat report..."}</p>;

  const columns = Object.entries(data.columns);
  const isEdi = type.startsWith("edi-");

  const show = (key, value) => {
    if (value === null || value === undefined) return "-";
    if (data.dates.includes(key)) return formatDate(value);
    if (data.numbers.includes(key)) return value.toLocaleString("id-ID");
    return value;
  };

  const sumOf = (key) => data.rows.reduce((sum, row) => sum + row[key], 0);
  const totals = data.numbers.filter((key) => key !== "hari");

  const handleExport = async () => {
    try {
      await downloadExcel(`${type}-${today()}.xlsx`, columns.map(([key, header]) => ({ key, header })), data.rows);
    } catch (err) {
      showError(err.message);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto font-display text-4xl font-bold">{data.title}</h1>
        <button type="button" disabled={data.rows.length === 0} onClick={handleExport} className="btn-primary">Ekspor Excel</button>
      </div>

      <div className="my-6 grid gap-3 font-medium sm:grid-cols-2 lg:grid-cols-4">
        <label>
          Depot
          <select {...bind("yard_id")}>
            <option value="">Semua</option>
            {options?.yards.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
          </select>
        </label>
        <label>
          Shipping Line
          <select {...bind("shipping_line_id")}>
            <option value="">Semua</option>
            {options?.lines.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
        {!data.noDate && (
          <>
            <label>Dari<input type="date" {...bind("from")} max={filter.to} /></label>
            <label>Sampai<input type="date" {...bind("to")} min={filter.from} /></label>
          </>
        )}
      </div>

      {error && <p className="mb-3 text-rust">{error}</p>}
      <p className="mb-2">
        {data.rows.length.toLocaleString("id-ID")} baris
        {data.rows.length > SHOWN && `, ditampilkan ${SHOWN} pertama. Ekspor Excel berisi semuanya`}.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {isEdi && <th>Aksi</th>}
              {columns.map(([key, label]) => <th key={key}>{label}</th>)}
            </tr>
          </thead>
          <tbody>
            {data.rows.slice(0, SHOWN).map((row, index) => (
              <tr key={index}>
                {isEdi && <td><button type="button" onClick={() => setEdiId(row.edi_id)} className="btn">Lihat isi</button></td>}
                {columns.map(([key]) => <td key={key}>{show(key, row[key])}</td>)}
              </tr>
            ))}
            {data.rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1}>
                  {isEdi ? "Belum ada file EDI. File dibuat saat container Completed In atau Completed Out." : "Tidak ada data di periode ini."}
                </td>
              </tr>
            )}
          </tbody>
          {totals.length > 0 && data.rows.length > 0 && (
            <tfoot>
              <tr className="font-semibold">
                {columns.map(([key], index) => (
                  <td key={key}>{totals.includes(key) ? show(key, sumOf(key)) : index === 0 ? "Total" : ""}</td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {ediId && <EdiFile id={ediId} onClose={() => setEdiId(null)} />}
    </>
  );
}

// key membuat filter kembali ke awal saat pindah report
export default function Report() {
  const { type } = useParams();
  return <ReportTable key={type} type={type} />;
}
