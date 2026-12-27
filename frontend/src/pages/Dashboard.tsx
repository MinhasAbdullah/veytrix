import { useAuth } from "../hooks/useAuth";

export default function Dashboard() {
  const { user, logout } = useAuth();
  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="text-gray-600 mt-1">Signed in as {user?.email}</p>
      <button onClick={logout} className="mt-4 text-sm text-indigo-600 underline">
        Log out
      </button>
    </div>
  );
}