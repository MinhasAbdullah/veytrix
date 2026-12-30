import { useEffect, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getResults } from "../api/monitors";
import type { Monitor, ResultPoint } from "../types";

export default function LatencyChart({ monitors }: { monitors: Monitor[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<{ id: number; points: ResultPoint[] } | null>(null);
  const id = monitors.find((m) => m.id === selected)?.id ?? monitors[0]?.id;

  useEffect(() => {
    if (!id) return;
    let active = true; // ignore late replies after switching monitors
    const load = () =>
      getResults(id, 24)
        .then((points) => active && setResult({ id, points }))
        .catch(() => {});
    load();
    const timer = setInterval(load, 60000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [id]);

  const points = result && result.id === id ? result.points : [];
  const time = (t: unknown) =>
    new Date(String(t)).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-semibold">Response time (last 24h)</h2>
        <select aria-label="Monitor" value={id ?? ""} onChange={(e) => setSelected(Number(e.target.value))}
          className="rounded-md border border-slate-200 px-2 py-1 text-sm">
          {monitors.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      {/* Takes all the remaining card height, at least 256px */}
      <div className="relative min-h-64 flex-1">
        <div className="absolute inset-0">
          {points.length === 0 ? (
            <p className="flex h-full items-center justify-center text-sm text-slate-500">No data yet</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={points}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="t" tickFormatter={time} fontSize={12} minTickGap={40} />
                <YAxis unit=" ms" fontSize={12} width={70} />
                <Tooltip labelFormatter={time} />
                <Area type="monotone" dataKey="response_time_ms" name="Response (ms)"
                  stroke="#2563eb" fill="#dbeafe" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}