import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import { confirmAction, showError, showSuccess } from "../lib/alert.js";
import api from "../lib/api.js";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "../lib/demo.js";
import { canOpen } from "../lib/menu.js";

const FLOWS = [
  {
    title: "Container masuk",
    steps: [
      { who: "Operator", text: "Buat Storing Order berisi nomor container, shipping line, dan perkiraan tanggal datang.", menu: "storing-order", to: "/storing-order", link: "Storing Order" },
      { who: "Operator", text: "Truk datang, tekan Check in dan isi nomor truk.", menu: "storing-order", to: "/storing-order", link: "Storing Order" },
      { who: "Surveyor", text: "Periksa container, isi grade, dan catat kerusakan kalau ada.", menu: "survey", to: "/survey", link: "Survey Gate In" },
      { who: "Admin", text: "Buka Edit, pilih Yes di Completed In, lalu pilih slot di denah. Container menjadi stock.", menu: "storing-order", to: "/storing-order", link: "Storing Order" },
      { who: "Operator", text: "Terima pembayaran dari tagihan yang dibuat otomatis, lalu cetak notanya.", menu: "payment-in", to: "/payment-in", link: "Payment IN" },
    ],
  },
  {
    title: "Kalau container rusak",
    steps: [
      { who: "Admin", text: "Isi jam kerja dan material di Estimate Of Repair, lalu setujui.", menu: "eor", to: "/eor", link: "Estimate Of Repair" },
      { who: "Admin", text: "Tekan Perbaikan selesai. Setelah itu container boleh keluar.", menu: "eor", to: "/eor", link: "Estimate Of Repair" },
    ],
  },
  {
    title: "Container keluar",
    steps: [
      { who: "Operator", text: "Catat Delivery Order dari shipping line: tipe, jumlah, dan tanggal expired.", menu: "delivery-order", to: "/delivery-order", link: "Delivery Order" },
      { who: "Operator", text: "Buat Release Order dari sisa kuota DO, lalu Check in saat sopir datang.", menu: "release-order", to: "/release-order", link: "Release Order" },
      { who: "Surveyor", text: "Pilih container yang cocok dan isi nomor seal.", menu: "survey-out", to: "/survey-out", link: "Survey Gate Out" },
      { who: "Admin", text: "Tekan Completed Out. Kalau ada container lain di atasnya, pindahkan dulu lewat Container Location.", menu: "release-order", to: "/release-order", link: "Release Order" },
      { who: "Operator", text: "Terima pembayaran keluar. Biaya penumpukan dihitung setelah masa bebas biaya.", menu: "payment-out", to: "/payment-out", link: "Payment OUT" },
    ],
  },
];

export default function Guide() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const handleSwitch = async (username) => {
    try {
      await login(username, DEMO_PASSWORD);
      navigate("/");
    } catch (err) {
      showError(err.message);
    }
  };

  const handleReset = async () => {
    const result = await confirmAction({
      title: "Reset data demo?",
      text: "Semua yang diinput pengunjung dihapus dan data contoh dibuat ulang.",
      confirmText: "Ya, reset",
      run: () => api("/demo/reset", { method: "POST" }),
    });
    if (result) showSuccess(result.message);
  };

  return (
    <>
      <h1 className="font-display text-4xl font-bold">Panduan demo</h1>
      <p className="mt-1 max-w-3xl text-lg text-petrol/75">
        e-Depo mengatur container kosong di depo: dari truk datang, diperiksa, ditumpuk di yard, sampai keluar lagi.
        Setiap langkah dikerjakan role yang berbeda, jadi ganti akun untuk melanjutkan alurnya. Semua data di sini fiktif.
      </p>

      <section className="mt-8">
        <h2 className="font-display text-2xl font-bold">Ganti akun</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.username}
              type="button"
              disabled={account.username === user.username}
              onClick={() => handleSwitch(account.username)}
              className="cursor-pointer rounded-md border border-line bg-white p-4 text-left hover:border-petrol disabled:cursor-default disabled:border-petrol disabled:bg-petrol/5"
            >
              <span className="block text-lg font-semibold">
                {account.label}{account.username === user.username && " (sedang dipakai)"}
              </span>
              <span className="block text-petrol/75">{account.text}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        {FLOWS.map((flow) => (
          <section key={flow.title} className={flow.steps.length > 2 ? "lg:row-span-2" : ""}>
            <h2 className="font-display text-2xl font-bold">{flow.title}</h2>
            <ol className="mt-3 border-l-4 border-petrol">
              {flow.steps.map((step) => (
                <li key={step.text} className="mb-4 pl-5">
                  <strong className="font-semibold">{step.who}</strong>
                  <span className="block">{step.text}</span>
                  {canOpen(user, step.menu) && <Link to={step.to} className="font-semibold underline">Buka {step.link}</Link>}
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      {user.role === "admin" && (
        <section className="mt-10 border-t border-line pt-6">
          <h2 className="font-display text-2xl font-bold">Data berantakan?</h2>
          <p className="mt-1 mb-4">Kembalikan semua data contoh ke kondisi awal.</p>
          <button type="button" onClick={handleReset} className="btn">Reset data demo</button>
        </section>
      )}
    </>
  );
}
