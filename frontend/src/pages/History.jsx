import { useState } from "react";
import { formatDate, STATUS } from "../lib/format.js";
import useApi from "../lib/useApi.js";

export default function History() {
  const [text, setText] = useState("");
  const [filter, setFilter] = useState({ search: "", status: "", page: 1 });
  const { data, error } = useApi(`/visits?${new URLSearchParams(filter)}`);

  const handleSearch = (e) => {
    e.preventDefault();
    setFilter({ ...filter, search: text.trim(), page: 1 });
  };

  return (
    <>
      <h1 className="font-display text-4xl font-bold">Riwayat container</h1>

      <form
        onSubmit={handleSearch}
        className="my-6 flex flex-wrap items-end gap-3 font-medium"
      >
        <label className="grow sm:max-w-sm">
          Nomor container atau BL
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="input"
          />
        </label>
        <label>
          Status
          <select
            value={filter.status}
            onChange={(e) =>
              setFilter({ ...filter, status: e.target.value, page: 1 })
            }
            className="input"
          >
            <option value="">Semua</option>
            {Object.entries(STATUS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn">
          Cari
        </button>
      </form>

      {error && <p className="text-rust">{error}</p>}
      {data && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Container</th>
                  <th>Status</th>
                  <th>Shipping line</th>
                  <th>BL</th>
                  <th>Yard</th>
                  <th>Masuk</th>
                  <th>Truk masuk</th>
                  <th>Keluar</th>
                  <th>Truk keluar</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((v) => (
                  <tr key={v.id}>
                    <td className="font-semibold">{v.container_no}</td>
                    <td>{STATUS[v.status]}</td>
                    <td>{v.line_name}</td>
                    <td>{v.bl_number}</td>
                    <td>{v.yard_name}</td>
                    <td>{formatDate(v.arrived_at)}</td>
                    <td>{v.arrival_truck ?? "-"}</td>
                    <td>{formatDate(v.departed_at)}</td>
                    <td>{v.departure_truck ?? "-"}</td>
                  </tr>
                ))}
                {data.rows.length === 0 && (
                  <tr>
                    <td colSpan={9}>Tidak ada container yang cocok.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <button
              type="button"
              disabled={filter.page === 1}
              onClick={() => setFilter({ ...filter, page: filter.page - 1 })}
              className="btn"
            >
              Sebelumnya
            </button>
            <span>
              Halaman {filter.page} dari {data.pages}, total {data.total}
            </span>
            <button
              type="button"
              disabled={filter.page >= data.pages}
              onClick={() => setFilter({ ...filter, page: filter.page + 1 })}
              className="btn"
            >
              Berikutnya
            </button>
          </div>
        </>
      )}
    </>
  );
}
