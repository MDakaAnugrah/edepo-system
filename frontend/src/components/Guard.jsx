import { useParams } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import { canOpen } from "../lib/menu.js";

// Halaman Master dan Report memakai :type dari URL sebagai nama menunya
export default function Guard({ menu, prefix = "", children }) {
  const { user } = useAuth();
  const { type } = useParams();

  if (canOpen(user, menu ?? prefix + type)) return children;
  return (
    <>
      <h1 className="font-display text-4xl font-bold">Akses ditolak</h1>
      <p className="mt-2 text-petrol/70">Anda tidak punya akses ke halaman ini. Hubungi admin untuk memintanya.</p>
    </>
  );
}
