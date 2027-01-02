import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { getMonitor, getMonitorIncidents, getResults, getStats } from "../api/monitors";
import MonitorForm from "../components/MonitorForm";
import StatusBadge from "../components/StatusBadge";
import { useStatusSocket } from "../hooks/useStatusSocket";
import type { Incident, Monitor, ResultPoint, StatusUpdate, Stats } from "../types";

const RANGES = [
  { label: "24h", hours: 24 },
  { label: "7d", hours: 168 },
  { label: "30d", hours: 720 },
];

function formatDuration(seconds: number | null) {
  if (seconds === null) return "ongoing";
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} min`;
  if (seconds < 172800) return `${(seconds / 3600).toFixed(1)} h`;
  return `${(seconds / 86400).toFixed(1)} days`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl px-4 py-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-xl font-medium text-gray-900">{value}</p>
    </div>
  );
}

export default function MonitorDetail() {
  const { id } = useParams();
  const monitorId = Number(id);

  const [monitor, setMonitor] = useState<Monitor | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [points, setPoints] = useState<ResultPoint[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [hours, setHours] = useState(24);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showEdit, setShowEdit] = useState(false);

  const load = useCallback(async () => {
    try {
      const [m, s, r, i] = await Promise.all([
        getMonitor(monitorId),
        getStats(monitorId, hours),
        getResults(monitorId, hours),
        getMonitorIncidents(monitorId),
      ]);
      setMonitor(m);
      setStats(s);
      setPoints(r);
      setIncidents(i);
      setError("");
    } catch {
      setError("Could not load this monitor. It may not exist.");
    } finally {
      setLoading(false);
    }
  }, [monitorId, hours]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    return () => clearTimeout(first);
  }, [load]);

  // Reload when a live update arrives for this monitor
  const handleUpdate = useCallback(
    (u: StatusUpdate) => {
      if (u.monitor_id === monitorId) load();
    },
    [monitorId, load],
  );
  useStatusSocket(handleUpdate);

  const formatTick = (t: string) => {
    const d = new Date(t);
    return hours <= 24
      ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString([], { month: "short", day: "numeric" });
  };

  if (loading) return <p className="text-gray-500">Loading...</p>;

  if (error || !monitor) {
    return (
      <div className="space-y-3">
        <Link to="/" className="text-sm text-indigo-600 hover:underline">Back to dashboard</Link>
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
          {error || "Monitor not found."}
        </p>
      </div>
    );
  }

  const uptime = stats?.uptime_percent;
  const chartData = points.map((p) => ({ ...p, ms: p.response_time_ms }));

  return (
    <div className="space-y-6 max-w-5xl">
      <Link to="/" className="text-sm text-indigo-600 hover:underline">Back to dashboard</Link>

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-gray-900 truncate">{monitor.name}</h1>
          <p className="text-sm text-gray-500 truncate">{monitor.url}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowEdit((v) => !v)}
            className="text-sm text-indigo-600 hover:underline"
          >
            {showEdit ? "Close" : "Edit"}
          </button>
          <StatusBadge monitor={monitor} />
        </div>
      </div>

      {showEdit && (
        <MonitorForm
          monitor={monitor}
          onCancel={() => setShowEdit(false)}
          onCreated={() => {
            setShowEdit(false);
            load();
          }}
        />
      )}

      <div className="flex gap-1">
        {RANGES.map((r) => (
          <button
            key={r.hours}
            onClick={() => setHours(r.hours)}
            className={`rounded-md px-3 py-1 text-sm ${hours === r.hours
                ? "bg-indigo-50 text-indigo-700 font-medium"
                : "text-gray-600 hover:bg-gray-100"
              }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Uptime" value={uptime == null ? "No data" : `${uptime}%`} />
        <Stat label="Avg response" value={stats?.avg_response_time_ms != null ? `${stats.avg_response_time_ms} ms` : "-"} />
        <Stat label="Slowest" value={stats?.max_response_time_ms != null ? `${stats.max_response_time_ms} ms` : "-"} />
        <Stat label="Failed checks" value={`${stats?.failed_checks ?? 0} / ${stats?.total_checks ?? 0}`} />
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <h2 className="font-medium text-gray-900 mb-3">Response time</h2>
        {chartData.length === 0 ? (
          <p className="text-sm text-gray-500 py-10 text-center">No checks in this period yet.</p>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="t" tickFormatter={formatTick} tick={{ fontSize: 11 }} minTickGap={40} />
                <YAxis tick={{ fontSize: 11 }} width={50} unit=" ms" />
                <Tooltip
                  labelFormatter={(label) => new Date(String(label)).toLocaleString()}
                  formatter={(value) =>
                    value == null ? ["No response", "Response time"] : [`${value} ms`, "Response time"]
                  }
                />
                <Area
                  type="monotone"
                  dataKey="ms"
                  stroke="#4f46e5"
                  fill="#e0e7ff"
                  strokeWidth={1.5}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
        <p className="text-xs text-gray-500 mt-2">
          Checks are drawn one after another, so the time between points is not to scale.
          Breaks in the line are checks that got no response.
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl">
        <h2 className="px-4 py-3 font-medium text-gray-900 border-b border-gray-200">Incident history</h2>
        {incidents.length === 0 ? (
          <p className="px-4 py-6 text-sm text-gray-500">No incidents for this monitor.</p>
        ) : (
          <ul>
            {incidents.map((i) => (
              <li key={i.id} className="flex items-center gap-4 px-4 py-3 border-b border-gray-100 last:border-0 text-sm">
                <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${i.status === "OPEN" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
                  {i.status}
                </span>
                <span className="flex-1 truncate text-gray-700">{i.last_error || "Unknown error"}</span>
                <span className="text-xs text-gray-500">{formatDuration(i.duration_seconds)}</span>
                <span className="hidden sm:block text-xs text-gray-500">{new Date(i.started_at).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}