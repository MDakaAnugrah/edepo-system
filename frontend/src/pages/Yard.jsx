import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import BlockMap from "../components/BlockMap.jsx";
import { confirmAction, showError, showSuccess } from "../lib/alert.js";
import api from "../lib/api.js";
import { formatDate } from "../lib/format.js";
import useApi from "../lib/useApi.js";

function YardMap({ yards, yardId, onSelect }) {
  const { data: yard, error, reload } = useApi(`/yards/${yardId}`);
  const [picked, setPicked] = useState(null);
  const [moving, setMoving] = useState(false);
  const [truck, setTruck] = useState("");

  const pick = (item) => {
    setPicked(item);
    setMoving(false);
    setTruck("");
  };

  const call = (action, body) =>
    api(`/visits/${picked.id}/${action}`, { method: "POST", body });

  const handleSaved = (result) => {
    pick(null);
    showSuccess(result.message);
    reload();
  };

  const handleMove = async (slot) => {
    try {
      handleSaved(await call("move", { yard_slot: slot }));
    } catch (err) {
      showError(err.message);
    }
  };

  const handleRepair = async () => {
    const result = await confirmAction({
      title: `${picked.container_no} selesai diperbaiki?`,
      text: "Kondisinya berubah menjadi baik.",
      confirmText: "Ya, selesai",
      run: () => call("repair"),
    });
    if (result) handleSaved(result);
  };

  const handleGateOut = async (e) => {
    e.preventDefault();
    const result = await confirmAction({
      title: `Keluarkan ${picked.container_no}?`,
      text: `Dijemput truk ${truck}. Slot ${picked.yard_slot} akan kosong.`,
      confirmText: "Ya, keluarkan",
      run: () => call("gate-out", { truck }),
    });
    if (result) handleSaved(result);
  };

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <h1 className="mr-auto font-display text-4xl font-bold">Denah yard</h1>
        {yards.map((y) => (
          <button
            key={y.id}
            type="button"
            onClick={() => {
              pick(null);
              onSelect(y.id);
            }}
            aria-pressed={String(y.id) === yardId}
            className="btn aria-pressed:bg-petrol aria-pressed:text-paper"
          >
            {y.name}
          </button>
        ))}
      </div>

      {error && <p className="text-rust">{error}</p>}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid grid-cols-1 gap-8">
          {yard?.blocks.map((block) => (
            <BlockMap
              key={block.id}
              block={block}
              containers={yard.containers}
              selected={picked?.yard_slot}
              pickEmpty={moving}
              onPick={moving ? handleMove : pick}
            />
          ))}
        </div>

        <aside className="rounded-md border border-line bg-white p-5">
          {!picked && (
            <p>
              Klik container di denah untuk melihat detailnya, memindahkan, atau
              mencatat gate out.
            </p>
          )}
          {picked && (
            <>
              <h2 className="font-display text-2xl font-bold">
                {picked.container_no}
              </h2>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                <dt className="text-petrol/70">Slot</dt>
                <dd>{picked.yard_slot}</dd>
                <dt className="text-petrol/70">Tipe</dt>
                <dd>{picked.type_label}</dd>
                <dt className="text-petrol/70">Line</dt>
                <dd>{picked.line_name}</dd>
                <dt className="text-petrol/70">BL</dt>
                <dd>{picked.bl_number}</dd>
                <dt className="text-petrol/70">Masuk</dt>
                <dd>{formatDate(picked.arrived_at)}</dd>
                <dt className="text-petrol/70">Kondisi</dt>
                <dd>{picked.is_damaged ? "Rusak" : "Baik"}</dd>
                {picked.notes && (
                  <>
                    <dt className="text-petrol/70">Catatan</dt>
                    <dd>{picked.notes}</dd>
                  </>
                )}
              </dl>

              <div className="mt-5 grid gap-3">
                <button
                  type="button"
                  onClick={() => setMoving(!moving)}
                  className="btn"
                >
                  {moving ? "Batal pindah" : "Pindahkan"}
                </button>
                {moving && <p>Klik slot kosong di denah sebagai tujuan.</p>}
                {picked.is_damaged === 1 && (
                  <button type="button" onClick={handleRepair} className="btn">
                    Tandai selesai diperbaiki
                  </button>
                )}
                {picked.is_damaged === 0 && !moving && (
                  <form
                    onSubmit={handleGateOut}
                    className="border-t border-line pt-4"
                  >
                    <label className="font-medium">
                      Nomor truk penjemput
                      <input
                        value={truck}
                        onChange={(e) => setTruck(e.target.value)}
                        maxLength={20}
                        required
                        className="input"
                      />
                    </label>
                    <button type="submit" className="btn-primary mt-3 w-full">
                      Catat gate out
                    </button>
                  </form>
                )}
              </div>
            </>
          )}
        </aside>
      </div>
    </>
  );
}

export default function Yard() {
  const [params, setParams] = useSearchParams();
  const { data, error } = useApi("/yards/options");

  if (error) return <p className="text-rust">{error}</p>;
  if (!data) return <p>Memuat denah...</p>;
  if (data.yards.length === 0)
    return <p>Anda belum punya akses ke depot mana pun. Hubungi admin.</p>;

  const yardId = params.get("id") ?? String(data.yards[0].id);
  return (
    <YardMap
      yards={data.yards}
      yardId={yardId}
      onSelect={(id) => setParams({ id })}
    />
  );
}
