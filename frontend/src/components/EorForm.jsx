import { useState } from "react";
import { useAuth } from "../context/useAuth.js";
import api from "../lib/api.js";
import { formatDate, formatMoney } from "../lib/format.js";
import useApi from "../lib/useApi.js";
import Modal from "./Modal.jsx";

function EorTable({ eor, items: savedItems, onSaved }) {
  const { user } = useAuth();
  const [items, setItems] = useState(() =>
    savedItems.map((item) => ({ ...item, man_hours: Number(item.man_hours), material_cost: Number(item.material_cost) }))
  );
  const [error, setError] = useState("");
  const isDraft = eor.status === "draft";

  const changeItem = (id, values) => setItems(items.map((item) => (item.id === id ? { ...item, ...values } : item)));
  const totalOf = (item) => item.man_hours * eor.labour_rate + item.material_cost * item.quantity;
  const total = items.reduce((sum, item) => sum + totalOf(item), 0);

  const save = () => api(`/eors/${eor.id}`, { method: "PUT", body: { items } });
  const post = (action) => api(`/eors/${eor.id}/${action}`, { method: "POST" });

  const handle = (work) => async (e) => {
    e.preventDefault();
    try {
      const { message } = await work();
      onSaved(message);
    } catch (err) {
      setError(err.message);
    }
  };

  // Angka terakhir ikut disimpan sebelum disetujui
  const approve = async () => {
    await save();
    return post("approve");
  };

  const numberInput = (item, name, label) =>
    isDraft ? (
      <input
        type="number"
        min={0}
        step={name === "man_hours" ? 0.25 : 1}
        value={item[name]}
        onChange={(e) => changeItem(item.id, { [name]: e.target.value })}
        aria-label={label}
        required
        className="input mt-0 w-28"
      />
    ) : (
      Number(item[name]).toLocaleString("id-ID")
    );

  return (
    <form onSubmit={handle(save)}>
      <p>
        {eor.container_no}, {eor.iso_code}, slot {eor.yard_slot ?? "-"}. Tarif jasa {eor.line_name}: {formatMoney(eor.labour_rate)} per jam.
      </p>
      {eor.notes && <p>Catatan surveyor: {eor.notes}</p>}
      {eor.approved_at && <p>Disetujui {eor.approved_by}, {formatDate(eor.approved_at)}.</p>}

      <div className="table-wrap my-4">
        <table>
          <thead>
            <tr><th>Komponen</th><th>Kerusakan</th><th>Perbaikan</th><th>Qty</th><th>Jam kerja</th><th>Material per unit</th><th>Total</th></tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.component} ({item.location})</td>
                <td>{item.damage}</td>
                <td>{item.repair}</td>
                <td>{item.quantity}</td>
                <td>{numberInput(item, "man_hours", `Jam kerja ${item.component}`)}</td>
                <td>{numberInput(item, "material_cost", `Material ${item.component}`)}</td>
                <td>{formatMoney(totalOf(item))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-right font-display text-2xl font-bold">Total estimasi {formatMoney(total)}</p>

      {error && <p role="alert" className="mt-3 text-rust">{error}</p>}
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        {isDraft && <button type="submit" className="btn">Simpan estimasi</button>}
        {isDraft && user.role === "admin" && (
          <button type="button" onClick={handle(approve)} className="btn-primary">Setujui</button>
        )}
        {eor.status === "approved" && (
          <button type="button" onClick={handle(() => post("complete"))} className="btn-primary">Perbaikan selesai</button>
        )}
      </div>
    </form>
  );
}

export default function EorForm({ row, onClose, onSaved }) {
  const { data, error } = useApi(`/eors/${row.id}`);

  return (
    <Modal title={row.ref_no} onClose={onClose}>
      {error && <p className="text-rust">{error}</p>}
      {data && <EorTable eor={data.eor} items={data.items} onSaved={onSaved} />}
    </Modal>
  );
}
