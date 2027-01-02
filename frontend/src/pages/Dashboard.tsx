import { useCallback, useEffect, useRef, useState } from "react";
import {
  deleteMonitor, getIncidents, getMonitors, getOverview, pauseMonitor, resumeMonitor,
} from "../api/monitors";
import IncidentTimeline from "../components/IncidentTimeline";
import LatencyChart from "../components/LatencyChart";
import MonitorForm from "../components/MonitorForm";
import MonitorTable from "../components/MonitorTable";
import SummaryCards from "../components/SummaryCards";
import { useStatusSocket } from "../hooks/useStatusSocket";
import type { Incident, Monitor, Overview, StatusUpdate } from "../types";

export default function Dashboard() {
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [latest, setLatest] = useState<Record<number, StatusUpdate>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const monitorsRef = useRef<Monitor[]>([]);

  const refresh = useCallback(async () => {
    try {
      const [m, i, o] = await Promise.all([getMonitors(), getIncidents(), getOverview()]);
      setMonitors(m);
      setIncidents(i);
      setOverview(o);
      setError("");
    } catch {
      setError("Could not load data. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, []);

  // Fallback polling. The WebSocket does the real-time work.
  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 60000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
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
        refresh();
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

  const openIncidents = incidents.filter((i) => i.status === "OPEN");

  if (loading) return <p className="text-gray-500">Loading...</p>;

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">Veytrix Dashboard</h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${live ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"
                }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${live ? "bg-green-500" : "bg-gray-400"}`} />
              {live ? "Live" : "Connecting..."}
            </span>
          </div>
          <p className="text-sm text-slate-500">Real-time API monitoring and incident management</p>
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

      <SummaryCards monitors={monitors} openIncidents={openIncidents} overview={overview} />

      {showForm && (
        <MonitorForm
          onCancel={() => setShowForm(false)}
          onCreated={() => {
            setShowForm(false);
            refresh();
          }}
        />
      )}

      <MonitorTable monitors={monitors} overview={overview} latest={latest}
        onToggle={toggle} onDelete={remove} />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <LatencyChart monitors={monitors} />
        </div>
        <IncidentTimeline incidents={incidents} />
      </div>
    </div>
  );
}