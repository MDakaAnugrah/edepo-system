import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api.js";
import useApi from "../lib/useApi.js";
import Modal from "./Modal.jsx";

// Pilih storing order yang sudah check in untuk disurvey
export default function PickOrder({ onClose }) {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const { data, error } = useApi(
    `/survey/waiting?${new URLSearchParams({ search })}`,
  );
  const [startError, setStartError] = useState("");

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(text.trim());
  };

  const handlePick = async (order) => {
    try {
      await api(`/survey/${order.id}/start`, { method: "POST" });
      navigate(`/survey/${order.id}`);
    } catch (err) {
      setStartError(err.message);
    }
  };

  return (
    <Modal title="Pilih Storing Order" onClose={onClose}>
      <form onSubmit={handleSearch} className="flex items-end gap-2">
        <label className="grow font-medium">
          Nomor container
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="input"
          />
        </label>
        <button type="submit" className="btn">
          Cari
        </button>
      </form>
      {(error || startError) && (
        <p role="alert" className="mt-4 text-rust">
          {error || startError}
        </p>
      )}
      <ul className="mt-4 grid gap-2">
        {data?.rows.map((order) => (
          <li key={order.id}>
            <button
              type="button"
              onClick={() => handlePick(order)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-md border border-line bg-white p-4 text-left hover:border-petrol"
            >
              <span>
                <span className="block text-lg font-semibold">
                  {order.container_no}
                </span>
                <span className="block text-petrol/70">
                  {order.ref_no}, {order.line_name}
                </span>
              </span>
              <span className="font-semibold">{order.iso_code}</span>
            </button>
          </li>
        ))}
      </ul>
      {data?.rows.length === 0 && (
        <p className="mt-4">
          Tidak ada container yang menunggu survey. Pastikan container sudah
          check in.
        </p>
      )}
    </Modal>
  );
}
