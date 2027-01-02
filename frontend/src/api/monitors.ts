import { api } from "./client";
import type { Incident, Monitor, ResultPoint, Stats, Overview } from "../types";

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

export const getMonitor = (id: number) =>
  api.get<Monitor>(`/api/monitors/${id}/`).then((r) => normalize(r.data));

export const getStats = (id: number, hours: number) =>
  api.get<Stats>(`/api/monitors/${id}/stats/`, { params: { hours } }).then((r) => r.data);

export const getResults = (id: number, hours: number) =>
  api.get<ResultPoint[]>(`/api/monitors/${id}/results/`, { params: { hours } }).then((r) => r.data);

export const getMonitorIncidents = (id: number) =>
  api.get<Incident[]>(`/api/monitors/${id}/incidents/`).then((r) => r.data);

export const updateMonitor = (id: number, payload: Partial<MonitorInput>) =>
  api.patch<Monitor>(`/api/monitors/${id}/`, payload).then((r) => r.data);

export const getOverview = () =>
  api.get<Overview>("/api/monitors/overview/").then((r) => r.data);