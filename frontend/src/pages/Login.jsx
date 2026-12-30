import { useState } from "react";
import { useAuth } from "../context/useAuth.js";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "../lib/demo.js";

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

  const submit = async (name, secret) => {
    setError("");
    setSending(true);
    try {
      await login(name, secret);
    } catch (err) {
      setError(err.message);
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submit(username, password);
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
            Catat kedatangan, pantau isi yard, dan lepas container dari satu layar.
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
        <div className="w-full max-w-sm">
          <h2 className="font-display text-4xl font-bold">Coba demonya</h2>
          <p className="mt-1 text-petrol/70">Pilih peran, langsung masuk tanpa mengetik.</p>
          <div className="mt-4 grid gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.username}
                type="button"
                disabled={sending}
                onClick={() => submit(account.username, DEMO_PASSWORD)}
                className="cursor-pointer rounded-md border border-line bg-white p-3.5 text-left hover:border-petrol disabled:opacity-60"
              >
                <span className="block font-semibold">{account.label}</span>
                <span className="block text-sm text-petrol/75">{account.text}</span>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-8 border-t border-line pt-6">
            <h3 className="font-display text-2xl font-bold">Atau masuk dengan akun</h3>

            <label className="mt-4 block font-medium">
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
          </form>
        </div>
      </section>
    </div>
  );
}
