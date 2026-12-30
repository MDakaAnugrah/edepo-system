import { useState } from "react";
import api from "../lib/api.js";
import useApi from "../lib/useApi.js";
import Modal from "./Modal.jsx";

// Pilih DO dan tipe container yang kuotanya masih ada. Satu container = satu release order.
export default function ReleaseForm({ onClose, onSaved }) {
  const { data, error: loadError } = useApi("/release-orders/quota");
  const [index, setIndex] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const quota = data?.rows[index];

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const body = { do_id: quota.do_id, iso_code: quota.iso_code, quantity };
      const { message } = await api("/release-orders", { method: "POST", body });
      onSaved(message);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Modal title="Tambah Release Order" onClose={onClose}>
      {loadError && <p className="text-rust">{loadError}</p>}
      {data?.rows.length === 0 && <p>Tidak ada Delivery Order yang masih berlaku dan punya sisa kuota. Buat Delivery Order dulu.</p>}
      {data?.rows.length > 0 && (
        <form onSubmit={handleSubmit} className="grid gap-4 font-medium">
          <label>
            Delivery Order
            <select value={index} onChange={(e) => setIndex(e.target.value)} required className="input">
              <option value="">Pilih DO dan tipe container</option>
              {data.rows.map((row, i) => (
                <option key={`${row.do_id}-${row.iso_code}`} value={i}>
                  {row.do_no}, {row.iso_code} ({row.line_name}), sisa {row.remaining}
                </option>
              ))}
            </select>
          </label>
          {quota && <p className="font-normal">{quota.type_label} untuk {quota.consignee_name}.</p>}
          <label>
            Jumlah container
            <input
              type="number"
              min={1}
              max={quota?.remaining ?? 1}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              required
              className="input"
            />
          </label>
          {error && <p role="alert" className="text-rust">{error}</p>}
          <button type="submit" className="btn-primary">Buat Release Order</button>
        </form>
      )}
    </Modal>
  );
}
