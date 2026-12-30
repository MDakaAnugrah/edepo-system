import { useState } from "react";
import CheckInForm from "../components/CheckInForm.jsx";
import ImportForm from "../components/ImportForm.jsx";
import StoringForm from "../components/StoringForm.jsx";
import { useAuth } from "../context/useAuth.js";
import { confirmAction, showError, showSuccess } from "../lib/alert.js";
import api from "../lib/api.js";
import { downloadExcel } from "../lib/excel.js";
import { formatDate, STATUS } from "../lib/format.js";
import useApi from "../lib/useApi.js";

const EXCEL_COLUMNS = [
  { header: "No Order", key: "ref_no" },
  { header: "Status", key: "status" },
  { header: "Depot", key: "yard_code" },
  { header: "Shipping Line", key: "line_name" },
  { header: "Container", key: "container_no" },
  { header: "ISO Code", key: "iso_code" },
  { header: "Size", key: "size" },
  { header: "MT/LD", key: "load_status" },
  { header: "Service", key: "service_name" },
  { header: "Consignee", key: "consignee_name" },
  { header: "BL No", key: "bl_number" },
  { header: "Vessel", key: "vessel" },
  { header: "Voyage", key: "voyage" },
  { header: "ETA", key: "eta" },
  { header: "Check In", key: "checked_in_at" },
  { header: "Truk", key: "arrival_truck" },
  { header: "Surveyor", key: "surveyor" },
  { header: "Grade", key: "grade" },
  { header: "Remark", key: "remark" },
];

