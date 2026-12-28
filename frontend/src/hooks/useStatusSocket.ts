import { useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import type { StatusUpdate } from "../types";

export function useStatusSocket(onUpdate: (u: StatusUpdate) => void) {
  const [connected, setConnected] = useState(false);
  const handler = useRef(onUpdate);

  // Always call the latest version of the handler
  useEffect(() => {
    handler.current = onUpdate;
  });

  useEffect(() => {
    let ws: WebSocket | null = null;
    let timer: number | undefined;
    let stopped = false;
    let attempt = 0;

    const connect = async () => {
      // A normal API call refreshes an expired access token through the axios interceptor
      try {
        await api.get("/api/auth/me/");
      } catch {
        // the interceptor logs the user out if the refresh token is also invalid
      }
      if (stopped) return;

      const token = localStorage.getItem("access");
      if (!token) return;

      ws = new WebSocket(`${import.meta.env.VITE_WS_URL}/ws/status/?token=${token}`);

      ws.onopen = () => {
        attempt = 0;
        setConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          handler.current(JSON.parse(event.data) as StatusUpdate);
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (stopped) return;
        const delay = Math.min(1000 * 2 ** attempt, 30000); // 1s, 2s, 4s ... max 30s
        attempt += 1;
        timer = window.setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      stopped = true;
      window.clearTimeout(timer);
      ws?.close();
    };
  }, []);

  return connected;
}