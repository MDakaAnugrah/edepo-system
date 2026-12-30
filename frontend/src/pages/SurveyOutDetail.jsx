import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { confirmAction, showError, showSuccess } from "../lib/alert.js";
import api from "../lib/api.js";
import { formatDate, RELEASE_STATUS } from "../lib/format.js";
import useApi from "../lib/useApi.js";

function PickContainer({ release, containers }) {
  const navigate = useNavigate();
  const [picked, setPicked] = useState(null);
  const [form, setForm] = useState({ seal_no: "", notes: "" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await confirmAction({
      title: `Selesaikan survey ${picked.container_no}?`,
      text: `Seal ${form.seal_no.toUpperCase()}, dibawa truk ${release.truck_no}.`,
      confirmText: "Ya, selesai",
      run: () => api(`/survey-out/${release.id}/finish`, { method: "POST", body: { ...form, visit_id: picked.id } }),
    });
    if (!result) return;
    showSuccess(result.message);
    navigate("/survey-out");
  };

  if (containers.length === 0) {
    return (
      <p className="mt-6">
        Tidak ada container {release.iso_code} milik {release.line_name} yang siap keluar. Container rusak harus selesai
        diperbaiki, dan yang diblokir harus dibuka dulu.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 grid gap-5 font-medium">
      <fieldset className="grid gap-2">
        <legend className="mb-2 font-display text-2xl font-bold">Pilih container</legend>
        {containers.map((item) => (
          <label
            key={item.id}
            className="flex cursor-pointer items-center gap-4 rounded-md border border-line bg-white p-4 has-checked:border-petrol has-checked:ring-2 has-checked:ring-petrol/30"
          >
            <input type="radio" name="container" checked={picked?.id === item.id} onChange={() => setPicked(item)} required />
            <span>
              <span className="block text-lg font-semibold">{item.container_no}</span>
              <span className="block font-normal text-petrol/75">
                Slot {item.yard_slot}, grade {item.grade}, {item.days} hari di yard
              </span>
              {item.is_buried === 1 && <span className="block font-normal text-rust">Ada container di atasnya, harus dipindahkan dulu</span>}
            </span>
          </label>
        ))}
      </fieldset>
      <label>
        Nomor seal
        <input value={form.seal_no} onChange={(e) => setForm({ ...form, seal_no: e.target.value })} maxLength={30} required className="input uppercase" />
      </label>
      <label>
        Catatan
        <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} maxLength={255} className="input" />
      </label>
      <button type="submit" className="btn-primary py-3.5 text-lg">Selesaikan survey</button>
    </form>
  );
}

export default function SurveyOutDetail() {
  const { id } = useParams();
  const { data, error, reload } = useApi(`/survey-out/${id}`);

  const handleStart = async () => {
    try {
      await api(`/survey-out/${id}/start`, { method: "POST" });
      reload();
    } catch (err) {
      showError(err.message);
    }
  };

  const release = data?.release;

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/survey-out" className="font-semibold underline">Kembali ke daftar</Link>
      <h1 className="mt-3 font-display text-4xl font-bold">Gate Out Detail</h1>
      {error && <p className="mt-4 text-rust">{error}</p>}
      {release && (
        <>
          <p className="text-petrol/70">{release.ref_no}, {RELEASE_STATUS[release.status]}</p>
          <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 rounded-md border border-line bg-white p-5">
            <dt className="text-petrol/70">Truk</dt><dd>{release.truck_no}</dd>
            <dt className="text-petrol/70">Sopir</dt><dd>{release.driver_name}</dd>
            <dt className="text-petrol/70">No DO</dt><dd>{release.do_no}</dd>
            <dt className="text-petrol/70">Tipe</dt><dd>{release.iso_code}, {release.type_label}</dd>
            <dt className="text-petrol/70">Shipping line</dt><dd>{release.line_name}</dd>
            <dt className="text-petrol/70">Consignee</dt><dd>{release.consignee_name}</dd>
            <dt className="text-petrol/70">Depot</dt><dd>{release.yard_name}</dd>
            {release.container_no && (
              <>
                <dt className="text-petrol/70">Container</dt><dd className="font-semibold">{release.container_no}</dd>
                <dt className="text-petrol/70">Seal</dt><dd>{release.seal_no}</dd>
                <dt className="text-petrol/70">Surveyor</dt><dd>{release.surveyor}, {formatDate(release.surveyed_at)}</dd>
                {release.notes && <><dt className="text-petrol/70">Catatan</dt><dd>{release.notes}</dd></>}
              </>
            )}
          </dl>
          {release.status === "checked_in" && (
            <button type="button" onClick={handleStart} className="btn-primary mt-6 w-full py-3.5 text-lg">Mulai survey</button>
          )}
          {release.status === "on_survey" && <PickContainer release={release} containers={data.containers} />}
        </>
      )}
    </div>
  );
}
