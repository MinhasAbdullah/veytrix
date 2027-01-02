import type { ReactNode } from "react";
import { Bell, Clock, Siren, TrendingUp, TriangleAlert } from "lucide-react";
import type { Incident, Monitor, Overview } from "../types";

function Card({ title, icon, value, note, tone = "" }: {
  title: string; icon: ReactNode; value: string; note: string; tone?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between text-slate-600">
        <p className="text-sm">{title}</p>
        {icon}
      </div>
      <p className={`mt-2 text-3xl font-bold ${tone}`}>{value}</p>
      <p className="mt-1 text-xs text-slate-500">{note}</p>
    </div>
  );
}

export default function SummaryCards({ monitors, openIncidents, overview }: {
  monitors: Monitor[]; openIncidents: Incident[]; overview: Overview | null;
}) {
  const active = monitors.filter((m) => !m.is_paused).length;
  const open = openIncidents.length;
  const uptime = overview?.uptime_percent;
  const avg = overview?.avg_ms;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card title="Monitors active" icon={<Bell size={18} />}
          value={`${active} / ${monitors.length}`} note={`${monitors.length - active} paused`} />
        <Card title="System uptime" icon={<TrendingUp size={18} />} tone="text-emerald-600"
          value={uptime == null ? "-" : `${uptime}%`} note="Last 24 hours" />
        <Card title="Average latency" icon={<Clock size={18} />}
          value={avg == null ? "-" : `${avg} ms`}
          note={avg == null ? "No data yet" : `${overview?.min_ms} ms min, ${overview?.max_ms} ms max`} />
        <Card title="Active incidents" icon={<Siren size={18} />}
          tone={open ? "text-red-600" : "text-emerald-600"}
          value={String(open)} note={open ? openIncidents[0].monitor_name : "All clear"} />
      </div>

      {openIncidents.map((i) => (
        <div key={i.id} className="flex items-center gap-4 rounded-xl border border-red-300 bg-red-50 px-6 py-4 text-red-700">
          <TriangleAlert className="shrink-0" />
          <div>
            <p className="font-semibold">Incident: {i.monitor_name} is down</p>
            <p className="text-sm">
              {i.last_error}, down since {new Date(i.started_at).toLocaleTimeString()}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}