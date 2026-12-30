// tone: "wait" = perlu dikerjakan, "bad" = bermasalah, kosong = biasa
const TONES = { wait: "bg-amber", bad: "bg-rust text-paper" };

export default function Badge({ tone, children }) {
  return <span className={`rounded-md px-2 py-1 ${TONES[tone] ?? "bg-petrol/10"}`}>{children}</span>;
}
