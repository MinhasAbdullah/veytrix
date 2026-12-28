import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen flex bg-gray-50">
      <aside className="w-56 shrink-0 bg-white border-r border-gray-200 p-4 flex flex-col">
        <div className="text-lg font-semibold text-gray-900 mb-6 px-2">Veytrix</div>
        <nav className="space-y-1 text-sm">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `block rounded-md px-3 py-2 ${
                isActive ? "bg-gray-100 font-medium text-gray-900" : "text-gray-600 hover:bg-gray-50"
              }`
            }
          >
            Dashboard
          </NavLink>
        </nav>
        <div className="mt-auto border-t border-gray-200 pt-3 px-2">
          <p className="text-xs text-gray-500 truncate">{user?.email}</p>
          <button onClick={logout} className="mt-1 text-sm text-indigo-600 hover:underline">
            Log out
          </button>
        </div>
      </aside>
      <main className="flex-1 min-w-0 p-6">
        <Outlet />
      </main>
    </div>
  );
}