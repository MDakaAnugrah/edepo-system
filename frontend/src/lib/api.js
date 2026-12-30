export default async function api(path, { method = "GET", body } = {}) {
  const res = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
    method,
    credentials: "include", // supaya cookie login ikut terkirim
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Server tidak bisa dihubungi.");
  return data;
}
