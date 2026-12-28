import { useState, type FormEvent } from "react";
import axios from "axios";
import { createMonitor, updateMonitor, type MonitorInput } from "../api/monitors";
import type { Monitor } from "../types";

interface Props {
  monitor?: Monitor; // present = edit mode
  onCreated: () => void; // called after a successful save (add or edit)
  onCancel: () => void;
}

const input =
  "w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500";

export default function MonitorForm({ monitor, onCreated, onCancel }: Props) {
  const editing = Boolean(monitor);

  const [name, setName] = useState(monitor?.name ?? "");
  const [url, setUrl] = useState(monitor?.url ?? "https://");
  const [interval, setIntervalSec] = useState(monitor?.interval_seconds ?? 60);
  const [timeout, setTimeoutSec] = useState(monitor?.timeout_seconds ?? 10);
  const [email, setEmail] = useState(monitor?.alert_email ?? "");
  const [webhook, setWebhook] = useState(monitor?.discord_webhook_url ?? "");
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors([]);
    setSaving(true);

    const values: MonitorInput = {
      name,
      url,
      interval_seconds: interval,
      timeout_seconds: timeout,
      alert_email: email,
      discord_webhook_url: webhook,
    };

    try {
      if (monitor) {
        const changed: Partial<MonitorInput> = {};
        (Object.keys(values) as (keyof MonitorInput)[]).forEach((key) => {
          if (values[key] !== monitor[key]) {
            (changed as Record<string, string | number>)[key] = values[key];
          }
        });
        if (Object.keys(changed).length > 0) await updateMonitor(monitor.id, changed);
      } else {
        await createMonitor(values);
      }
      onCreated();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        const data = err.response.data as Record<string, string[] | string>;
        setErrors(
          Object.entries(data).map(
            ([field, msg]) => `${field}: ${Array.isArray(msg) ? msg.join(" ") : msg}`,
          ),
        );
      } else {
        setErrors(["Something went wrong. Try again."]);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
      <h2 className="font-medium text-gray-900">{editing ? "Edit monitor" : "Add monitor"}</h2>

      {errors.length > 0 && (
        <ul className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2 space-y-1">
          {errors.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="m-name" className="block text-sm text-gray-600 mb-1">Name</label>
          <input id="m-name" required value={name} onChange={(e) => setName(e.target.value)} className={input} />
        </div>
        <div>
          <label htmlFor="m-url" className="block text-sm text-gray-600 mb-1">URL</label>
          <input id="m-url" required type="url" value={url} onChange={(e) => setUrl(e.target.value)} className={input} />
        </div>
        <div>
          <label htmlFor="m-int" className="block text-sm text-gray-600 mb-1">Check every (seconds, min 30)</label>
          <input id="m-int" type="number" min={30} value={interval} onChange={(e) => setIntervalSec(Number(e.target.value))} className={input} />
        </div>
        <div>
          <label htmlFor="m-to" className="block text-sm text-gray-600 mb-1">Timeout (1 to 30 seconds)</label>
          <input id="m-to" type="number" min={1} max={30} value={timeout} onChange={(e) => setTimeoutSec(Number(e.target.value))} className={input} />
        </div>
        <div>
          <label htmlFor="m-email" className="block text-sm text-gray-600 mb-1">Alert email (optional)</label>
          <input id="m-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        </div>
        <div>
          <label htmlFor="m-hook" className="block text-sm text-gray-600 mb-1">Discord webhook (optional)</label>
          <input id="m-hook" type="url" value={webhook} onChange={(e) => setWebhook(e.target.value)} className={input} />
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="bg-indigo-600 text-white rounded-md px-4 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-60"
        >
          {saving ? "Saving..." : editing ? "Save changes" : "Save monitor"}
        </button>
        <button type="button" onClick={onCancel} className="border border-gray-300 rounded-md px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
          Cancel
        </button>
      </div>
    </form>
  );
}