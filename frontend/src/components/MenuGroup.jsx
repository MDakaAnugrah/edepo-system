import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import { canOpen } from "../lib/menu.js";

export default function MenuGroup({ group }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { user } = useAuth();
  const items = group.items.filter((item) => canOpen(user, item.menu));
  const active = items.some((item) => item.to === pathname);

  // Tutup kalau fokus pindah ke luar menu
  const handleBlur = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  };

  if (items.length === 0) return null;

  return (
    <div className="md:relative" onBlur={handleBlur}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={`cursor-pointer rounded-md px-3 py-1.5 font-medium whitespace-nowrap ${active ? "bg-paper text-petrol" : "hover:bg-petrol-light"}`}
      >
        {group.label} <span aria-hidden="true">{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <ul className="menu-in absolute top-full left-0 z-20 mt-2 w-60 rounded-md border border-line bg-white py-1.5 text-petrol shadow-lg">
          {items.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `block px-4 py-2 hover:bg-paper ${isActive ? "font-semibold" : ""}`
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
