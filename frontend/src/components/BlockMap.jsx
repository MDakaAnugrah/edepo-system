// Warna container mengikuti shipping line
const COLORS = [
  "bg-petrol-light text-paper",
  "bg-amber text-petrol",
  "bg-rust text-paper",
];

const numbers = (count) => Array.from({ length: count }, (_, i) => i + 1);

// Denah satu blok dilihat dari samping: bay ke kanan, tier ke atas
export default function BlockMap({
  block,
  containers,
  selected,
  onPick,
  pickEmpty = false,
}) {
  const bySlot = Object.fromEntries(
    containers.map((item) => [item.yard_slot, item]),
  );
  const slotName = (bay, tier) =>
    `${block.code}-${String(bay).padStart(2, "0")}-${tier}`;

  return (
    <section>
      <h3 className="mb-2 font-display text-xl font-bold">Blok {block.code}</h3>
      <div className="overflow-x-auto pb-2">
        <div
          className="grid min-w-160 gap-1 border-b-4 border-petrol pb-1"
          style={{ gridTemplateColumns: `repeat(${block.bays}, 1fr)` }}
        >
          {numbers(block.tiers)
            .reverse()
            .flatMap((tier) =>
              numbers(block.bays).map((bay) => {
                const slot = slotName(bay, tier);
                const item = bySlot[slot];
                const supported = tier === 1 || bySlot[slotName(bay, tier - 1)];
                const enabled = pickEmpty ? !item && supported : Boolean(item);
                const ring =
                  selected === slot
                    ? "outline-3 -outline-offset-3 outline-petrol"
                    : "";
                const look = item
                  ? `corrugated drop-in ${COLORS[item.shipping_line_id % COLORS.length]}`
                  : `border border-dashed border-line text-petrol/60 ${enabled ? "bg-white hover:border-petrol" : ""}`;

                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={!enabled}
                    onClick={() => onPick(item ?? slot)}
                    aria-pressed={selected === slot}
                    className={`h-16 px-1 text-xs leading-tight font-semibold enabled:cursor-pointer ${look} ${ring}`}
                  >
                    {item ? item.container_no : slot}
                    {item?.is_damaged === 1 && (
                      <span className="block">Rusak</span>
                    )}
                  </button>
                );
              }),
            )}
        </div>
      </div>
    </section>
  );
}
