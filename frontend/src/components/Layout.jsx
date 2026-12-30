import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import { confirmAction } from "../lib/alert.js";
import menu from "../lib/menu.js";
import MenuGroup from "./MenuGroup.jsx";

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-1.5 font-medium ${isActive ? "bg-paper text-petrol" : "hover:bg-petrol-light"}`;

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const isSurveyor = user.role === "surveyor";

  const handleLogout = () =>
    confirmAction({
      title: "Keluar dari aplikasi?",
      text: "Anda perlu login lagi untuk masuk.",
      confirmText: "Ya, keluar",
      run: logout,
    });

  return (
    <>
      <header className="bg-petrol print:hidden text-paper">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-3 px-5 py-3">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-display text-xl font-bold"
          >
            <img src="/logo.png" alt="" className="size-9" />
            e-Depo System V2.0
          </Link>
          <nav className="relative order-last flex w-full flex-wrap gap-1 md:order-0 md:w-auto">
            {isSurveyor ? (
              <>
                <NavLink to="/survey" className={linkClass}>
                  Survey Gate In
                </NavLink>
                <NavLink to="/survey-out" className={linkClass}>
                  Survey Gate Out
                </NavLink>
              </>
            ) : (
              menu.map((group) => <MenuGroup key={group.label} group={group} />)
            )}
            <NavLink to="/panduan" className={linkClass}>
              Panduan
            </NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <span className="hidden text-paper/75 sm:inline">
              {user.username.toUpperCase()}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="cursor-pointer rounded-md border border-paper/40 px-3 py-1.5 hover:bg-paper hover:text-petrol"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>
      <main key={pathname} className="page-in mx-auto max-w-7xl px-5 py-8">
        <Outlet />
      </main>
    </>
  );
}
