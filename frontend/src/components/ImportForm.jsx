import { useState } from "react";
import api from "../lib/api.js";
import { downloadExcel, readExcel } from "../lib/excel.js";
import Modal from "./Modal.jsx";

const EXAMPLE = {
  depot: "NRT",
  shipping_line: "BLW",
  container_no: "BLWU9000011",
  iso_code: "22G1",
  service: "LIFTOFF",
  eta: "2027-01-05",
  load_status: "LD",
  bl_number: "BL-0099",
  consignee: "PT Contoh Samudra",
  vessel: "MV Contoh",
  voyage: "001N",
  port_of_loading: "Pelabuhan Contoh",
  remark: "",
};
const COLUMNS = Object.keys(EXAMPLE).map((key) => ({ header: key, key }));

export default function ImportForm({ onClose, onSaved }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      const rows = await readExcel(file);
      const { message } = await api("/storing/import", {
        method: "POST",
        body: { rows },
      });
      onSaved(message);
    } catch (err) {
      setError(err.message);
      setSending(false);
    }
  };

  return (
    <Modal title="Impor dari Excel" onClose={onClose}>
      <form onSubmit={handleSubmit} className="grid gap-4">
        <p>
          Isi kolom depot, shipping_line, dan service dengan{" "}
          <strong>kode</strong> dari menu Master. Kalau ada satu baris yang
          salah, tidak ada data yang masuk.
        </p>
        <button
          type="button"
          onClick={() =>
            downloadExcel("template-storing-order.xlsx", COLUMNS, [EXAMPLE])
          }
          className="btn justify-self-start"
        >
          Unduh template
        </button>
        <label className="font-medium">
          File .xlsx
          <input
            type="file"
            accept=".xlsx"
            onChange={(e) => setFile(e.target.files[0])}
            required
            className="input"
          />
        </label>
        {error && (
          <p role="alert" className="whitespace-pre-line text-rust">
            {error}
          </p>
        )}
        <button type="submit" disabled={sending} className="btn-primary">
          {sending ? "Mengimpor..." : "Impor"}
        </button>
      </form>
    </Modal>
  );
}
