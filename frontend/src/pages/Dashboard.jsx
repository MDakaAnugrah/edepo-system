import { Link } from "react-router-dom";
import { formatDate } from "../lib/format.js";
import useApi from "../lib/useApi.js";

export default function Dashboard() {
  const { data, error } = useApi("/dashboard");

  if (error) return <p className="text-rust">{error}</p>;
  if (!data) return <p>Memuat dashboard...</p>;

  const { totals, yards, days, upcoming } = data;
  const highest = Math.max(1, ...days.flatMap((d) => [d.arrived, d.departed]));

  return (
    <>
      <h1 className="font-display text-4xl font-bold">
        {totals.in_yard} container ada di yard
      </h1>
      <p className="mt-1 text-lg text-petrol/75">
        {totals.expected} dijadwalkan datang, {totals.late} di antaranya
        terlambat. {totals.damaged} container rusak menunggu perbaikan.
      </p>

      <div className="mt-10 grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <section>
          <h2 className="font-display text-2xl font-bold">Isi yard</h2>
          {yards.map((yard) => (
            <Link
              key={yard.id}
              to={`/yard?id=${yard.id}`}
              className="mt-4 block hover:underline"
            >
              <span className="flex justify-between font-medium">
                <span>{yard.name}</span>
                <span>
                  {yard.used} dari {yard.capacity} slot
                </span>
              </span>
              <span className="mt-1.5 block h-5 bg-line">
                <span
                  className="corrugated grow-x block h-full bg-petrol-light"
                  style={{ width: `${(yard.used / yard.capacity) * 100}%` }}
                />
              </span>
            </Link>
          ))}
        </section>

        <section>
          <h2 className="font-display text-2xl font-bold">
            Kedatangan terdekat
          </h2>
          <ul className="mt-2">
            {upcoming.map((item) => (
              <li
                key={item.id}
                className="flex justify-between gap-4 border-b border-line py-2.5"
              >
                <span>
                  <strong className="font-semibold">{item.container_no}</strong>{" "}
                  ke {item.yard_name}
                </span>
                <span className={item.is_late ? "font-semibold text-rust" : ""}>
                  {formatDate(item.eta)}
                  {item.is_late ? ", terlambat" : ""}
                </span>
              </li>
            ))}
          </ul>
          {upcoming.length === 0 && (
            <p className="mt-2">Belum ada jadwal kedatangan.</p>
          )}
          <Link
            to="/storing-order"
            className="mt-4 inline-block font-semibold underline"
          >
            Lihat semua jadwal
          </Link>
        </section>

        <section className="lg:col-span-2">
          <h2 className="font-display text-2xl font-bold">
            Keluar masuk 7 hari terakhir
          </h2>
          <p className="mt-2 flex gap-5">
            <span>
              <i className="mr-2 inline-block size-3 bg-petrol-light" />
              Masuk
            </span>
            <span>
              <i className="mr-2 inline-block size-3 bg-amber" />
              Keluar
            </span>
          </p>
          <div className="mt-4 grid grid-cols-7 gap-2 sm:gap-6">
            {days.map((d) => (
              <div key={d.day} className="text-center">
                <div className="flex h-40 items-end justify-center gap-1 border-b-4 border-petrol">
                  {[
                    ["arrived", "bg-petrol-light"],
                    ["departed", "bg-amber"],
                  ].map(([key, color]) => (
                    <div
                      key={key}
                      className="flex h-full w-1/2 max-w-12 flex-col justify-end"
                    >
                      <span className="text-sm">{d[key]}</span>
                      <div
                        className={`grow-y ${color}`}
                        style={{ height: `${(d[key] / highest) * 80}%` }}
                      />
                    </div>
                  ))}
                </div>
                <span className="text-sm">
                  {formatDate(d.day).split(" ").slice(0, 2).join(" ")}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
