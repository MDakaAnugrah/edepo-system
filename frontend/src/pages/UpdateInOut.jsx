import Badge from "../components/Badge.jsx";
import FieldsForm from "../components/FieldsForm.jsx";
import ListPage from "../components/ListPage.jsx";
import Modal from "../components/Modal.jsx";
import { formatDate, STATUS } from "../lib/format.js";

const COLUMNS = [
  { label: "Container", value: (v) => <strong className="font-semibold">{v.container_no}</strong> },
  { label: "No Order", value: (v) => v.ref_no },
  { label: "Status", value: (v) => <Badge>{STATUS[v.status]}</Badge> },
  { label: "Depot", value: (v) => v.yard_code },
  { label: "Masuk", value: (v) => formatDate(v.arrived_at) },
  { label: "Truk masuk", value: (v) => v.arrival_truck },
  { label: "Sopir", value: (v) => v.driver_name },
  { label: "Grade", value: (v) => v.grade },
  { label: "Keluar", value: (v) => formatDate(v.departed_at) },
  { label: "Truk keluar", value: (v) => v.departure_truck },
  { label: "Remark", value: (v) => v.remark },
];

const IN_FIELDS = [
  { name: "arrived_at", label: "Tanggal masuk", type: "datetime-local", required: true },
  { name: "arrival_truck", label: "Truk masuk", maxLength: 20 },
  { name: "driver_name", label: "Sopir", maxLength: 100 },
  { name: "grade", label: "Grade", options: { A: "A", B: "B", C: "C" }, required: true },
];
const OUT_FIELDS = [
  { name: "departed_at", label: "Tanggal keluar", type: "datetime-local", required: true },
  { name: "departure_truck", label: "Truk keluar", maxLength: 20 },
];
const REMARK_FIELD = { name: "remark", label: "Remark", maxLength: 255, wide: true };

// "2026-12-30 14:30:00" menjadi "2026-12-30T14:30" untuk input datetime-local
const toInput = (value) => value?.slice(0, 16).replace(" ", "T");

export default function UpdateInOut() {
  return (
    <ListPage
      title="Update In / Out"
      intro="Koreksi data container yang sudah Completed In atau Completed Out."
      path="/stock/inout"
      searchLabel="Nomor container atau order"
      statuses={{ in_yard: STATUS.in_yard, released: STATUS.released }}
      columns={COLUMNS}
      actions={(row, tools) => <button type="button" onClick={() => tools.open("edit", row)} className="btn">Edit</button>}
      renderModal={({ row }, { onClose, onSaved }) => (
        <Modal title={`Koreksi ${row.container_no}`} onClose={onClose}>
          <FieldsForm
            fields={[...IN_FIELDS, ...(row.status === "released" ? OUT_FIELDS : []), REMARK_FIELD]}
            initial={{ ...row, arrived_at: toInput(row.arrived_at), departed_at: toInput(row.departed_at) }}
            path={`/stock/inout/${row.id}`}
            method="PUT"
            onSaved={onSaved}
          />
        </Modal>
      )}
    />
  );
}
