import { useState } from "react";
import { Link } from "react-router-dom";
import { useMonitorData } from "../hooks/useMonitorData";

const filters = ["All", "Open", "Resolved"] as const;

const duration = (s: number | null) => {
  if (s == null) return "Ongoing";
  if (s < 60) return `${Math.round(s)}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`;
  return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
};

export default function Incidents() {
  const { incidents, loading, error } = useMonitorData();
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");

  const open = incidents.filter((i) => i.status === "OPEN").length;
  const shown = incidents
    .filter((i) => filter === "All" || i.status === filter.toUpperCase())
    .sort((a, b) => b.started_at.localeCompare(a.started_at));

  const cards = [
    { label: "Open now", value: open, tone: open ? "text-red-600" : "text-emerald-600" },
    { label: "Resolved", value: incidents.length - open, tone: "text-emerald-600" },
    { label: "Total", value: incidents.length, tone: "" },
  ];

  if (loading) return <p className="text-slate-500">Loading...</p>;

  return (
    <div className="max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Incidents</h1>
        <p className="text-sm text-slate-500">Outage history for your monitors</p>
      </div>

      {error && <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-600">{c.label}</p>
            <p className={`mt-2 text-3xl font-bold ${c.tone}`}>{c.value}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        {filters.map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`rounded-lg px-3 py-1.5 text-sm ${filter === f ? "bg-blue-50 font-medium text-blue-700" : "text-slate-600 hover:bg-white"}`}>
            {f}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        {shown.length === 0 ? (
          <p className="px-5 py-6 text-sm text-slate-500">No incidents to show.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                {["Monitor", "Status", "Error", "Started", "Resolved", "Duration"].map((h) => (
                  <th key={h} className="px-5 py-3 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((i) => (
                <tr key={i.id} className="border-t border-slate-100">
                  <td className="px-5 py-3">
                    <Link to={`/monitors/${i.monitor_id}`} className="font-medium hover:text-indigo-600">
                      {i.monitor_name}
                    </Link>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${i.status === "OPEN" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
                      {i.status}
                    </span>
                  </td>
                  <td className="max-w-xs truncate px-5 py-3 text-slate-600">{i.last_error}</td>
                  <td className="whitespace-nowrap px-5 py-3">{new Date(i.started_at).toLocaleString()}</td>
                  <td className="whitespace-nowrap px-5 py-3">
                    {i.resolved_at ? new Date(i.resolved_at).toLocaleString() : "-"}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3">{duration(i.duration_seconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}