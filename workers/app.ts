import type { BindingRegistry } from "@workers/shared/bindings";
import { getBindingRegistry } from "@workers/shared/bindings";
import { resolveRequestId, resolveTraceId } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { reconcileTransitionalJobPayments } from "@workers/shared/payment";
import { withStagingMaintenance } from "@workers/shared/staging-maintenance";
import { createRequestHandler, RouterContextProvider } from "react-router";
import { createLogger } from "~/lib/observability/logger";
import { acceptRunAllJobTransitionEvent } from "~/lib/services/condition-analysis-events.server";
import { recoverDirectPaidAdmissions } from "~/lib/services/direct-paid-admission-recovery.server";
import { recoverStaleReportPdfs } from "~/lib/services/report-pdf-recovery.server";
import { recoverRunAllDispatches } from "~/lib/services/run-all-orchestrator.server";

const diagnostics = createLogger("app-worker");

declare module "react-router" {
  export interface RouterContextProvider {
    cloudflare: {
      env: Env;
      ctx: ExecutionContext;
      bindings: BindingRegistry;
    };
  }
}

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

const handlers = {
  async fetch(request, env, ctx) {
    const bindings = getBindingRegistry(env);
    const metrics = createMetricsDispatcher({
      dataset: bindings.metrics,
      scope: "app",
    });
    const start = Date.now();
    try {
      const context = new RouterContextProvider();
      const response = await requestHandler(
        request,
        Object.assign(context, {
          cloudflare: { env, ctx, bindings },
        }),
      );
      metrics.httpRequest({
        method: request.method,
        path: new URL(request.url).pathname,
        status: response.status,
        durationMs: Date.now() - start,
      });
      return response;
    } catch (error) {
      const requestId = resolveRequestId(request, crypto.randomUUID());
      diagnostics.error(
        "Unhandled app worker request error",
        {
          requestId,
          traceId: resolveTraceId(
            request,
            crypto.randomUUID().replaceAll("-", ""),
          ),
        },
        error,
      );
      metrics.httpRequest({
        method: request.method,
        path: new URL(request.url).pathname,
        status: 500,
        durationMs: Date.now() - start,
        error: "internal_server_error",
      });
      return Response.json({ code: "internal_server_error" }, { status: 500 });
    }
  },
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(
      recoverRunAllDispatches(env).catch((error) => {
        diagnostics.error(
          "Scheduled run-all dispatch recovery failed",
          undefined,
          error,
        );
      }),
    );
    ctx.waitUntil(
      recoverDirectPaidAdmissions(env).catch((error) => {
        diagnostics.error(
          "Direct payment admission recovery pending",
          undefined,
          error,
        );
      }),
    );
    ctx.waitUntil(
      reconcileTransitionalJobPayments(
        getWorkerDb(env),
        new Date(Date.now() - 5 * 60 * 1000),
      ).catch((error) => {
        diagnostics.error(
          "Scheduled payment reconciliation failed",
          undefined,
          error,
        );
      }),
    );
    ctx.waitUntil(
      recoverStaleReportPdfs(env).catch((error) => {
        diagnostics.error(
          "Scheduled stale report PDF recovery failed",
          undefined,
          error,
        );
      }),
    );
  },
  async queue(batch, env) {
    const metrics = createMetricsDispatcher({
      dataset: env.METRICS,
      scope: "app",
    });
    for (const message of batch.messages) {
      try {
        const outcome = await acceptRunAllJobTransitionEvent(env, message.body);
        metrics.record("analysis.orchestration.event", {
          dims: { outcome },
          values: { count: 1 },
        });
        message.ack();
      } catch (error) {
        metrics.record("analysis.orchestration.event", {
          dims: { outcome: "delivery_failed" },
          values: { count: 1 },
          error: error instanceof Error ? error.message : String(error),
        });
        message.retry();
      }
    }
  },
} satisfies ExportedHandler<Env>;

export default withStagingMaintenance("app", handlers);
