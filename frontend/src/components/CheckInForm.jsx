import { useState } from "react";
import api from "../lib/api.js";
import Modal from "./Modal.jsx";

export default function CheckInForm({ visit, onClose, onSaved }) {
  const [truck, setTruck] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const { message } = await api(`/storing/${visit.id}/check-in`, {
        method: "POST",
        body: { truck },
      });
      onSaved(message);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Modal title={`Check in ${visit.container_no}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="grid gap-4">
        <label className="font-medium">
          Nomor truk
          <input
            value={truck}
            onChange={(e) => setTruck(e.target.value)}
            maxLength={20}
            required
            className="input"
          />
        </label>
        {error && (
          <p role="alert" className="text-rust">
            {error}
          </p>
        )}
        <button type="submit" className="btn-primary">
          Check in
        </button>
      </form>
    </Modal>
  );
}
