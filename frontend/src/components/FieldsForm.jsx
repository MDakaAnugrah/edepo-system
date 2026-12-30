import { useState } from "react";
import api from "../lib/api.js";

// Form dari daftar field: { name, label, type, options, required, maxLength, min, disabled, wide }
export default function FieldsForm({ fields, initial = {}, path, method = "POST", submitText = "Simpan", onSaved }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const { message } = await api(path, { method, body: form });
      onSaved(message);
    } catch (err) {
      setError(err.message);
      setSending(false);
    }
  };

  const renderInput = (field) => {
    const props = {
      value: form[field.name] ?? "",
      onChange: (e) => setForm({ ...form, [field.name]: e.target.value }),
      required: field.required,
      disabled: field.disabled,
      className: "input",
    };

    if (field.options) {
      return (
        <select {...props}>
          <option value="">Pilih</option>
          {Object.entries(field.options).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      );
    }
    return (
      <input
        {...props}
        type={field.type ?? "text"}
        min={field.type === "number" ? field.min ?? 0 : undefined}
        maxLength={field.maxLength}
        autoComplete="off"
      />
    );
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 font-medium sm:grid-cols-2">
      {fields.map((field) => (
        <label key={field.name} className={field.wide ? "sm:col-span-2" : ""}>
          {field.label}
          {renderInput(field)}
        </label>
      ))}
      {error && <p role="alert" className="text-rust sm:col-span-2">{error}</p>}
      <button type="submit" disabled={sending} className="btn-primary sm:col-span-2">{submitText}</button>
    </form>
  );
}
