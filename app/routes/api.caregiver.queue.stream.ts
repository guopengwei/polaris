import type { LoaderFunctionArgs } from "react-router";
import { QUEUE_STREAM_HEARTBEAT_INTERVAL_MS } from "~/lib/constants/support-workspace";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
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

    // Create SSE stream
    const stream = new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();

        // Send initial connection message
        const initMessage = `data: ${JSON.stringify({ type: "connected", ts: Date.now() })}\n\n`;
        controller.enqueue(encoder.encode(initMessage));

        // Set up heartbeat to keep connection alive
        const heartbeatInterval = setInterval(() => {
          try {
            const heartbeat = `data: ${JSON.stringify({ type: "heartbeat", ts: Date.now() })}\n\n`;
            controller.enqueue(encoder.encode(heartbeat));
          } catch (error) {
            clearInterval(heartbeatInterval);
            reportError("support_queue_stream_heartbeat_failed", error, {
              userId: user.id,
            });
          }
        }, QUEUE_STREAM_HEARTBEAT_INTERVAL_MS);

        // Note: In a real implementation, you would:
        // 1. Subscribe to a pub/sub system (e.g., Cloudflare Durable Objects, Pub/Sub)
        // 2. Listen for queue update events
        // 3. Send updates when queue changes
        //
        // Example:
        // const unsubscribe = queueUpdates.subscribe(user.id, (update) => {
        //   const message = `data: ${JSON.stringify(update)}\n\n`;
        //   controller.enqueue(encoder.encode(message));
        // });

        // Clean up on close
        request.signal.addEventListener("abort", () => {
          clearInterval(heartbeatInterval);
          // unsubscribe(); // Unsubscribe from queue updates
          controller.close();
        });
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

/**
 * TODO: Implement proper pub/sub for queue updates
 *
 * Options for Cloudflare Workers:
 * 1. Durable Objects - Maintain active connections and broadcast updates
 * 2. Cloudflare Pub/Sub - When available
 * 3. Polling fallback - Client polls queue API if SSE not supported
 *
 * For now, this returns a heartbeat stream. Real updates should be
 * triggered by:
 * - New messages
 * - New documents
 * - Task updates
 * - Attention event changes
 */
