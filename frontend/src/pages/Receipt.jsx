import { useNavigate, useParams } from "react-router-dom";
import { formatDate, formatMoney, METHODS } from "../lib/format.js";
import useApi from "../lib/useApi.js";

// Nota yang bisa dicetak. Tombol dan menu disembunyikan saat print.
export default function Receipt() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error } = useApi(`/payments/${id}`);

  if (error) return <p className="text-rust">{error}</p>;
  if (!data) return <p>Memuat nota...</p>;
  const { payment, items } = data;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex justify-between gap-3 print:hidden">
        <button type="button" onClick={() => navigate(-1)} className="btn">Kembali</button>
        <button type="button" onClick={() => window.print()} className="btn-primary">Cetak</button>
      </div>

      <article className="border border-line bg-white p-8 print:border-0 print:p-0">
        <div className="flex flex-wrap justify-between gap-4 border-b-4 border-petrol pb-4">
          <div>
            <p className="font-display text-2xl font-bold">e-Depo System V2.0</p>
            <p>{payment.yard_name}</p>
            <p>{payment.yard_address}</p>
          </div>
          <div className="sm:text-right">
            <h1 className="font-display text-2xl font-bold">{payment.status === "paid" ? "Bukti pembayaran" : "Tagihan"}</h1>
            <p>{payment.ref_no}</p>
            <p>{formatDate(payment.created_at)}</p>
          </div>
        </div>

        <dl className="my-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
          <dt className="text-petrol/70">Container</dt><dd>{payment.container_no} ({payment.iso_code})</dd>
          <dt className="text-petrol/70">Kegiatan</dt><dd>{payment.direction === "IN" ? "Container masuk" : "Container keluar"}</dd>
          <dt className="text-petrol/70">Shipping line</dt><dd>{payment.line_name}</dd>
          <dt className="text-petrol/70">Consignee</dt><dd>{payment.consignee_name ?? "-"}</dd>
        </dl>

        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-petrol">
              <th className="py-2">Keterangan</th><th className="text-right">Qty</th><th className="text-right">Harga</th><th className="text-right">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-line">
                <td className="py-2">{item.description}</td>
                <td className="text-right">{item.quantity}</td>
                <td className="text-right">{formatMoney(item.price)}</td>
                <td className="text-right">{formatMoney(item.quantity * item.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="mt-4 ml-auto grid w-64 grid-cols-2 gap-y-1">
          <dt>Subtotal</dt><dd className="text-right">{formatMoney(payment.subtotal)}</dd>
          <dt>PPN 11%</dt><dd className="text-right">{formatMoney(payment.tax)}</dd>
          <dt className="font-bold">Total</dt><dd className="text-right font-bold">{formatMoney(payment.total)}</dd>
        </dl>
        <p className="mt-6 font-semibold">
          {payment.status === "paid"
            ? `Lunas, ${METHODS[payment.method].toLowerCase()}, ${formatDate(payment.paid_at)}, diterima ${payment.received_by}.`
            : "Belum lunas."}
        </p>
        <p className="mt-6 text-sm text-petrol/70">Dokumen contoh dari sistem demo, bukan bukti transaksi sebenarnya.</p>
      </article>
    </div>
  );
}
