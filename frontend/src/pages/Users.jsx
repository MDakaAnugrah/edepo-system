import { useState } from "react";
import UserForm from "../components/UserForm.jsx";
import { confirmAction, showSuccess } from "../lib/alert.js";
import api from "../lib/api.js";
import useApi from "../lib/useApi.js";

const ROLES = { admin: "Admin", operator: "Operator", surveyor: "Surveyor" };

export default function Users() {
  const { data, error, reload } = useApi("/users");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null); // null = tertutup, {} = tambah, { row } = ubah

  if (error) return <p className="text-rust">{error}</p>;
  if (!data) return <p>Memuat data...</p>;

  const describeMenus = (user) => {
    if (user.role === "admin") return "Semua";
    if (user.role === "surveyor") return "Survey";
    return `${user.menus.length} menu`;
  };

  const describeDepots = (user) => {
    if (user.role === "admin") return "Semua";
    const codes = data.depots
      .filter((depot) => user.yard_ids.includes(depot.id))
      .map((depot) => depot.code);
    return codes.join(", ") || "Belum ada";
  };

  const users = data.users.filter((user) =>
    [user.full_name, user.username, user.employee_id, user.position, user.email]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  const handleSaved = (text) => {
    setEditing(null);
    showSuccess(text);
    reload();
  };

  const handleDelete = async (user) => {
    const result = await confirmAction({
      title: `Hapus ${user.username.toUpperCase()}?`,
      text: `${user.full_name} tidak akan bisa login lagi.`,
      confirmText: "Ya, hapus",
      run: () => api(`/users/${user.id}`, { method: "DELETE" }),
    });
    if (result) handleSaved(result.message);
  };

  return (
    <>
      <h1 className="font-display text-4xl font-bold">User</h1>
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
        <button
          type="button"
          onClick={() => setEditing({})}
          className="btn-primary"
        >
          Tambah user
        </button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Aksi</th>
              <th>Nama</th>
              <th>Username</th>
              <th>Role</th>
              <th>Status</th>
              <th>Akses menu</th>
              <th>Akses depot</th>
              <th>Employee ID</th>
              <th>Jabatan</th>
              <th>Email</th>
              <th>Telepon</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td className="space-x-2">
                  <button
                    type="button"
                    onClick={() => setEditing({ row: user })}
                    className="btn"
                  >
                    Ubah
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(user)}
                    className="btn"
                  >
                    Hapus
                  </button>
                </td>
                <td className="font-semibold">{user.full_name}</td>
                <td>{user.username.toUpperCase()}</td>
                <td>{ROLES[user.role]}</td>
                <td className={user.is_active ? "" : "text-rust"}>
                  {user.is_active ? "Aktif" : "Nonaktif"}
                </td>
                <td>{describeMenus(user)}</td>
                <td>{describeDepots(user)}</td>
                <td>{user.employee_id ?? "-"}</td>
                <td>{user.position ?? "-"}</td>
                <td>{user.email ?? "-"}</td>
                <td>{user.phone ?? "-"}</td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={11}>Tidak ada user yang cocok.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <UserForm
          row={editing.row}
          depots={data.depots}
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
        />
      )}
    </>
  );
}
