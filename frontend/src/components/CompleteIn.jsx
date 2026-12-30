import useApi from "../lib/useApi.js";
import BlockMap from "./BlockMap.jsx";

// Bagian "Completed In" di form Edit: admin memilih Yes lalu slot
export default function CompleteIn({
  visit,
  yardId,
  complete,
  onComplete,
  slot,
  onSlot,
}) {
  const { data: yard, error } = useApi(`/yards/${yardId}`);
  const { data: survey } = useApi(`/survey/${visit.id}`);

  return (
    <fieldset className="rounded-md border border-line bg-white p-4 sm:col-span-2">
      <legend className="px-2 font-semibold">Completed In</legend>
      <p className="font-normal">
        Survey oleh {visit.surveyor}: grade {visit.grade}, kondisi{" "}
        {visit.is_damaged ? "DM" : "AV"}
        {visit.notes ? ` (${visit.notes})` : ""}.
      </p>
      <ul className="list-disc pl-5 font-normal">
        {survey?.items.map((item) => (
          <li key={item.id}>
            {item.component} {item.location}: {item.damage}, {item.repair}, qty{" "}
            {item.quantity}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex gap-6">
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="complete"
            checked={!complete}
            onChange={() => onComplete(false)}
          />
          No
        </label>
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="complete"
            checked={complete}
            onChange={() => onComplete(true)}
          />
          Yes, jadikan stock
        </label>
      </div>
      {error && <p className="mt-3 text-rust">{error}</p>}
      {complete && yard && (
        <div className="mt-4 grid grid-cols-1 gap-4">
          <p>Slot: {slot || "pilih di denah"}</p>
          {yard.blocks.map((block) => (
            <BlockMap
              key={block.id}
              block={block}
              containers={yard.containers}
              selected={slot}
              onPick={onSlot}
              pickEmpty
            />
          ))}
        </div>
      )}
    </fieldset>
  );
}
