import { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Activity, LayoutGrid, LogOut, Monitor, TriangleAlert } from "lucide-react";
import { useAuth } from "../hooks/useAuth";

const links = [
  { label: "Dashboard", hash: "", icon: LayoutGrid },
  { label: "Monitors", hash: "#monitors", icon: Monitor },
  { label: "Incidents", hash: "#incidents", icon: TriangleAlert },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname, hash, key } = useLocation();

  // React Router doesn't scroll to #sections by itself
  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView({ behavior: "smooth" });
    else window.scrollTo(0, 0);
  }, [pathname, hash, key]);

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <aside className="hidden md:flex w-60 shrink-0 flex-col bg-white border-r border-slate-200">
        <div className="h-16 flex items-center gap-3 px-5 border-b border-slate-200">
          <span className="rounded-lg bg-indigo-600 p-1.5 text-white">
            <Activity size={20} />
          </span>
          <span className="text-xl font-bold">Veytrix</span>
        </div>
        <nav className="p-4 space-y-2">
          {links.map(({ label, hash: target, icon: Icon }) => {
            const active = pathname === "/" && hash === target;
            return (
              <Link
                key={label}
                to={`/${target}`}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                  active ? "bg-blue-50 font-medium text-blue-700" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="h-16 flex items-center justify-end gap-4 px-6 bg-white border-b border-slate-200">
          <span className="text-sm text-slate-500 truncate">{user?.email}</span>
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