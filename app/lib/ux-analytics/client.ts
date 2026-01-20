import type { UxEventName, UxFeedbackPage, UxFeedbackReason } from "./schema";

type SendOptions = {
  keepalive?: boolean;
};

async function postJson(path: string, payload: unknown, options?: SendOptions) {
  if (typeof window === "undefined") return;

  try {
    await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      // Allows navigation away without aborting the request (best effort).
      keepalive: options?.keepalive ?? true,
    });
  } catch {
    // Best-effort only; UX should not depend on analytics.
  }
}

export function trackUxEvent(event: UxEventName) {
  return postJson("/api/ux/events", { event, ts: Date.now() });
}

export function submitUxFeedback(args: {
  page: UxFeedbackPage;
  helpful: boolean;
  reason?: UxFeedbackReason;
}) {
  return postJson("/api/ux/feedback", { ...args, ts: Date.now() });
}
