import Badge from "../components/Badge.jsx";
import EorForm from "../components/EorForm.jsx";
import ListPage from "../components/ListPage.jsx";
import { formatDate, formatMoney } from "../lib/format.js";

const EOR_STATUS = { draft: "Draft", approved: "Disetujui", completed: "Selesai" };

const COLUMNS = [
  { label: "No EOR", value: (e) => e.ref_no },
  { label: "Status", value: (e) => <Badge tone={e.status === "completed" ? "" : "wait"}>{EOR_STATUS[e.status]}</Badge> },
  { label: "Container", value: (e) => <strong className="font-semibold">{e.container_no}</strong> },
  { label: "Slot", value: (e) => e.yard_slot },
  { label: "Depot", value: (e) => e.yard_code },
  { label: "Shipping Line", value: (e) => e.line_name },
  { label: "Jasa", value: (e) => formatMoney(e.labour_total) },
  { label: "Material", value: (e) => formatMoney(e.material_total) },
  { label: "Total", value: (e) => formatMoney(Number(e.labour_total) + Number(e.material_total)) },
  { label: "Disetujui", value: (e) => formatDate(e.approved_at) },
  { label: "Selesai", value: (e) => formatDate(e.completed_at) },
];

export default function Eors() {
  return (
    <ListPage
      title="Estimate Of Repair"
      intro="Dibuat otomatis saat container rusak menjadi stock. Setelah perbaikan selesai, container boleh keluar."
      path="/eors"
      searchLabel="Nomor EOR atau container"
      statuses={EOR_STATUS}
      columns={COLUMNS}
      actions={(row, tools) => (
        <button type="button" onClick={() => tools.open("detail", row)} className={row.status === "completed" ? "btn" : "btn-primary"}>
          {row.status === "completed" ? "Lihat" : "Kerjakan"}
        </button>
      )}
      renderModal={(modal, props) => <EorForm row={modal.row} {...props} />}
    />
  );
}
