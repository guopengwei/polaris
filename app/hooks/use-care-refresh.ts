import { useEffect, useState } from "react";
import { useRevalidator } from "react-router";
import { sessionChanged } from "~/lib/v2/session-view";
export function useCareRefresh(
  id?: string,
  pending = false,
  refreshAfter?: number,
) {
  const { revalidate } = useRevalidator();
  const [last, setLast] = useState("");
  useEffect(() => {
    if (refreshAfter === undefined) return;
    // A single browser timeout cannot span more than about 24 days.
    let timer: ReturnType<typeof setTimeout>;
    function schedule(delay: number) {
      const interval = Math.min(delay, 2_147_483_647);
      timer = setTimeout(() => {
        if (delay > interval) schedule(delay - interval);
        else if (!document.hidden && navigator.onLine)
          void revalidate().then(() =>
            setLast(new Date().toLocaleTimeString()),
          );
      }, interval);
    }
    schedule(refreshAfter);
    return () => clearTimeout(timer);
  }, [refreshAfter, revalidate]);
  useEffect(() => {
    let end = false;
    let socket: WebSocket | undefined;
    let reconnect: ReturnType<typeof setTimeout>;
    let delay = 1000;
    const refresh = () => {
      if (navigator.onLine && !document.hidden && !end)
        void revalidate().then(() => setLast(new Date().toLocaleTimeString()));
    };
    // A denied handshake has no WebSocket close code. Check the protected
    // HTTP route before retrying so revoked content leaves the screen even
    // when removal happened between SSR and the first upgrade.
    let checking = false;
    const checkAccess = async () => {
      if (end || !id || checking || !navigator.onLine) return;
      checking = true;
      try {
        const response = await fetch(`/api/cases/${id}/access`, {
          cache: "no-store",
          signal: AbortSignal.timeout(5000),
        });
        if (end) return;
        if (
          response.status === 401 ||
          response.status === 404 ||
          response.status === 403
        ) {
          end = true;
          clearTimeout(reconnect);
          location.replace(response.status === 401 ? sessionChanged : "/inbox");
        }
      } catch {
        // Connectivity failure is inconclusive. Retain local urgent help.
      } finally {
        checking = false;
      }
    };
    const connect = () => {
      if (end || !id || !window.WebSocket) return;
      const url = new URL(`/api/cases/${id}/ws`, location.href);
      url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
      socket = new WebSocket(url);
      socket.onopen = () => {
        delay = 1000;
        refresh();
      };
      socket.onmessage = refresh;
      socket.onclose = (event) => {
        if (end) return;
        if (event.code === 4003 || event.code === 4001) {
          location.replace(event.code === 4001 ? sessionChanged : "/inbox");
          return;
        }
        void checkAccess();
        reconnect = setTimeout(connect, delay);
        delay = Math.min(delay * 2, 30000);
      };
    };
    setLast(new Date().toLocaleTimeString());
    connect();
    const timer = setInterval(() => {
      if (pending || socket?.readyState !== 1) refresh();
    }, 15000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      end = true;
      clearTimeout(reconnect);
      clearInterval(timer);
      socket?.close();
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [id, revalidate, pending]);
  return {
    last,
    refresh: async () => {
      await revalidate();
      setLast(new Date().toLocaleTimeString());
    },
  };
}
