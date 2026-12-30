import Badge from "../components/Badge.jsx";
import FieldsForm from "../components/FieldsForm.jsx";
import ListPage from "../components/ListPage.jsx";
import Modal from "../components/Modal.jsx";
import ReleaseForm from "../components/ReleaseForm.jsx";
import { useAuth } from "../context/useAuth.js";
import { formatDate, RELEASE_STATUS } from "../lib/format.js";

const COLUMNS = [
  { label: "No Release", value: (r) => r.ref_no },
  { label: "Status", value: (r) => <Badge tone={r.status === "surveyed" ? "wait" : ""}>{RELEASE_STATUS[r.status]}</Badge> },
  { label: "No DO", value: (r) => r.do_no },
  { label: "ISO Code", value: (r) => r.iso_code },
  { label: "Container", value: (r) => r.container_no && <strong className="font-semibold">{r.container_no}</strong> },
  { label: "Slot", value: (r) => r.yard_slot },
  { label: "Seal", value: (r) => r.seal_no },
  { label: "Truk", value: (r) => r.truck_no },
  { label: "Sopir", value: (r) => r.driver_name },
  { label: "Check In", value: (r) => formatDate(r.checked_in_at) },
  { label: "Surveyor", value: (r) => r.surveyor },
  { label: "Depot", value: (r) => r.yard_code },
  { label: "Shipping Line", value: (r) => r.line_name },
  { label: "Consignee", value: (r) => r.consignee_name },
  { label: "Completed Out", value: (r) => formatDate(r.completed_at) },
];

const CHECK_IN_FIELDS = [
  { name: "truck", label: "Nomor truk", required: true, maxLength: 20 },
  { name: "driver_name", label: "Nama sopir", required: true, maxLength: 100 },
];

export default function ReleaseOrders() {
  const { user } = useAuth();
  const isAdmin = user.role === "admin";

  const renderActions = (row, tools) => {
    if (row.status === "completed") return "-";
    return (
      <>
        {row.status === "waiting" && (
          <button type="button" onClick={() => tools.open("check-in", row)} className="btn-primary">Check in</button>
        )}
        {row.status === "surveyed" && isAdmin && (
          <button
            type="button"
            onClick={() =>
              tools.ask({
                title: `Keluarkan ${row.container_no}?`,
                text: `Dibawa truk ${row.truck_no}, seal ${row.seal_no}. Container keluar dari stock dan tagihan OUT dibuat.`,
                confirmText: "Yes, Completed Out",
                url: `/release-orders/${row.id}/complete`,
              })
            }
            className="btn-primary"
          >
            Completed Out
          </button>
        )}
        {row.status !== "waiting" && (
          <button
            type="button"
            onClick={() =>
              tools.ask({
                title: `Batalkan check in ${row.ref_no}?`,
                text: "Statusnya kembali ke Waiting For Check In dan container yang dipilih dilepas.",
                confirmText: "Ya, batalkan",
                url: `/release-orders/${row.id}/cancel`,
              })
            }
            className="btn"
          >
            Batal check in
          </button>
        )}
        {isAdmin && (
          <button
            type="button"
            onClick={() =>
              tools.ask({
                title: `Hapus ${row.ref_no}?`,
                text: `Kuota ${row.do_no} bertambah lagi satu.`,
                confirmText: "Ya, hapus",
                url: `/release-orders/${row.id}`,
                method: "DELETE",
              })
            }
            className="btn"
          >
            Hapus
          </button>
        )}
      </>
    );
  };

  return (
    <ListPage
      title="Release Order / Container OUT"
      intro="Satu baris adalah satu truk yang mengambil satu container. Containernya dipilih surveyor saat Survey Gate Out."
      path="/release-orders"
      searchLabel="Nomor release, DO, container, atau truk"
      statuses={RELEASE_STATUS}
      allLabel="Belum keluar"
      columns={COLUMNS}
      toolbar={(tools) => <button type="button" onClick={() => tools.open("form")} className="btn-primary">Tambah</button>}
      actions={renderActions}
      renderModal={(modal, props) =>
        modal.type === "form" ? (
          <ReleaseForm {...props} />
        ) : (
          <Modal title={`Check in ${modal.row.ref_no}`} onClose={props.onClose}>
            <FieldsForm
              fields={CHECK_IN_FIELDS}
              path={`/release-orders/${modal.row.id}/check-in`}
              submitText="Check in"
              onSaved={props.onSaved}
            />
          </Modal>
        )
      }
    />
  );
}
