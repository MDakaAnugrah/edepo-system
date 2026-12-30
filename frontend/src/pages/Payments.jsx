import { Link } from "react-router-dom";
import Badge from "../components/Badge.jsx";
import FieldsForm from "../components/FieldsForm.jsx";
import ListPage from "../components/ListPage.jsx";
import Modal from "../components/Modal.jsx";
import { formatDate, formatMoney, METHODS } from "../lib/format.js";

const COLUMNS = [
  { label: "No Tagihan", value: (p) => p.ref_no },
  { label: "Status", value: (p) => (p.status === "paid" ? <Badge>Lunas</Badge> : <Badge tone="wait">Belum lunas</Badge>) },
  { label: "Container", value: (p) => <strong className="font-semibold">{p.container_no}</strong> },
  { label: "Total", value: (p) => formatMoney(p.total) },
  { label: "Metode", value: (p) => METHODS[p.method] },
  { label: "Dibayar", value: (p) => formatDate(p.paid_at) },
  { label: "Diterima oleh", value: (p) => p.received_by },
  { label: "Consignee", value: (p) => p.consignee_name },
  { label: "Shipping Line", value: (p) => p.line_name },
  { label: "Depot", value: (p) => p.yard_code },
  { label: "Dibuat", value: (p) => formatDate(p.created_at) },
];

export default function Payments({ direction }) {
  return (
    <ListPage
      key={direction}
      title={`Administration and Payment ${direction}`}
      intro={`Tagihan dibuat otomatis saat container Completed ${direction === "IN" ? "In" : "Out"}.`}
      path="/payments"
      params={{ direction }}
      searchLabel="Nomor tagihan, container, atau consignee"
      statuses={{ unpaid: "Belum lunas", paid: "Lunas" }}
      columns={COLUMNS}
      emptyText="Belum ada tagihan."
      actions={(row, tools) => (
        <>
          {row.status === "unpaid" && (
            <button type="button" onClick={() => tools.open("pay", row)} className="btn-primary">Bayar</button>
          )}
          <Link to={`/nota/${row.id}`} className="btn inline-block">Nota</Link>
        </>
      )}
      renderModal={({ row }, { onClose, onSaved }) => (
        <Modal title={`Bayar ${row.ref_no}`} onClose={onClose}>
          <p className="mb-4 text-lg">{row.container_no}, total <strong>{formatMoney(row.total)}</strong></p>
          <FieldsForm
            fields={[{ name: "method", label: "Metode pembayaran", options: METHODS, required: true, wide: true }]}
            path={`/payments/${row.id}/pay`}
            submitText="Tandai lunas"
            onSaved={onSaved}
          />
        </Modal>
      )}
    />
  );
}
