import { useState } from "react";
import api from "../lib/api.js";
import { today } from "../lib/format.js";
import useApi from "../lib/useApi.js";
import Modal from "./Modal.jsx";

// row kosong = tambah, row terisi = ubah
export default function DeliveryOrderForm({ row, onClose, onSaved }) {
  const { data: options, error: loadError } = useApi("/yards/options");
  const [form, setForm] = useState(row ?? { do_date: today(), items: [{ iso_code: "", quantity: 1 }] });
  const [error, setError] = useState("");

  const change = (values) => setForm({ ...form, ...values });
  const changeItem = (index, values) =>
    change({ items: form.items.map((item, i) => (i === index ? { ...item, ...values } : item)) });
  const bind = (name) => ({
    value: form[name] ?? "",
    onChange: (e) => change({ [name]: e.target.value }),
    className: "input",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const { message } = await api(row ? `/delivery-orders/${row.id}` : "/delivery-orders", {
        method: row ? "PUT" : "POST",
        body: form,
      });
      onSaved(message);
    } catch (err) {
      setError(err.message);
    }
  };

  const isUsed = Boolean(row?.used);

  return (
    <Modal title={row ? `Ubah ${row.do_no}` : "Tambah Delivery Order"} onClose={onClose}>
      {loadError && <p className="text-rust">{loadError}</p>}
      {options && (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 font-medium sm:grid-cols-2">
          <label>No DO<input {...bind("do_no")} maxLength={50} required className="input uppercase" /></label>
          <label>
            Depot
            <select {...bind("yard_id")} disabled={isUsed} required>
              <option value="">Pilih depot</option>
              {options.yards.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
            </select>
          </label>
          <label>
            Shipping Line
            <select {...bind("shipping_line_id")} disabled={isUsed} required>
              <option value="">Pilih shipping line</option>
              {options.lines.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
          <label>
            Consignee
            <select {...bind("consignee_id")} required>
              <option value="">Pilih consignee</option>
              {options.consignees.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>Tanggal DO<input type="date" {...bind("do_date")} required /></label>
          <label>Expired DO<input type="date" {...bind("expired_date")} min={form.do_date} required /></label>
          <label>Vessel<input {...bind("vessel")} maxLength={100} /></label>
          <label>Voyage<input {...bind("voyage")} maxLength={50} /></label>
          <label>Tujuan<input {...bind("destination")} maxLength={100} /></label>
          <label>Remark<input {...bind("remark")} maxLength={255} /></label>

          <fieldset className="grid gap-3 rounded-md border border-line bg-white p-4 sm:col-span-2">
            <legend className="px-2 font-semibold">Container yang boleh diambil</legend>
            {form.items.map((item, index) => (
              <div key={index} className="flex items-end gap-2">
                <label className="min-w-0 grow">
                  Tipe
                  <select value={item.iso_code} onChange={(e) => changeItem(index, { iso_code: e.target.value })} required className="input">
                    <option value="">Pilih tipe</option>
                    {options.types.map((t) => <option key={t.iso_code} value={t.iso_code}>{t.iso_code}, {t.label}</option>)}
                  </select>
                </label>
                <label className="w-24">
                  Jumlah
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={item.quantity}
                    onChange={(e) => changeItem(index, { quantity: e.target.value })}
                    required
                    className="input"
                  />
                </label>
                <button
                  type="button"
                  disabled={form.items.length === 1}
                  onClick={() => change({ items: form.items.filter((_, i) => i !== index) })}
                  className="btn"
                >
                  Hapus
                </button>
              </div>
            ))}
            <button type="button" onClick={() => change({ items: [...form.items, { iso_code: "", quantity: 1 }] })} className="btn justify-self-start">
              Tambah tipe
            </button>
          </fieldset>

          {error && <p role="alert" className="text-rust sm:col-span-2">{error}</p>}
          <button type="submit" className="btn-primary sm:col-span-2">Simpan</button>
        </form>
      )}
    </Modal>
  );
}
