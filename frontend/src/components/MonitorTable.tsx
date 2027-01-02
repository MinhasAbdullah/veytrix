import { Link } from "react-router-dom";
import StatusBadge from "./StatusBadge";
import type { CheckPoint, Monitor, Overview, StatusUpdate } from "../types";

// A tiny SVG chart: line = response time, red dot = failed check
function Sparkline({ points, down }: { points: CheckPoint[]; down: boolean }) {
  if (points.length < 2) return <span className="text-xs text-slate-400">Not enough data</span>;

  const max = Math.max(...points.map((p) => p.response_time_ms ?? 0), 1);
  const x = (i: number) => (i / (points.length - 1)) * 116 + 2;
  const y = (p: CheckPoint) => 30 - ((p.response_time_ms ?? 0) / max) * 26;

  return (
    <svg width="120" height="32" className={down ? "text-red-500" : "text-emerald-500"}>
      <polyline fill="none" stroke="currentColor" strokeWidth="2"
        points={points.map((p, i) => `${x(i)},${y(p)}`).join(" ")} />
      {points.map((p, i) =>
        p.is_success ? null : <circle key={i} cx={x(i)} cy={y(p)} r="2" className="fill-red-500" />,
      )}
    </svg>
  );
}

export default function MonitorTable({ monitors, overview, latest, onToggle, onDelete }: {
  monitors: Monitor[];
  overview: Overview | null;
  latest: Record<number, StatusUpdate>;
  onToggle: (m: Monitor) => void;
  onDelete: (m: Monitor) => void;
}) {
  return (
    <div id="monitors" className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <h2 className="border-b border-slate-200 px-5 py-4 font-semibold">Monitors and performance</h2>
      {monitors.length === 0 ? (
        <p className="px-5 py-6 text-sm text-slate-500">No monitors yet. Click "Add monitor" to start.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                {["API endpoint", "Status", "Latency", "Uptime (24h)", "Last 30 checks", "Actions"].map((h) => (
                  <th key={h} className="px-5 py-3 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {monitors.map((m) => {
                const row = overview?.monitors.find((r) => r.id === m.id);
                const live = latest[m.id];
                const ms = live ? live.response_time_ms : row?.latest?.response_time_ms;
                const ok = live ? live.is_success : row?.latest?.is_success;
                return (
                  <tr key={m.id} className="border-t border-slate-100">
                    <td className="max-w-xs px-5 py-3">
                      <Link to={`/monitors/${m.id}`} className="block truncate font-medium hover:text-indigo-600">
                        {m.name}
                      </Link>
                      <p className="truncate text-xs text-slate-500">{m.url}</p>
                    </td>
                    <td className="px-5 py-3"><StatusBadge monitor={m} /></td>
                    <td className="px-5 py-3">{ok && ms != null ? `${ms} ms` : "-"}</td>
                    <td className="px-5 py-3">{row?.uptime_percent == null ? "-" : `${row.uptime_percent}%`}</td>
                    <td className="px-5 py-3">
                      <Sparkline points={row?.sparkline ?? []} down={m.current_status === "DOWN"} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <button onClick={() => onToggle(m)} className="mr-3 text-indigo-600 hover:underline">
                        {m.is_paused ? "Resume" : "Pause"}
                      </button>
                      <button onClick={() => onDelete(m)} className="text-red-600 hover:underline">Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}