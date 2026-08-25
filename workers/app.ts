import type { BindingRegistry } from "@workers/shared/bindings";
import { getBindingRegistry } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { reconcileTransitionalJobPayments } from "@workers/shared/payment";
import { createRequestHandler, RouterContextProvider } from "react-router";
import { acceptRunAllJobTransitionEvent } from "~/lib/services/condition-analysis-events.server";
import { recoverStaleGuidelinePdfs } from "~/lib/services/report-pdf-recovery.server";
import { recoverRunAllDispatches } from "~/lib/services/run-all-orchestrator.server";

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

function normalizeUnknownError(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }

  if (typeof error === "string") {
    return {
      name: "Error",
      message: error,
    };
  }

  if (typeof error === "object" && error !== null) {
    try {
      return {
        name: "NonErrorThrown",
        message: JSON.stringify(error),
      };
    } catch {
      return {
        name: "NonErrorThrown",
        message: String(error),
      };
    }
  }

  return {
    name: "NonErrorThrown",
    message: String(error),
  };
}

export default {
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
      const failure = normalizeUnknownError(error);
      console.error("Unhandled app worker request error", failure);
      metrics.httpRequest({
        method: request.method,
        path: new URL(request.url).pathname,
        status: 500,
        durationMs: Date.now() - start,
        error: failure.message,
      });
      return Response.json({ code: "internal_server_error" }, { status: 500 });
    }
  },
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(
      recoverRunAllDispatches(env).catch((error) => {
        console.error(
          "Scheduled run-all dispatch recovery failed",
          normalizeUnknownError(error),
        );
      }),
    );
    ctx.waitUntil(
      reconcileTransitionalJobPayments(
        getWorkerDb(env),
        new Date(Date.now() - 5 * 60 * 1000),
      ).catch((error) => {
        console.error(
          "Scheduled payment reconciliation failed",
          normalizeUnknownError(error),
        );
      }),
    );
    ctx.waitUntil(
      recoverStaleGuidelinePdfs(env).catch((error) => {
        console.error(
          "Scheduled stale guideline PDF recovery failed",
          normalizeUnknownError(error),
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
