import { useState } from "react";
import { Search } from "lucide-react";
import { deleteMonitor, pauseMonitor, resumeMonitor } from "../api/monitors";
import MonitorForm from "../components/MonitorForm";
import MonitorTable from "../components/MonitorTable";
import { useMonitorData } from "../hooks/useMonitorData";
import type { Monitor } from "../types";

const filters = ["All", "Up", "Down", "Paused"] as const;

export default function Monitors() {
  const { monitors, overview, latest, loading, error, refresh } = useMonitorData();
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const matches = (m: Monitor, f: (typeof filters)[number]) => {
    if (f === "All") return true;
    if (f === "Paused") return m.is_paused;
    return !m.is_paused && m.current_status === f.toUpperCase();
  };

  const text = search.trim().toLowerCase();
  const shown = monitors.filter(
    (m) => matches(m, filter) && `${m.name} ${m.url}`.toLowerCase().includes(text),
  );

  const toggle = async (m: Monitor) => {
    await (m.is_paused ? resumeMonitor(m.id) : pauseMonitor(m.id));
    refresh();
  };

  const remove = async (m: Monitor) => {
    if (!window.confirm(`Delete "${m.name}"? Its history will be removed.`)) return;
    await deleteMonitor(m.id);
    refresh();
  };

  if (loading) return <p className="text-slate-500">Loading...</p>;

  return (
    <div className="max-w-7xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Monitors</h1>
          <p className="text-sm text-slate-500">All the endpoints you are watching</p>
        </div>
        <button onClick={() => setShowForm(true)}
          className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700">
          Add monitor
        </button>
      </div>

      {error && <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {showForm && (
        <MonitorForm
          onCancel={() => setShowForm(false)}
          onCreated={() => {
            setShowForm(false);
            refresh();
          }}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {filters.map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`rounded-lg px-3 py-1.5 text-sm ${filter === f ? "bg-blue-50 font-medium text-blue-700" : "text-slate-600 hover:bg-white"}`}>
              {f} ({monitors.filter((m) => matches(m, f)).length})
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
          <Search size={16} className="text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or URL" className="w-56 text-sm outline-none" />
        </label>
      </div>

      {monitors.length > 0 && shown.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white px-5 py-6 text-sm text-slate-500">
          No monitors match.
        </p>
      ) : (
        <MonitorTable monitors={shown} overview={overview} latest={latest} onToggle={toggle} onDelete={remove} />
      )}
    </div>
  );
}