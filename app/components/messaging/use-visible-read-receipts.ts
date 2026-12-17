import { useEffect, useEffectEvent } from "react";

export function useVisibleReadReceipts({
  root,
  threadId,
  messageIds,
  onAcknowledged,
}: {
  root: React.RefObject<HTMLElement | null>;
  threadId: string | null;
  messageIds: readonly string[];
  onAcknowledged?: () => void;
}) {
  const notify = useEffectEvent(() => onAcknowledged?.());
  useEffect(() => {
    const container = root.current;
    if (
      !threadId ||
      !container ||
      messageIds.length === 0 ||
      typeof IntersectionObserver === "undefined"
    )
      return;

    const authorizedIds = new Set(messageIds);
    const visible = new Map<string, number>();
    const acknowledged = new Set<string>();
    const pending = new Set<string>();
    const controller = new AbortController();
    const dwell = 180;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let sending = false;
    let failures = 0;

    function schedule(delay = dwell) {
      if (timer !== undefined) clearTimeout(timer);
      if (
        !controller.signal.aborted &&
        document.visibilityState === "visible" &&
        visible.size
      )
        timer = setTimeout(() => void flush(), delay);
    }

    async function flush() {
      if (
        controller.signal.aborted ||
        document.visibilityState !== "visible" ||
        sending
      )
        return;
      const now = performance.now();
      const ready = Array.from(visible)
        .filter(
          ([id, since]) =>
            now - since >= dwell && !acknowledged.has(id) && !pending.has(id),
        )
        .slice(0, 75);
      if (!ready.length) {
        if (Array.from(visible.keys()).some((id) => !acknowledged.has(id)))
          schedule();
        return;
      }
      sending = true;
      const body = new URLSearchParams({
        action: "mark-read",
        threadId: threadId ?? "",
      });
      for (const [id] of ready) {
        body.append("messageId", id);
        pending.add(id);
      }
      try {
        const response = await fetch("/api/messages", {
          method: "POST",
          body,
          signal: controller.signal,
        });
        if (!response.ok || response.redirected)
          throw new Error("read receipt rejected");
        const receipt = (await response.json()) as {
          success?: boolean;
          markedCount?: number;
        };
        if (!receipt.success) throw new Error("read receipt invalid");
        for (const [id] of ready) acknowledged.add(id);
        failures = 0;
        if (!controller.signal.aborted && receipt.markedCount) notify();
      } catch {
        failures += 1;
      } finally {
        for (const [id] of ready) pending.delete(id);
        sending = false;
        if (
          failures < 2 &&
          Array.from(visible.keys()).some((id) => !acknowledged.has(id))
        )
          schedule(failures ? 5000 : dwell);
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (document.visibilityState !== "visible") return;
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.readReceiptId;
          if (!id || !authorizedIds.has(id)) continue;
          if (entry.isIntersecting && entry.intersectionRatio > 0) {
            if (!visible.has(id)) visible.set(id, performance.now());
          } else {
            visible.delete(id);
          }
        }
        if (Array.from(visible.keys()).some((id) => !acknowledged.has(id)))
          schedule();
      },
      { root: container, threshold: 0 },
    );
    const rows = container.querySelectorAll("[data-read-receipt-id]");
    function observeForeground() {
      visible.clear();
      observer.disconnect();
      if (document.visibilityState === "visible") {
        for (const row of rows) observer.observe(row);
      }
    }
    observeForeground();
    document.addEventListener("visibilitychange", observeForeground);
    return () => {
      controller.abort();
      if (timer !== undefined) clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", observeForeground);
    };
  }, [messageIds, root, threadId]);
}
