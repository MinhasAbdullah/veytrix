import { useCallback, useEffect, useState } from "react";
import { getIncidents, getMonitors, getOverview } from "../api/monitors";
import type { Incident, Monitor, Overview, StatusUpdate } from "../types";
import { useStatusSocket } from "./useStatusSocket";

// Data shared by the Monitors and Incidents pages
export function useMonitorData() {
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [latest, setLatest] = useState<Record<number, StatusUpdate>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 60000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [refresh]);

  const handleUpdate = useCallback(
    (u: StatusUpdate) => {
      setLatest((prev) => ({ ...prev, [u.monitor_id]: u }));
      const status = u.status.toUpperCase() as Monitor["current_status"];
      const known = monitors.find((m) => m.id === u.monitor_id);
      if (!known || known.current_status !== status) refresh();
    },
    [monitors, refresh],
  );

  useStatusSocket(handleUpdate);

  return { monitors, incidents, overview, latest, loading, error, refresh };
}