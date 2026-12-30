import { Link, useParams } from "react-router-dom";
import SurveyForm from "../components/SurveyForm.jsx";
import { STATUS } from "../lib/format.js";
import useApi from "../lib/useApi.js";

export default function SurveyDetail() {
  const { id } = useParams();
  const { data: options, error: optionsError } = useApi("/survey/options");
  const { data, error } = useApi(`/survey/${id}`);

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/survey" className="font-semibold underline">
        Kembali ke daftar
      </Link>
      <h1 className="mt-3 font-display text-4xl font-bold">Gate In Detail</h1>
      {(error || optionsError) && (
        <p className="mt-4 text-rust">{error || optionsError}</p>
      )}
      {data && options && (
        <>
          <p className="mb-6 text-petrol/70">
            {data.visit.ref_no}, {STATUS[data.visit.status]}
          </p>
          <SurveyForm visit={data.visit} items={data.items} options={options} />
        </>
      )}
    </div>
  );
}
