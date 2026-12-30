import { useState } from "react";
import { Link } from "react-router-dom";
import PickOrder from "../components/PickOrder.jsx";
import { formatDate } from "../lib/format.js";
import useApi from "../lib/useApi.js";

function conditionOf(visit) {
  if (visit.status === "on_survey") return "Lanjutkan";
  return visit.is_damaged ? "DM" : "AV";
}

export default function SurveyList() {
  const [text, setText] = useState("");
  const [filter, setFilter] = useState({ search: "", page: 1 });
  const { data, error } = useApi(`/survey?${new URLSearchParams(filter)}`);
  const [picking, setPicking] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    setFilter({ search: text.trim(), page: 1 });
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-4xl font-bold">Survey Gate In</h1>
      <button
        type="button"
        onClick={() => setPicking(true)}
        className="btn-primary mt-4 w-full py-3.5 text-lg"
      >
        Survey container baru
      </button>

      <form onSubmit={handleSearch} className="my-5 flex items-end gap-2">
        <label className="grow font-medium">
          Cari nomor container
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="input"
          />
        </label>
        <button type="submit" className="btn">
          Cari
        </button>
      </form>

      {error && <p className="text-rust">{error}</p>}

      <ul className="grid gap-2">
        {data?.rows.map((v) => (
          <li key={v.id}>
            <Link
              to={`/survey/${v.id}`}
              className="flex items-center justify-between gap-3 rounded-md border border-line bg-white p-4 hover:border-petrol"
            >
              <span className="min-w-0">
                <span className="block text-lg font-semibold">
                  {v.container_no}
                </span>
                <span className="block">
                  {v.yard_code}, {v.iso_code}, {v.line_name}
                </span>
                <span className="block text-sm text-petrol/70">
                  {v.surveyor}
                  {v.surveyed_at ? `, ${formatDate(v.surveyed_at)}` : ""}
                </span>
              </span>
              <span
                className={`rounded-md px-3 py-1.5 font-semibold ${v.status === "on_survey" ? "bg-amber" : v.is_damaged ? "bg-rust text-paper" : "bg-petrol/10"}`}
              >
                {conditionOf(v)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {data?.rows.length === 0 && <p>Belum ada survey.</p>}

      {data?.pages > 1 && (
        <div className="mt-4 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={filter.page === 1}
            onClick={() => setFilter({ ...filter, page: filter.page - 1 })}
            className="btn"
          >
            Sebelumnya
          </button>
          <span>
            {filter.page} dari {data.pages}
          </span>
          <button
            type="button"
            disabled={filter.page >= data.pages}
            onClick={() => setFilter({ ...filter, page: filter.page + 1 })}
            className="btn"
          >
            Berikutnya
          </button>
        </div>
      )}

      {picking && <PickOrder onClose={() => setPicking(false)} />}
    </div>
  );
}
