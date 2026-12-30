const EMPTY = {
  component_id: "",
  location: "",
  damage_id: "",
  repair_id: "",
  length_cm: "",
  width_cm: "",
  quantity: 1,
};

export default function DamageItems({ codes, items, onChange }) {
  const change = (index, values) =>
    onChange(
      items.map((item, i) => (i === index ? { ...item, ...values } : item)),
    );

  const renderSelect = (index, name, label, category) => (
    <label>
      {label}
      <select
        value={items[index][name]}
        onChange={(e) => change(index, { [name]: e.target.value })}
        required
        className="input"
      >
        <option value="">Pilih</option>
        {codes
          .filter((code) => code.category === category)
          .map((code) => (
            <option key={code.id} value={code.id}>
              {code.code}, {code.description}
            </option>
          ))}
      </select>
    </label>
  );

  const renderNumber = (index, name, label, min) => (
    <label>
      {label}
      <input
        type="number"
        inputMode="numeric"
        min={min}
        value={items[index][name] ?? ""}
        onChange={(e) => change(index, { [name]: e.target.value })}
        className="input"
      />
    </label>
  );

  return (
    <section className="col-span-2">
      <h2 className="font-display text-2xl font-bold">Damage Item</h2>
      {items.map((item, index) => (
        <fieldset
          key={index}
          className="mt-3 rounded-md border border-line bg-white p-4"
        >
          <legend className="px-2 font-semibold">Item {index + 1}</legend>
          <div className="grid grid-cols-2 gap-3">
            {renderSelect(index, "component_id", "Component", "component")}
            <label>
              Location
              <input
                value={item.location}
                onChange={(e) =>
                  change(index, { location: e.target.value.toUpperCase() })
                }
                maxLength={10}
                required
                className="input"
              />
            </label>
            {renderSelect(index, "damage_id", "Damage", "damage")}
            {renderSelect(index, "repair_id", "Repair", "repair")}
            {renderNumber(index, "length_cm", "Length (cm)", 0)}
            {renderNumber(index, "width_cm", "Width (cm)", 0)}
            {renderNumber(index, "quantity", "Qty", 1)}
          </div>
          <button
            type="button"
            onClick={() => onChange(items.filter((_, i) => i !== index))}
            className="btn mt-3"
          >
            Hapus item
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        onClick={() => onChange([...items, EMPTY])}
        className="btn mt-3 w-full py-3"
      >
        Tambah damage item
      </button>
    </section>
  );
}
