import { useState } from "react";
import { Link } from "react-router-dom";
import Badge from "../components/Badge.jsx";
import Pagination from "../components/Pagination.jsx";
import { RELEASE_STATUS } from "../lib/format.js";
import useApi from "../lib/useApi.js";

export default function SurveyOutList() {
  const [text, setText] = useState("");
  const [filter, setFilter] = useState({ search: "", page: 1 });
  const { data, error } = useApi(`/survey-out?${new URLSearchParams(filter)}`);

  const handleSearch = (e) => {
    e.preventDefault();
    setFilter({ search: text.trim(), page: 1 });
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-4xl font-bold">Survey Gate Out</h1>
      <p className="mt-1 text-petrol/75">Truk yang sudah check in dan menunggu container.</p>

      <form onSubmit={handleSearch} className="my-5 flex items-end gap-2">
        <label className="grow font-medium">
          Nomor truk, release, atau container
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} className="input" />
        </label>
        <button type="submit" className="btn">Cari</button>
      </form>

      {error && <p className="text-rust">{error}</p>}
      <ul className="grid gap-2">
        {data?.rows.map((r) => (
          <li key={r.id}>
            <Link
              to={`/survey-out/${r.id}`}
              className="flex items-center justify-between gap-3 rounded-md border border-line bg-white p-4 hover:border-petrol"
            >
              <span className="min-w-0">
                <span className="block text-lg font-semibold">{r.truck_no}</span>
                <span className="block">{r.yard_code}, {r.iso_code}, {r.line_name}</span>
                <span className="block text-sm text-petrol/70">{r.container_no ?? r.ref_no}</span>
              </span>
              <Badge tone={r.status === "surveyed" ? "" : "wait"}>{RELEASE_STATUS[r.status]}</Badge>
            </Link>
          </li>
        ))}
      </ul>
      {data?.rows.length === 0 && <p>Tidak ada truk yang menunggu. Sopir harus check in dulu di Release Order.</p>}
      {data?.pages > 1 && (
        <Pagination page={filter.page} pages={data.pages} total={data.total} onChange={(page) => setFilter({ ...filter, page })} />
      )}
    </div>
  );
}
