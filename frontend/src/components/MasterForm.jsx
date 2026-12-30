import { useState } from "react";
import api from "../lib/api.js";
import Modal from "./Modal.jsx";

// row kosong = tambah, row terisi = ubah
export default function MasterForm({ type, master, row, onClose, onSaved }) {
  const [form, setForm] = useState(row ?? {});
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const { message } = await api(
        row ? `/masters/${type}/${row[master.key]}` : `/masters/${type}`,
        {
          method: row ? "PUT" : "POST",
          body: form,
        },
      );
      onSaved(message);
    } catch (err) {
      setError(err.message);
    }
  };

  const renderInput = (field) => {
    const props = {
      value: form[field.name] ?? "",
      onChange: (e) => setForm({ ...form, [field.name]: e.target.value }),
      required: field.required,
      disabled: Boolean(row) && field.name === master.key,
      className: "input",
    };

    if (field.options) {
      return (
        <select {...props}>
          <option value="">Pilih</option>
          {Object.entries(field.options).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      );
    }
    return (
      <input
        {...props}
        type={field.type ?? "text"}
        min={field.type === "number" ? 0 : undefined}
        maxLength={field.maxLength}
        autoComplete="off"
      />
    );
  };

  return (
    <Modal
      title={`${row ? "Ubah" : "Tambah"} ${master.title}`}
      onClose={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="grid gap-4 font-medium sm:grid-cols-2"
      >
        {master.fields.map((field) => (
          <label key={field.name}>
            {field.label}
            {renderInput(field)}
          </label>
        ))}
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
