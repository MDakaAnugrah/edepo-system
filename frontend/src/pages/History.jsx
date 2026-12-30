import ListPage from "../components/ListPage.jsx";
import { formatDate, STATUS } from "../lib/format.js";

const COLUMNS = [
  { label: "Container", value: (v) => <strong className="font-semibold">{v.container_no}</strong> },
  { label: "Status", value: (v) => STATUS[v.status] },
  { label: "Shipping line", value: (v) => v.line_name },
  { label: "BL", value: (v) => v.bl_number },
  { label: "Depot", value: (v) => v.yard_name },
  { label: "Masuk", value: (v) => formatDate(v.arrived_at) },
  { label: "Truk masuk", value: (v) => v.arrival_truck },
  { label: "Keluar", value: (v) => formatDate(v.departed_at) },
  { label: "Truk keluar", value: (v) => v.departure_truck },
];

export default function History() {
  return (
    <ListPage
      title="Riwayat container"
      path="/visits"
      searchLabel="Nomor container atau BL"
      statuses={STATUS}
      columns={COLUMNS}
    />
  );
}
