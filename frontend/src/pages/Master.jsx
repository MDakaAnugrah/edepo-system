import { useState } from "react";
import { useParams } from "react-router-dom";
import MasterForm from "../components/MasterForm.jsx";
import { useAuth } from "../context/useAuth.js";
import { confirmAction, showSuccess } from "../lib/alert.js";
import api from "../lib/api.js";
import useApi from "../lib/useApi.js";

function showValue(field, value) {
  if (value === null || value === "") return "-";
  if (field.options) return field.options[value];
  if (field.type === "number") return Number(value).toLocaleString("id-ID");
  return value;
}

function MasterTable({ type }) {
  const { user } = useAuth();
  const { data, error, reload } = useApi(`/masters/${type}`);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null); // null = tertutup, {} = tambah, { row } = ubah

  if (error) return <p className="text-rust">{error}</p>;
  if (!data) return <p>Memuat data...</p>;

  const isAdmin = user.role === "admin";
  const columns = data.fields;
  const rows = data.rows.filter((row) =>
    columns.some((field) =>
      String(showValue(field, row[field.name]))
        .toLowerCase()
        .includes(search.toLowerCase()),
    ),
  );

  const handleSaved = (text) => {
    setEditing(null);
    showSuccess(text);
    reload();
  };

  const handleDelete = async (row) => {
    const result = await confirmAction({
      title: `Hapus ${row.name ?? row.code ?? row.iso_code}?`,
      text: "Data yang dihapus tidak bisa dikembalikan.",
      confirmText: "Ya, hapus",
      run: () => api(`/masters/${type}/${row[data.key]}`, { method: "DELETE" }),
    });
    if (result) handleSaved(result.message);
  };

  return (
    <>
      <h1 className="font-display text-4xl font-bold">{data.title}</h1>
      <div className="my-6 flex flex-wrap items-end justify-between gap-4">
        <label className="grow font-medium sm:max-w-sm">
          Cari
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input"
          />
        </label>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setEditing({})}
            className="btn-primary"
          >
            Tambah {data.title}
          </button>
        )}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {columns.map((field) => (
                <th key={field.name}>{field.label}</th>
              ))}
              {isAdmin && <th>Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[data.key]}>
                {columns.map((field) => (
                  <td key={field.name}>{showValue(field, row[field.name])}</td>
                ))}
                {isAdmin && (
                  <td className="space-x-2">
                    <button
                      type="button"
                      onClick={() => setEditing({ row })}
                      className="btn"
                    >
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(row)}
                      className="btn"
                    >
                      Hapus
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1}>Tidak ada data yang cocok.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <MasterForm
          type={type}
          master={data}
          row={editing.row}
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
        />
      )}
    </>
  );
}

// key membuat pencarian dan pesan kosong lagi saat pindah menu
export default function Master() {
  const { type } = useParams();
  return <MasterTable key={type} type={type} />;
}
