import type { LoaderFunctionArgs } from "react-router";
import { isAdminRole, isCaregiverRole } from "~/lib/constants/roles";
import {
  QUEUE_STREAM_HEARTBEAT_INTERVAL_MS,
  QUEUE_STREAM_POLL_INTERVAL_MS,
} from "~/lib/constants/support-workspace";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { readSupportQueueStreamState } from "~/lib/services/support-queue-stream.server";
import { reportError } from "~/lib/utils/error-reporting.server";
import { getCurrentUser } from "~/middlewares/auth-guard";

/**
 * Server-Sent Events (SSE) endpoint for real-time queue updates
 * Clients connect via EventSource to receive live updates when queue changes
 */
export async function loader({ request }: LoaderFunctionArgs) {
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  try {
    // Authenticate user
    const user = await getCurrentUser(request.headers);
    if (!user) {
      return new Response(uiCopy.common.messages.unauthorized, {
        status: 401,
      });
    }
    if (!isCaregiverRole(user.role) && !isAdminRole(user.role)) {
      return new Response(uiCopy.common.messages.forbidden, { status: 403 });
    }

    // Create SSE stream
    const stream = new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();

        let closed = false;
        let pollInFlight = false;
        let lastCursor: string | null = null;
        let lastDegradedNotice = Number.NEGATIVE_INFINITY;

        const enqueue = (payload: Record<string, unknown>) => {
          if (closed) {
            return false;
          }

          try {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify(payload)}\n\n`),
            );
            return true;
          } catch (error) {
            reportError("support_queue_stream_enqueue_failed", error, {
              userId: user.id,
            });
            return false;
          }
        };

        const closeStream = () => {
          if (closed) {
            return;
          }
          closed = true;
          clearInterval(heartbeatInterval);
          clearInterval(pollInterval);
          controller.close();
        };

        const showDegraded = () => {
          const now = Date.now();
          if (now - lastDegradedNotice < 30_000) return;
          lastDegradedNotice = now;
          if (!enqueue({ type: "queue:degraded", ts: now })) closeStream();
        };

        const initialize = async () => {
          try {
            const initialState = await readSupportQueueStreamState(user.id);
            lastCursor = initialState.cursor;
          } catch (error) {
            reportError("support_queue_stream_state_init_failed", error, {
              userId: user.id,
            });
            showDegraded();
            return;
          }

          if (!enqueue({ type: "connected", ts: Date.now() })) {
            closeStream();
          }
        };

        const heartbeatInterval = setInterval(() => {
          if (!enqueue({ type: "heartbeat", ts: Date.now() })) {
            closeStream();
          }
        }, QUEUE_STREAM_HEARTBEAT_INTERVAL_MS);

        const pollInterval = setInterval(async () => {
          if (closed || pollInFlight) {
            return;
          }

          pollInFlight = true;
          try {
            const nextState = await readSupportQueueStreamState(user.id);
            if (nextState.cursor !== lastCursor) {
              lastCursor = nextState.cursor;
              if (
                !enqueue({
                  type: "queue:update",
                  ts: Date.now(),
                  cursor: nextState.cursor,
                })
              ) {
                closeStream();
              }
            }
          } catch (error) {
            reportError("support_queue_stream_poll_failed", error, {
              userId: user.id,
            });
            showDegraded();
          } finally {
            pollInFlight = false;
          }
        }, QUEUE_STREAM_POLL_INTERVAL_MS);

        request.signal.addEventListener("abort", closeStream, { once: true });
        void initialize();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    reportError("support_queue_stream_failed", error, {
      url: request.url,
    });
    return new Response(uiCopy.common.messages.internalServerError, {
      status: 500,
    });
  }
}
