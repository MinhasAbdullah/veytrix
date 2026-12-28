import type { Monitor } from "../types";

export default function StatusBadge({ monitor }: { monitor: Monitor }) {
  let label: string = monitor.current_status;
  let style = "bg-gray-100 text-gray-600";
  let dot = "bg-gray-400";

  if (monitor.is_paused) {
    label = "PAUSED";
  } else if (monitor.current_status === "UP") {
    style = "bg-green-50 text-green-700";
    dot = "bg-green-500";
  } else if (monitor.current_status === "DOWN") {
    style = "bg-red-50 text-red-700";
    dot = "bg-red-500";
  }

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ${style}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}