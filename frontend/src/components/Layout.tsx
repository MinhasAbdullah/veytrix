import { NavLink, Outlet } from "react-router-dom";
import { Activity, LayoutGrid, LogOut, Monitor, TriangleAlert } from "lucide-react";
import { useAuth } from "../hooks/useAuth";

const links = [
  { label: "Dashboard", to: "/", icon: LayoutGrid },
  { label: "Monitors", to: "/monitors", icon: Monitor },
  { label: "Incidents", to: "/incidents", icon: TriangleAlert },
];

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5">
          <span className="rounded-lg bg-indigo-600 p-1.5 text-white">
            <Activity size={20} />
          </span>
          <span className="text-xl font-bold">Veytrix</span>
        </div>
        <nav className="space-y-2 p-4">
          {links.map(({ label, to, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                  isActive ? "bg-blue-50 font-medium text-blue-700" : "text-slate-600 hover:bg-slate-50"
                }`
              }>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex h-16 items-center justify-end gap-4 border-b border-slate-200 bg-white px-6">
          <span className="truncate text-sm text-slate-500">{user?.email}</span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
            {user?.email?.[0]?.toUpperCase()}
          </span>
          <button onClick={logout} aria-label="Log out" title="Log out" className="text-slate-500 hover:text-slate-900">
            <LogOut size={18} />
          </button>
        </header>
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}