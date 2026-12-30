import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { confirmAction, showSuccess } from "../lib/alert.js";
import api from "../lib/api.js";
import ContainerInput from "./ContainerInput.jsx";
import DamageItems from "./DamageItems.jsx";

const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MEI",
  "JUN",
  "JUL",
  "AGU",
  "SEP",
  "OKT",
  "NOV",
  "DES",
];

export default function SurveyForm({ visit, items: savedItems, options }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    ...visit,
    condition: visit.is_damaged ? "DM" : "AV",
  });
  const [items, setItems] = useState(savedItems);

  const isDone = visit.status !== "on_survey";
  const change = (values) => setForm({ ...form, ...values });
  const bind = (name) => ({
    value: form[name] ?? "",
    onChange: (e) => change({ [name]: e.target.value }),
    className: "input",
  });
  const bindNumber = (name) => ({
    ...bind(name),
    type: "number",
    inputMode: "numeric",
    min: 0,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await confirmAction({
      title: `Selesaikan survey ${form.container_no}?`,
      text: "Setelah selesai, hasil survey tidak bisa diubah.",
      confirmText: "Finish Survey",
      run: () =>
        api(`/survey/${visit.id}/finish`, {
          method: "POST",
          body: { ...form, items },
        }),
    });
    if (!result) return;
    showSuccess(result.message);
    navigate("/survey");
  };

  return (
    <form onSubmit={handleSubmit}>
      <fieldset
        disabled={isDone}
        className="grid grid-cols-2 gap-4 font-medium"
      >
        <div className="col-span-2">
          <ContainerInput
            value={form.container_no}
            onChange={(value) => change({ container_no: value })}
          />
        </div>
        <label className="col-span-2">
          Shipping Line
          <select {...bind("shipping_line_id")} required>
            {options.lines.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Size/Type
          <select {...bind("iso_code")} required>
            {options.types.map((t) => (
              <option key={t.iso_code} value={t.iso_code}>
                {t.iso_code}, {t.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Grade
          <select {...bind("grade")} required>
            <option value="">Pilih</option>
            <option value="A">A</option>
            <option value="B">B</option>
            <option value="C">C</option>
          </select>
        </label>
        <label>
          Build Month
          <select {...bind("build_month")}>
            <option value="">-</option>
            {MONTHS.map((month, index) => (
              <option key={month} value={index + 1}>
                {month}
              </option>
            ))}
          </select>
        </label>
        <label>
          Build Year
          <input {...bindNumber("build_year")} placeholder="2022" />
        </label>
        <label>
          Payload (kg)
          <input {...bindNumber("payload_kg")} />
        </label>
        <label>
          Tare (kg)
          <input {...bindNumber("tare_kg")} />
        </label>
        <label>
          Max Gross (kg)
          <input {...bindNumber("max_gross_kg")} />
        </label>
        <label>
          MT/LD
          <select {...bind("load_status")} required>
            <option value="">Pilih</option>
            <option value="MT">MT</option>
            <option value="LD">LD</option>
          </select>
        </label>
        <label>
          Truck No
          <input {...bind("arrival_truck")} maxLength={20} required />
        </label>
        <label>
          Chassis No
          <input {...bind("chassis_no")} maxLength={20} />
        </label>
        <label className="col-span-2">
          Driver Name
          <input {...bind("driver_name")} maxLength={100} />
        </label>
        <label className="col-span-2">
          Service
          <input
            value={form.service_name ?? "-"}
            disabled
            className="input disabled:bg-line/40"
          />
        </label>
        <label>
          Condition
          <select {...bind("condition")} required>
            <option value="AV">AV, baik</option>
            <option value="DM">DM, rusak</option>
          </select>
        </label>
        <label>
          Cleaning
          <select {...bind("cleaning_id")}>
            <option value="">NA</option>
            {options.cleanings.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        {form.condition === "DM" && (
          <DamageItems
            codes={options.codes}
            items={items}
            onChange={setItems}
          />
        )}
        <label className="col-span-2">
          Remark
          <textarea {...bind("notes")} rows={3} maxLength={255} />
        </label>
      </fieldset>

      {!isDone && (
        <button
          type="submit"
          className="btn-primary mt-6 w-full py-3.5 text-lg"
        >
          Finish Survey
        </button>
      )}
    </form>
  );
}
