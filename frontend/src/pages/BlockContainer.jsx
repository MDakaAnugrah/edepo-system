import Badge from "../components/Badge.jsx";
import FieldsForm from "../components/FieldsForm.jsx";
import ListPage from "../components/ListPage.jsx";
import Modal from "../components/Modal.jsx";
import { formatDate } from "../lib/format.js";

const COLUMNS = [
  { label: "Container", value: (v) => <strong className="font-semibold">{v.container_no}</strong> },
  { label: "Status", value: (v) => (v.block_reason ? <Badge tone="bad">Diblokir</Badge> : <Badge>Bebas</Badge>) },
  { label: "Alasan", value: (v) => v.block_reason },
  { label: "Diblokir oleh", value: (v) => v.blocked_by },
  { label: "Tanggal blokir", value: (v) => formatDate(v.blocked_at) },
  { label: "ISO Code", value: (v) => v.iso_code },
  { label: "Depot", value: (v) => v.yard_code },
  { label: "Slot", value: (v) => v.yard_slot },
  { label: "Shipping Line", value: (v) => v.line_name },
];

export default function BlockContainer() {
  return (
    <ListPage
      title="Block / Unblock Container"
      intro="Container yang diblokir tetap di yard, tetapi tidak bisa dipilih surveyor dan tidak bisa Completed Out."
      path="/stock/block"
      searchLabel="Nomor container"
      statuses={{ blocked: "Diblokir", free: "Bebas" }}
      columns={COLUMNS}
      actions={(row, tools) =>
        row.block_reason ? (
          <button
            type="button"
            onClick={() =>
              tools.ask({
                title: `Buka blokir ${row.container_no}?`,
                text: "Container bisa keluar lagi.",
                confirmText: "Ya, buka",
                url: `/stock/block/${row.id}`,
                method: "DELETE",
              })
            }
            className="btn"
          >
            Unblock
          </button>
        ) : (
          <button type="button" onClick={() => tools.open("block", row)} className="btn-primary">Block</button>
        )
      }
      renderModal={({ row }, { onClose, onSaved }) => (
        <Modal title={`Block ${row.container_no}`} onClose={onClose}>
          <FieldsForm
            fields={[{ name: "reason", label: "Alasan", required: true, maxLength: 255, wide: true }]}
            path={`/stock/block/${row.id}`}
            submitText="Block"
            onSaved={onSaved}
          />
        </Modal>
      )}
    />
  );
}
