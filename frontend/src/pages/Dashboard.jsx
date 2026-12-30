import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import { monthName } from "../lib/format.js";
import { canOpen } from "../lib/menu.js";
import useApi from "../lib/useApi.js";

const TASKS = [
  { key: "waiting_in", text: "container belum check in", menu: "storing-order" },
  { key: "survey_in", text: "container menunggu survey masuk", menu: "survey" },
  { key: "complete_in", text: "container menunggu Completed In", menu: "storing-order" },
  { key: "repair", text: "container rusak belum selesai diperbaiki", menu: "eor" },
  { key: "waiting_out", text: "release order menunggu truk", menu: "release-order" },
  { key: "survey_out", text: "truk menunggu survey keluar", menu: "survey-out" },
  { key: "complete_out", text: "container menunggu Completed Out", menu: "release-order" },
  { key: "unpaid_in", text: "tagihan masuk belum lunas", menu: "payment-in" },
  { key: "unpaid_out", text: "tagihan keluar belum lunas", menu: "payment-out" },
];

const SERIES = [
  { key: "arrived", label: "Masuk", color: "bg-petrol-light" },
  { key: "departed", label: "Keluar", color: "bg-amber" },
];

function TaskRow({ count, task }) {
  const { user } = useAuth();
  const content = (
    <>
      <span className="w-10 text-right font-display text-3xl leading-none font-bold">{count}</span>
      <span>{task.text}</span>
    </>
  );
  const className = "flex items-center gap-4 border-b border-line py-2.5";
  if (!canOpen(user, task.menu)) return <div className={className}>{content}</div>;
  return <Link to={`/${task.menu}`} className={`${className} hover:underline`}>{content}</Link>;
}

export default function Dashboard() {
  const { data, error } = useApi("/dashboard");

  if (error) return <p className="text-rust">{error}</p>;
  if (!data) return <p>Memuat dashboard...</p>;

  const { stock, today, tasks, yards, months, durations } = data;
  const waiting = TASKS.filter((task) => tasks[task.key] > 0);
  const highest = Math.max(1, ...months.flatMap((m) => [m.arrived, m.departed]));
  const longest = Math.max(1, ...durations.map((d) => d.total));

  return (
    <>
      <h1 className="font-display text-4xl font-bold">{stock.total} container ada di yard</h1>
      <p className="mt-1 text-lg text-petrol/75">
        Hari ini {today.arrived} masuk dan {today.departed} keluar. {stock.damaged} rusak, {stock.blocked} diblokir.
      </p>

      <div className="mt-10 grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <section>
          <h2 className="font-display text-2xl font-bold">Perlu dikerjakan</h2>
          <div className="mt-2">
            {waiting.map((task) => <TaskRow key={task.key} task={task} count={tasks[task.key]} />)}
          </div>
          {waiting.length === 0 && <p className="mt-2">Semua pekerjaan sudah selesai.</p>}
        </section>

        <div className="grid content-start gap-10">
          <section>
            <h2 className="font-display text-2xl font-bold">Isi yard</h2>
            {yards.map((yard) => (
              <Link key={yard.id} to={`/yard?id=${yard.id}`} className="mt-4 block hover:underline">
                <span className="flex justify-between font-medium">
                  <span>{yard.name}</span>
                  <span>{yard.used} dari {yard.capacity} slot</span>
                </span>
                <span className="mt-1.5 block h-5 bg-line">
                  <span
                    className="corrugated grow-x block h-full bg-petrol-light"
                    style={{ width: `${yard.capacity ? (yard.used / yard.capacity) * 100 : 0}%` }}
                  />
                </span>
              </Link>
            ))}
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold">Lama container di yard</h2>
            <dl className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2">
              {durations.map((d) => (
                <div key={d.label} className="contents">
                  <dt>{d.label}</dt>
                  <dd className="flex items-center gap-2">
                    <span className="grow-x h-5 bg-petrol-light" style={{ width: `${(d.total / longest) * 80}%` }} />
                    {d.total}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <section className="min-w-0 lg:col-span-2">
          <h2 className="font-display text-2xl font-bold">Keluar masuk 12 bulan terakhir</h2>
          <p className="mt-2 flex gap-5">
            {SERIES.map((s) => (
              <span key={s.key}><i className={`mr-2 inline-block size-3 ${s.color}`} />{s.label}</span>
            ))}
          </p>
          <div className="mt-4 overflow-x-auto">
            <div className="grid min-w-160 gap-3" style={{ gridTemplateColumns: `repeat(${months.length}, 1fr)` }}>
              {months.map((m) => (
                <div key={m.month} className="text-center text-sm">
                  <div className="flex h-44 items-end justify-center gap-0.5 border-b-4 border-petrol">
                    {SERIES.map((s) => (
                      <div key={s.key} className="flex h-full w-1/2 max-w-8 flex-col justify-end">
                        {m[s.key]}
                        <div className={`grow-y ${s.color}`} style={{ height: `${(m[s.key] / highest) * 82}%` }} />
                      </div>
                    ))}
                  </div>
                  {monthName(m.month)}
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
