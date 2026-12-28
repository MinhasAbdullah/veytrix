import { api } from "./client";
import type { Incident, Monitor } from "../types";

export interface MonitorInput {
  name: string;
  url: string;
  interval_seconds: number;
  timeout_seconds: number;
  alert_email: string;
  discord_webhook_url: string;
}

const normalize = (m: Monitor): Monitor => ({
  ...m,
  current_status: m.current_status.toUpperCase() as Monitor["current_status"],
});

export const getMonitors = () =>
  api.get<Monitor[]>("/api/monitors/").then((r) => r.data.map(normalize));

export const createMonitor = (payload: MonitorInput) =>
  api.post<Monitor>("/api/monitors/", payload).then((r) => r.data);

export const pauseMonitor = (id: number) => api.post(`/api/monitors/${id}/pause/`);
export const resumeMonitor = (id: number) => api.post(`/api/monitors/${id}/resume/`);
export const deleteMonitor = (id: number) => api.delete(`/api/monitors/${id}/`);

export const getIncidents = () =>
  api.get<Incident[]>("/api/incidents/").then((r) => r.data);