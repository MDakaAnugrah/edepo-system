import { useState } from "react";
import { useAuth } from "../context/useAuth.js";
import { confirmAction } from "../lib/alert.js";
import api from "../lib/api.js";
import { STATUS } from "../lib/format.js";
import useApi from "../lib/useApi.js";
import CompleteIn from "./CompleteIn.jsx";
import ContainerInput from "./ContainerInput.jsx";
import Modal from "./Modal.jsx";

// visit kosong = tambah, visit terisi = edit
export default function StoringForm({ visit, onClose, onSaved }) {
  const { user } = useAuth();
  const { data: options, error: loadError } = useApi("/yards/options");
  const [form, setForm] = useState(visit ?? { container_no: "" });
  const [complete, setComplete] = useState(false);
  const [slot, setSlot] = useState("");
  const [error, setError] = useState("");

  const canComplete = visit?.status === "surveyed" && user.role === "admin";
  const change = (values) => setForm({ ...form, ...values });
  const bind = (name) => ({
    value: form[name] ?? "",
    onChange: (e) => change({ [name]: e.target.value }),
    className: "input",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const save = () =>
        api(visit ? `/storing/${visit.id}` : "/storing", {
          method: visit ? "PUT" : "POST",
          body: form,
        });
      if (!complete) {
        const { message } = await save();
        onSaved(message);
        return;
      }
      const result = await confirmAction({
        title: `Jadikan ${form.container_no} stock?`,
        text: `Container masuk ke slot ${slot} dengan status Completed In.`,
        confirmText: "Yes, jadikan stock",
        run: async () => {
          await save();
          return api(`/storing/${visit.id}/complete`, {
            method: "POST",
            body: { yard_slot: slot },
          });
        },
      });
      if (result) onSaved(result.message);
    } catch (err) {
      setError(err.message);
    }
  };

  const title = visit ? `Edit ${visit.ref_no}` : "Tambah Storing Order";
  const sizes = options
    ? [...new Set(options.types.map((t) => t.length_ft))].sort()
    : [];

  return (
    <Modal title={title} onClose={onClose}>
      {visit && <p className="mb-4">Status: {STATUS[visit.status]}</p>}
      {loadError && <p className="text-rust">{loadError}</p>}
      {options && (
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-4 font-medium sm:grid-cols-2"
        >
          <label>
            Depot
            <select
              {...bind("yard_id")}
              onChange={(e) => {
                change({ yard_id: e.target.value });
                setSlot("");
              }}
              required
            >
              <option value="">Pilih depot</option>
              {options.yards.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Shipping Line
            <select {...bind("shipping_line_id")} required>
              <option value="">Pilih shipping line</option>
              {options.lines.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
          <ContainerInput
            value={form.container_no}
            onChange={(value) => change({ container_no: value })}
          />
          <label>
            Service
            <select {...bind("service_id")} required>
              <option value="">Pilih service</option>
              {options.services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Size
            <select
              {...bind("size")}
              onChange={(e) => change({ size: e.target.value, iso_code: "" })}
              required
            >
              <option value="">Pilih size</option>
              {sizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
          <label>
            Type
            <select {...bind("iso_code")} disabled={!form.size} required>
              <option value="">
                {form.size ? "Pilih type" : "Pilih size dulu"}
              </option>
              {options.types
                .filter((t) => t.length_ft === Number(form.size))
                .map((t) => (
                  <option key={t.iso_code} value={t.iso_code}>
                    {t.iso_code}, {t.label}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Estimate Return Date
            <input type="date" {...bind("eta")} />
          </label>
          <label>
            MT/LD
            <select {...bind("load_status")}>
              <option value="">-</option>
              <option value="MT">MT, kosong</option>
              <option value="LD">LD, berisi</option>
            </select>
          </label>
          <label>
            BL No
            <input {...bind("bl_number")} maxLength={50} />
          </label>
          <label>
            Consignee
            <select {...bind("consignee_id")}>
              <option value="">-</option>
              {options.consignees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Vessel
            <input {...bind("vessel")} maxLength={100} />
          </label>
          <label>
            Voyage
            <input {...bind("voyage")} maxLength={50} />
          </label>
          <label>
            Port of Loading
            <input {...bind("port_of_loading")} maxLength={100} />
          </label>
          <label>
            Remark
            <input {...bind("remark")} maxLength={255} />
          </label>

          {canComplete && (
            <CompleteIn
              key={form.yard_id}
              visit={visit}
              yardId={form.yard_id}
              complete={complete}
              onComplete={setComplete}
              slot={slot}
              onSlot={setSlot}
            />
          )}

          {error && (
            <p role="alert" className="text-rust sm:col-span-2">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={complete && !slot}
            className="btn-primary sm:col-span-2"
          >
            {complete ? "Simpan dan jadikan stock" : "Simpan"}
          </button>
        </form>
      )}
    </Modal>
  );
}
