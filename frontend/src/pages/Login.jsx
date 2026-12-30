import { useState } from "react";
import { useAuth } from "../context/useAuth.js";

// Tumpukan container di panel kiri. Kelas ditulis utuh supaya terbaca Tailwind.
const STACK = [
  "col-start-3 bg-amber",
  "col-start-1 bg-petrol-light",
  "col-start-3 bg-rust",
  "col-start-1 bg-rust",
  "col-start-2 bg-paper",
  "col-start-3 bg-petrol-light",
];

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.message);
      setSending(false);
    }
  };

  const inputClass =
    "mt-1.5 w-full rounded-md border border-line bg-white px-3.5 py-3 outline-none focus:border-petrol focus:ring-2 focus:ring-petrol/20";

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.2fr_1fr]">
      <section className="flex flex-col justify-between overflow-hidden bg-petrol p-8 text-paper lg:p-14">
        <div>
          <p className="font-display text-2xl font-bold">e-Depo System</p>
          <p className="text-paper/70">V2.0</p>
        </div>

        <div className="hidden lg:block">
          <h1 className="max-w-lg font-display text-6xl leading-none font-bold">
            Setiap container punya tempat.
          </h1>
          <p className="mt-5 max-w-md text-lg text-paper/75">
            Catat kedatangan, pantau isi yard, dan lepas container dari satu
            layar.
          </p>
        </div>

        <div className="hidden grid-cols-3 gap-1.5 lg:grid" aria-hidden="true">
          {STACK.map((position, index) => (
            <div
              key={position}
              className={`corrugated drop-in h-16 ${position}`}
              style={{ animationDelay: `${(STACK.length - index) * 110}ms` }}
            />
          ))}
        </div>
      </section>

      <section className="flex items-center justify-center p-8">
        <form onSubmit={handleSubmit} className="w-full max-w-sm">
          <h2 className="font-display text-4xl font-bold">Masuk</h2>
          <p className="mt-1 text-petrol/70">Gunakan akun e-Depo Anda.</p>

          <label className="mt-8 block font-medium">
            Username
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="characters"
              required
              className={`${inputClass} uppercase`}
            />
          </label>

          <label className="mt-5 block font-medium">
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value.toLowerCase())}
              autoComplete="current-password"
              required
              className={inputClass}
            />
          </label>

          {error && (
            <p role="alert" className="mt-5 text-rust">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={sending}
            className="mt-7 w-full cursor-pointer rounded-md bg-amber py-3 font-semibold hover:brightness-95 disabled:opacity-60"
          >
            {sending ? "Memeriksa..." : "Masuk"}
          </button>

          <p className="mt-8 border-t border-line pt-5 text-sm text-petrol/70">
            Akun demo: admin@edepo.test, password demo1234
          </p>
        </form>
      </section>
    </div>
  );
}
