import { useState } from "react";
import { confirmAction, showSuccess } from "../lib/alert.js";
import api from "../lib/api.js";
import useApi from "../lib/useApi.js";
import Pagination from "./Pagination.jsx";

// Halaman daftar: judul, pencarian, filter status, tabel, dan halaman.
// columns: [{ label, value: (row) => isi sel }]
// actions(row, tools), toolbar(tools), renderModal(modal, { onClose, onSaved })
// tools.open(type, row) membuka modal, tools.ask({...}) bertanya dulu lalu memanggil API
export default function ListPage({
  title, intro, path, params = {}, searchLabel, statuses, allLabel = "Semua", columns, actions, toolbar, renderModal, emptyText,
}) {
  const [text, setText] = useState("");
  const [filter, setFilter] = useState({ search: "", status: "", page: 1 });
  const { data, error, reload } = useApi(`${path}?${new URLSearchParams({ ...params, ...filter })}`);
  const [modal, setModal] = useState(null);

  const handleSaved = (message) => {
    setModal(null);
    showSuccess(message);
    reload();
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setFilter({ ...filter, search: text.trim(), page: 1 });
  };

  const tools = {
    open: (type, row) => setModal({ type, row }),
    ask: async ({ url, method = "POST", ...question }) => {
      const result = await confirmAction({ ...question, run: () => api(url, { method }) });
      if (result) handleSaved(result.message);
    },
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto font-display text-4xl font-bold">{title}</h1>
        {toolbar?.(tools)}
      </div>
      {intro && <p className="mt-1 max-w-3xl text-petrol/75">{intro}</p>}

      <form onSubmit={handleSearch} className="my-6 flex flex-wrap items-end gap-3 font-medium">
        <label className="grow sm:max-w-sm">
          {searchLabel}
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} className="input" />
        </label>
        {statuses && (
          <label>
            Status
            <select value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value, page: 1 })} className="input">
              <option value="">{allLabel}</option>
              {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        )}
        <button type="submit" className="btn">Cari</button>
      </form>

      {error && <p className="text-rust">{error}</p>}
      {data && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {actions && <th>Aksi</th>}
                  {columns.map((column) => <th key={column.label}>{column.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <tr key={row.id}>
                    {actions && <td className="space-x-2">{actions(row, tools)}</td>}
                    {columns.map((column) => <td key={column.label}>{column.value(row) ?? "-"}</td>)}
                  </tr>
                ))}
                {data.rows.length === 0 && (
                  <tr><td colSpan={columns.length + 1}>{emptyText ?? "Tidak ada data yang cocok."}</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination page={filter.page} pages={data.pages} total={data.total} onChange={(page) => setFilter({ ...filter, page })} />
        </>
      )}

      {modal && renderModal(modal, { onClose: () => setModal(null), onSaved: handleSaved })}
    </>
  );
}
