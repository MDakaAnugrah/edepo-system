import Badge from "../components/Badge.jsx";
import DeliveryOrderForm from "../components/DeliveryOrderForm.jsx";
import ListPage from "../components/ListPage.jsx";
import { useAuth } from "../context/useAuth.js";
import { formatDate } from "../lib/format.js";

const COLUMNS = [
  { label: "No DO", value: (d) => <strong className="font-semibold">{d.do_no}</strong> },
  {
    label: "Status",
    value: (d) => {
      if (d.is_expired) return <Badge tone="bad">Expired</Badge>;
      return Number(d.quantity) === d.used ? <Badge>Kuota habis</Badge> : <Badge tone="wait">Berlaku</Badge>;
    },
  },
  { label: "Container", value: (d) => d.items.map((item) => `${item.quantity} x ${item.iso_code}`).join(", ") },
  { label: "Terpakai", value: (d) => `${d.used} dari ${d.quantity}` },
  { label: "Depot", value: (d) => d.yard_code },
  { label: "Shipping Line", value: (d) => d.line_name },
  { label: "Consignee", value: (d) => d.consignee_name },
  { label: "Tanggal DO", value: (d) => formatDate(d.do_date) },
  { label: "Expired", value: (d) => formatDate(d.expired_date) },
  { label: "Vessel", value: (d) => d.vessel },
  { label: "Tujuan", value: (d) => d.destination },
];

export default function DeliveryOrders() {
  const { user } = useAuth();

  return (
    <ListPage
      title="Delivery Order"
      intro="Izin dari shipping line untuk mengambil container: berapa box, tipe apa, dan sampai kapan."
      path="/delivery-orders"
      searchLabel="Nomor DO atau consignee"
      columns={COLUMNS}
      toolbar={(tools) => <button type="button" onClick={() => tools.open("form")} className="btn-primary">Tambah</button>}
      actions={(row, tools) => (
        <>
          <button type="button" onClick={() => tools.open("form", row)} className="btn">Edit</button>
          {user.role === "admin" && row.used === 0 && (
            <button
              type="button"
              onClick={() =>
                tools.ask({
                  title: `Hapus ${row.do_no}?`,
                  text: "Data yang dihapus tidak bisa dikembalikan.",
                  confirmText: "Ya, hapus",
                  url: `/delivery-orders/${row.id}`,
                  method: "DELETE",
                })
              }
              className="btn"
            >
              Hapus
            </button>
          )}
        </>
      )}
      renderModal={(modal, props) => <DeliveryOrderForm row={modal.row} {...props} />}
    />
  );
}
