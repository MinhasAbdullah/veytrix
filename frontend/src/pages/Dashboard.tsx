import { useCallback, useEffect, useRef, useState } from "react";
import {
  deleteMonitor, getIncidents, getMonitors, pauseMonitor, resumeMonitor,
} from "../api/monitors";
import MonitorForm from "../components/MonitorForm";
import StatusBadge from "../components/StatusBadge";
import { useStatusSocket } from "../hooks/useStatusSocket";
import type { Incident, Monitor, StatusUpdate } from "../types";
import { Link } from "react-router-dom";

function Card({ label, value, tone = "" }: { label: string; value: number; tone?: string }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl px-4 py-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`text-2xl font-medium ${tone}`}>{value}</p>
    </div>
  );
}

export default function Dashboard() {
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [latest, setLatest] = useState<Record<number, StatusUpdate>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const monitorsRef = useRef<Monitor[]>([]);

  const refresh = useCallback(async () => {
    try {
      const [m, i] = await Promise.all([getMonitors(), getIncidents()]);
      setMonitors(m);
      setIncidents(i);
      setError("");
    } catch {
      setError("Could not load data. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, []);

  // Fallback polling. The WebSocket does the real-time work.
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 60000);
    return () => clearInterval(timer);
  }, [refresh]);

  // Keep a copy of the monitors that the socket handler can read
  useEffect(() => {
    monitorsRef.current = monitors;
  }, [monitors]);

  const handleUpdate = useCallback(
    (raw: StatusUpdate) => {
      const u: StatusUpdate = {
        ...raw,
        status: raw.status.toUpperCase() as StatusUpdate["status"],
      };
      const known = monitorsRef.current.find((m) => m.id === u.monitor_id);

      if (!known) {
        refresh();
        return;
      }

      setLatest((prev) => ({ ...prev, [u.monitor_id]: u }));
      setMonitors((prev) =>
        prev.map((m) =>
          m.id === u.monitor_id
            ? { ...m, current_status: u.status, consecutive_failures: u.consecutive_failures }
            : m,
        ),
      );

      if (known.current_status !== u.status) {
        getIncidents().then(setIncidents).catch(() => { });
      }
    },
    [refresh],
  );

  const live = useStatusSocket(handleUpdate);

  const toggle = async (m: Monitor) => {
    await (m.is_paused ? resumeMonitor(m.id) : pauseMonitor(m.id));
    refresh();
  };

  const remove = async (m: Monitor) => {
    if (!window.confirm(`Delete "${m.name}"? Its history will be removed.`)) return;
    await deleteMonitor(m.id);
    refresh();
  };

  const up = monitors.filter((m) => !m.is_paused && m.current_status === "UP").length;
  const down = monitors.filter((m) => !m.is_paused && m.current_status === "DOWN").length;
  const paused = monitors.filter((m) => m.is_paused).length;
  const openIncidents = incidents.filter((i) => i.status === "OPEN");

  if (loading) return <p className="text-gray-500">Loading...</p>;

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold text-gray-900">Overview</h1>
          <span
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ${live ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"
              }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${live ? "bg-green-500" : "bg-gray-400"}`} />
            {live ? "Live" : "Connecting..."}
          </span>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="bg-indigo-600 text-white rounded-md px-3 py-2 text-sm font-medium hover:bg-indigo-700"
        >
          Add monitor
        </button>
      </div>

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>
      )}

      {openIncidents.length > 0 && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-md px-4 py-3 text-sm">
          {openIncidents.map((i) => (
            <p key={i.id}>
              <span className="font-medium">{i.monitor_name} is down.</span> {i.last_error}
            </p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card label="Monitors" value={monitors.length} />
        <Card label="Up" value={up} tone="text-green-700" />
        <Card label="Down" value={down} tone="text-red-700" />
        <Card label="Paused" value={paused} tone="text-gray-500" />
      </div>

      {showForm && (
        <MonitorForm
          onCancel={() => setShowForm(false)}
          onCreated={() => {
            setShowForm(false);
            refresh();
          }}
        />
      )}

      <div className="bg-white border border-gray-200 rounded-xl">
        <h2 className="px-4 py-3 font-medium text-gray-900 border-b border-gray-200">Monitors</h2>
        {monitors.length === 0 ? (
          <p className="px-4 py-6 text-sm text-gray-500">No monitors yet. Click "Add monitor" to start.</p>
        ) : (
          <ul>
            {monitors.map((m) => (
              <li key={m.id} className="flex items-center gap-4 px-4 py-3 border-b border-gray-100 last:border-0">
                <div className="min-w-0 flex-1">
                  <Link to={`/monitors/${m.id}`} className="text-sm font-medium text-gray-900 truncate hover:text-indigo-600 hover:underline block">
                    {m.name}
                  </Link>
                  <p className="text-xs text-gray-500 truncate">{m.url}</p>
                </div>
                <span className="hidden sm:block text-xs text-gray-500">every {m.interval_seconds}s</span>
                <span className="hidden md:block w-24 truncate text-right text-xs text-gray-500">
                  {latest[m.id]
                    ? latest[m.id].is_success
                      ? `${latest[m.id].response_time_ms} ms`
                      : latest[m.id].error
                    : ""}
                </span>
                <StatusBadge monitor={m} />
                <button onClick={() => toggle(m)} className="text-sm text-indigo-600 hover:underline">
                  {m.is_paused ? "Resume" : "Pause"}
                </button>
                <button onClick={() => remove(m)} className="text-sm text-red-600 hover:underline">
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl">
        <h2 className="px-4 py-3 font-medium text-gray-900 border-b border-gray-200">Recent incidents</h2>
        {incidents.length === 0 ? (
          <p className="px-4 py-6 text-sm text-gray-500">No incidents. Everything is calm.</p>
        ) : (
          <ul>
            {incidents.slice(0, 5).map((i) => (
              <li key={i.id} className="flex items-center gap-4 px-4 py-3 border-b border-gray-100 last:border-0 text-sm">
                <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${i.status === "OPEN" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
                  {i.status}
                </span>
                <span className="flex-1 truncate text-gray-900">{i.monitor_name}</span>
                <span className="text-gray-500 truncate">{i.last_error}</span>
                <span className="hidden sm:block text-xs text-gray-500">{new Date(i.started_at).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}