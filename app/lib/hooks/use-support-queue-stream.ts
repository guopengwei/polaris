import { useEffect, useRef } from "react";
import { createLogger } from "~/lib/observability/logger";

const logger = /* @__PURE__ */ createLogger("hooks.use-support-queue-stream");

export function useSupportQueueStream(actorId: string, onUpdate: () => void) {
  const update = useRef(onUpdate);
  useEffect(() => {
    update.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    if (!actorId || typeof EventSource === "undefined") return;
    const stream = new EventSource("/api/caregiver/queue/stream");
    let lastUpdate = Number.NEGATIVE_INFINITY;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let reconnecting = false;
    function refresh() {
      timer = undefined;
      lastUpdate = Date.now();
      update.current();
    }
    function schedule() {
      if (timer !== undefined) return;
      if (Date.now() - lastUpdate > 1500) refresh();
      else timer = setTimeout(refresh, 800);
    }
    stream.onmessage = ({ data }) => {
      try {
        const type = JSON.parse(data)?.type;
        if (type === "queue:update" || type === "queue:degraded") schedule();
      } catch {
        logger.warn("support_queue_stream_parse_failed");
      }
    };
    stream.onerror = () => {
      reconnecting = stream.readyState === EventSource.CONNECTING;
      if (!reconnecting && timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
    };
    stream.onopen = () => {
      if (reconnecting) schedule();
      reconnecting = false;
    };
    return () => {
      clearTimeout(timer);
      stream.onmessage = null;
      stream.onerror = null;
      stream.onopen = null;
      stream.close();
    };
  }, [actorId]);
}
