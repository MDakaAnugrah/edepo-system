import { useState } from "react";
import api from "../lib/api.js";
import menu from "../lib/menu.js";
import Modal from "./Modal.jsx";

const EMPTY = {
  username: "",
  role: "operator",
  is_active: 1,
  menus: [],
  yard_ids: [],
};

const toggle = (list, value) =>
  list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];

function CheckGroup({ title, options, selected, onChange }) {
  const values = options.map((option) => option.value);
  const allChecked = values.every((value) => selected.includes(value));
  const others = selected.filter((value) => !values.includes(value));

  return (
    <fieldset>
      <legend className="font-semibold">{title}</legend>
      <label className="mt-2 flex items-center gap-2 border-b border-line pb-2 font-normal">
        <input
          type="checkbox"
          checked={allChecked}
          onChange={() =>
            onChange(allChecked ? others : [...others, ...values])
          }
        />
        Pilih semua
      </label>
      {options.map((option) => (
        <label
          key={option.value}
          className="mt-2 flex items-start gap-2 font-normal"
        >
          <input
            type="checkbox"
            checked={selected.includes(option.value)}
            onChange={() => onChange(toggle(selected, option.value))}
            className="mt-1"
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

// row kosong = tambah, row terisi = ubah
export default function UserForm({ row, depots, onClose, onSaved }) {
  const [form, setForm] = useState(row ?? EMPTY);
  const [error, setError] = useState("");

  const change = (values) => setForm({ ...form, ...values });
  const bind = (name) => ({
    value: form[name] ?? "",
    onChange: (e) => change({ [name]: e.target.value }),
    className: "input",
    autoComplete: "off",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const { message } = await api(row ? `/users/${row.id}` : "/users", {
        method: row ? "PUT" : "POST",
        body: form,
      });
      onSaved(message);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Modal
      title={row ? `Ubah user ${row.username.toUpperCase()}` : "Tambah user"}
      onClose={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-4 font-medium sm:grid-cols-2"
      >
        <label>
          Nama
          <input {...bind("full_name")} maxLength={100} required />
        </label>
        <label>
          Username
          <input
            {...bind("username")}
            minLength={3}
            maxLength={50}
            required
            className="input uppercase"
          />
        </label>
        <label>
          Employee ID
          <input {...bind("employee_id")} maxLength={30} />
        </label>
        <label>
          Jabatan
          <input {...bind("position")} maxLength={100} />
        </label>
        <label>
          Email
          <input {...bind("email")} type="email" maxLength={150} />
        </label>
        <label>
          Telepon
          <input {...bind("phone")} maxLength={30} />
        </label>
        <label className="sm:col-span-2">
          Password
          <input
            {...bind("password")}
            type="password"
            onChange={(e) => change({ password: e.target.value.toLowerCase() })}
            minLength={8}
            maxLength={72}
            required={!row}
            placeholder={
              row
                ? "Kosongkan kalau tidak diganti"
                : "Minimal 8 karakter, huruf kecil"
            }
            autoComplete="new-password"
          />
        </label>
        <label>
          Role
          <select {...bind("role")}>
            <option value="admin">Admin</option>
            <option value="operator">Operator</option>
            <option value="surveyor">Surveyor</option>
          </select>
        </label>
        <label>
          Status
          <select {...bind("is_active")}>
            <option value="1">Aktif</option>
            <option value="0">Nonaktif</option>
          </select>
        </label>

        <section className="rounded-md border border-line bg-white p-4 sm:col-span-2">
          <h3 className="font-display text-xl font-bold">Hak akses</h3>
          {form.role === "admin" && (
            <p className="mt-1 font-normal">
              Admin bisa membuka semua menu dan semua depot.
            </p>
          )}
          {form.role === "surveyor" && (
            <p className="mt-1 font-normal">
              Surveyor hanya bisa membuka Survey Gate In, di depot yang
              dicentang.
            </p>
          )}
          {form.role !== "admin" && (
            <div className="mt-4 grid gap-6 sm:grid-cols-2">
              {form.role === "operator" &&
                menu.map((group) => (
                  <CheckGroup
                    key={group.label}
                    title={group.label}
                    options={group.items
                      .filter((item) => item.menu !== "admin")
                      .map((item) => ({ value: item.menu, label: item.label }))}
                    selected={form.menus}
                    onChange={(menus) => change({ menus })}
                  />
                ))}
              <CheckGroup
                title="Depot"
                options={depots.map((depot) => ({
                  value: depot.id,
                  label: `${depot.code}, ${depot.name}`,
                }))}
                selected={form.yard_ids}
                onChange={(yardIds) => change({ yard_ids: yardIds })}
              />
            </div>
          )}
        </section>

        {error && (
          <p role="alert" className="text-rust sm:col-span-2">
            {error}
          </p>
        )}
        <button type="submit" className="btn-primary sm:col-span-2">
          Simpan
        </button>
      </form>
    </Modal>
  );
}
