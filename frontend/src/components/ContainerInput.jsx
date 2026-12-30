// Paksa format XXXU0000000: 4 huruf dulu, lalu 7 angka
function formatContainer(text) {
  const letters = text
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 4);
  const digits =
    letters.length === 4 ? text.replace(/\D/g, "").slice(0, 7) : "";
  return letters + digits;
}

export default function ContainerInput({ value, onChange }) {
  return (
    <label>
      Container Number
      <input
        value={value}
        onChange={(e) => onChange(formatContainer(e.target.value))}
        pattern="[A-Z]{3}U\d{7}"
        title="3 huruf, huruf U, lalu 7 angka. Contoh: BLWU1000011"
        required
        className="input tracking-wider"
      />
      <span className="mt-1 block text-sm font-normal text-petrol/70">
        Format: XXXU0000000 ({value.length}/11)
      </span>
    </label>
  );
}
