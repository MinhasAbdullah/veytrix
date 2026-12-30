import { CircleAlert, CircleCheck } from "lucide-react";
import type { Incident } from "../types";

// When the incident last changed: resolved time, or start time if still open
const activity = (i: Incident) => new Date(i.resolved_at ?? i.started_at).getTime();

export default function IncidentTimeline({ incidents }: { incidents: Incident[] }) {
  // Open incidents first, then the most recent activity
  const sorted = [...incidents].sort(
    (a, b) =>
      Number(b.status === "OPEN") - Number(a.status === "OPEN") || activity(b) - activity(a),
  );

  return (
    <div id="incidents" className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 font-semibold">Recent incidents</h2>
      {incidents.length === 0 ? (
        <p className="text-sm text-slate-500">No incidents. Everything is calm.</p>
      ) : (
        <ul className="space-y-4">
          {sorted.slice(0, 6).map((i) => {
            const open = i.status === "OPEN";
            const Icon = open ? CircleAlert : CircleCheck;
            return (
              <li key={i.id} className="flex gap-3 text-sm">
                <Icon size={18} className={`shrink-0 ${open ? "text-red-600" : "text-emerald-600"}`} />
                <div className="min-w-0">
                  <p className="font-medium">{i.monitor_name} {open ? "is down" : "recovered"}</p>
                  <p className="truncate text-xs text-slate-500">{i.last_error}</p>
                  <p className="text-xs text-slate-400">
                    {i.resolved_at
                      ? `Resolved ${new Date(i.resolved_at).toLocaleString()}`
                      : `Started ${new Date(i.started_at).toLocaleString()}`}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}