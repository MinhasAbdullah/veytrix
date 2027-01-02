export interface User {
  id: number;
  email: string;
  date_joined: string;
}

export interface Monitor {
  id: number;
  name: string;
  url: string;
  interval_seconds: number;
  timeout_seconds: number;
  is_paused: boolean;
  current_status: "UP" | "DOWN" | "UNKNOWN";
  consecutive_failures: number;
  alert_email: string;
  discord_webhook_url: string;
  created_at: string;
}

export interface Incident {
  id: number;
  monitor_id: number;
  monitor_name: string;
  status: "OPEN" | "RESOLVED";
  started_at: string;
  resolved_at: string | null;
  duration_seconds: number | null;
  last_error: string;
}

export interface Stats {
  monitor_id: number;
  period_hours: number;
  total_checks: number;
  failed_checks: number;
  uptime_percent: number | null;
  avg_response_time_ms: number | null;
  min_response_time_ms: number | null;
  max_response_time_ms: number | null;
}

export interface StatusUpdate {
  monitor_id: number;
  status: "UP" | "DOWN" | "UNKNOWN";
  is_success: boolean;
  status_code: number | null;
  response_time_ms: number | null;
  error: string;
  consecutive_failures: number;
}

export interface ResultPoint {
  t: string;
  response_time_ms: number | null;
  is_success: boolean;
}

export interface CheckPoint {
  response_time_ms: number | null;
  is_success: boolean;
  status_code: number | null;
  error_message: string;
}

export interface Overview {
  uptime_percent: number | null;
  avg_ms: number | null;
  min_ms: number | null;
  max_ms: number | null;
  monitors: {
    id: number;
    uptime_percent: number | null;
    latest: CheckPoint | null;
    sparkline: CheckPoint[];
  }[];
}