export default function StoringOrder() {
  const { user } = useAuth();
  const { data: options } = useApi("/yards/options");
  const [text, setText] = useState("");
  const [filter, setFilter] = useState({
    search: "",
    status: "",
    yard_id: "",
    shipping_line_id: "",
    page: 1,
  });
  const { data, error, reload } = useApi(
    `/storing?${new URLSearchParams(filter)}`,
  );
  const [modal, setModal] = useState(null); // { type, visit }

  const closeModal = () => setModal(null);
  const changeFilter = (values) => setFilter({ ...filter, page: 1, ...values });

  const handleSaved = (result) => {
    closeModal();
    showSuccess(result);
    reload();
  };

  const handleSearch = (e) => {
    e.preventDefault();
    changeFilter({ search: text.trim() });
  };

  const handleExport = async () => {
    try {
      const result = await api(
        `/storing?${new URLSearchParams({ ...filter, all: 1 })}`,
      );
      const rows = result.rows.map((row) => ({
        ...row,
        status: STATUS[row.status],
      }));
      await downloadExcel("storing-order.xlsx", EXCEL_COLUMNS, rows);
    } catch (err) {
      showError(err.message);
    }
  };

  const handleDelete = async (v) => {
    const result = await confirmAction({
      title: `Hapus ${v.container_no}?`,
      text: `Storing order ${v.ref_no} tidak bisa dikembalikan.`,
      confirmText: "Ya, hapus",
      run: () => api(`/storing/${v.id}`, { method: "DELETE" }),
    });
    if (result) handleSaved(result.message);
  };

  const handleCancel = async (v) => {
    const result = await confirmAction({
      title: `Batalkan check in ${v.container_no}?`,
      text: "Statusnya kembali ke Waiting For Check In dan hasil survey ikut terhapus.",
      confirmText: "Ya, batalkan",
      run: () => api(`/storing/${v.id}/cancel-check-in`, { method: "POST" }),
    });
    if (result) handleSaved(result.message);
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto font-display text-4xl font-bold">
          Storing Order / Container IN
        </h1>
        <button type="button" onClick={handleExport} className="btn">
          Ekspor Excel
        </button>
        <button
          type="button"
          onClick={() => setModal({ type: "import" })}
          className="btn"
        >
          Impor Excel
        </button>
        <button
          type="button"
          onClick={() => setModal({ type: "form" })}
          className="btn-primary"
        >
          Tambah
        </button>
      </div>

      <form
        onSubmit={handleSearch}
        className="my-6 grid items-end gap-3 font-medium sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]"
      >
        <label>
          Nomor order, container, atau BL
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="input"
          />
        </label>
        <label>
          Status
          <select
            value={filter.status}
            onChange={(e) => changeFilter({ status: e.target.value })}
            className="input"
          >
            <option value="">Belum jadi stock</option>
            {Object.entries(STATUS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Depot
          <select
            value={filter.yard_id}
            onChange={(e) => changeFilter({ yard_id: e.target.value })}
            className="input"
          >
            <option value="">Semua</option>
            {options?.yards.map((y) => (
              <option key={y.id} value={y.id}>
                {y.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Shipping Line
          <select
            value={filter.shipping_line_id}
            onChange={(e) => changeFilter({ shipping_line_id: e.target.value })}
            className="input"
          >
            <option value="">Semua</option>
            {options?.lines.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn">
          Cari
        </button>
      </form>

      {error && <p className="text-rust">{error}</p>}

      {data && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Aksi</th>
                  <th>No Order</th>
                  <th>Status</th>
                  <th>Container</th>
                  <th>Depot</th>
                  <th>Shipping Line</th>
                  <th>ISO Code</th>
                  <th>Size</th>
                  <th>MT/LD</th>
                  <th>Service</th>
                  <th>Consignee</th>
                  <th>BL No</th>
                  <th>ETA</th>
                  <th>Check In</th>
                  <th>Truk</th>
                  <th>Surveyor</th>
                  <th>Grade</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((v) => {
                  const isOpen = !["in_yard", "released"].includes(v.status);
                  return (
                    <tr key={v.id}>
                      <td className="space-x-2">
                        {v.status === "expected" && (
                          <button
                            type="button"
                            onClick={() =>
                              setModal({ type: "check-in", visit: v })
                            }
                            className="btn-primary"
                          >
                            Check in
                          </button>
                        )}
                        {isOpen && (
                          <button
                            type="button"
                            onClick={() => setModal({ type: "form", visit: v })}
                            className={
                              v.status === "surveyed" ? "btn-primary" : "btn"
                            }
                          >
                            Edit
                          </button>
                        )}
                        {isOpen && v.status !== "expected" && (
                          <button
                            type="button"
                            onClick={() => handleCancel(v)}
                            className="btn"
                          >
                            Batal check in
                          </button>
                        )}
                        {isOpen && user.role === "admin" && (
                          <button
                            type="button"
                            onClick={() => handleDelete(v)}
                            className="btn"
                          >
                            Hapus
                          </button>
                        )}
                      </td>
                      <td>{v.ref_no}</td>
                      <td>
                        <span
                          className={`rounded-md px-2 py-1 ${v.status === "surveyed" ? "bg-amber" : "bg-petrol/10"}`}
                        >
                          {STATUS[v.status]}
                        </span>
                      </td>
                      <td className="font-semibold">{v.container_no}</td>
                      <td>{v.yard_code}</td>
                      <td>{v.line_name}</td>
                      <td>{v.iso_code}</td>
                      <td>{v.size}</td>
                      <td>{v.load_status ?? "-"}</td>
                      <td>{v.service_name ?? "-"}</td>
                      <td>{v.consignee_name ?? "-"}</td>
                      <td>{v.bl_number ?? "-"}</td>
                      <td>{formatDate(v.eta)}</td>
                      <td>{formatDate(v.checked_in_at)}</td>
                      <td>{v.arrival_truck ?? "-"}</td>
                      <td>{v.surveyor ?? "-"}</td>
                      <td>{v.grade ?? "-"}</td>
                    </tr>
                  );
                })}
                {data.rows.length === 0 && (
                  <tr>
                    <td colSpan={17}>Tidak ada storing order yang cocok.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <button
              type="button"
              disabled={filter.page === 1}
              onClick={() => setFilter({ ...filter, page: filter.page - 1 })}
              className="btn"
            >
              Sebelumnya
            </button>
            <span>
              Halaman {filter.page} dari {data.pages}, total {data.total}
            </span>
            <button
              type="button"
              disabled={filter.page >= data.pages}
              onClick={() => setFilter({ ...filter, page: filter.page + 1 })}
              className="btn"
            >
              Berikutnya
            </button>
          </div>
        </>
      )}

      {modal?.type === "form" && (
        <StoringForm
          visit={modal.visit}
          onClose={closeModal}
          onSaved={handleSaved}
        />
      )}
      {modal?.type === "import" && (
        <ImportForm onClose={closeModal} onSaved={handleSaved} />
      )}
      {modal?.type === "check-in" && (
        <CheckInForm
          visit={modal.visit}
          onClose={closeModal}
          onSaved={handleSaved}
        />
      )}
      {modal?.type === "survey" && (
        <SurveyForm
          visit={modal.visit}
          onClose={closeModal}
          onSaved={handleSaved}
        />
      )}
    </>
  );
}
