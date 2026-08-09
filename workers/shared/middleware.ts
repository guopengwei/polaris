import type { WorkerContext } from "./context";
import { isHttpError } from "./errors";
import { problemResponse } from "./http";
import {
  createMetricsDispatcher,
  type MetricScope,
  type MetricsDispatcher,
} from "./metrics";

export type Middleware<RuntimeEnv extends Env> = (
  context: WorkerContext<RuntimeEnv>,
  next: () => Promise<Response>,
) => Promise<Response>;

export type Handler<RuntimeEnv extends Env> = (
  context: WorkerContext<RuntimeEnv>,
) => Promise<Response>;

export function composeMiddleware<RuntimeEnv extends Env>(
  handler: Handler<RuntimeEnv>,
  middlewares: readonly Middleware<RuntimeEnv>[] = [],
): Handler<RuntimeEnv> {
  return middlewares.reduceRight<Handler<RuntimeEnv>>((next, middleware) => {
    return async (context) => middleware(context, () => next(context));
  }, handler);
}

export function createErrorMiddleware<
  RuntimeEnv extends Env,
>(): Middleware<RuntimeEnv> {
  return async (context, next) => {
    try {
      return await next();
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      context.logger.error("Request failed", {
        error: failure.message,
        stack: failure.stack,
        requestId: context.requestId,
      });
      return problemResponse(failure, context.request);
    }
  };
}

export function createRequestMetricsMiddleware<
  RuntimeEnv extends Env,
>(options?: { scope?: MetricScope }): Middleware<RuntimeEnv> {
  return async (context, next) => {
    const start = Date.now();
    let metrics: MetricsDispatcher | undefined;
    const write = () => {
      if (!metrics) {
        metrics = createMetricsDispatcher({
          dataset: context.bindings.metrics,
          scope: options?.scope ?? "unknown",
          logger: context.logger,
        });
      }
      return metrics;
    };
    try {
      const response = await next();
      const durationMs = Date.now() - start;
      const path = new URL(context.request.url).pathname;
      context.logger.debug("Request completed", {
        durationMs,
        status: response.status,
        method: context.request.method,
        path,
      });
      write().httpRequest({
        method: context.request.method,
        path,
        status: response.status,
        durationMs,
        requestId: context.requestId,
        traceId: context.traceId,
      });
      return response;
    } catch (error) {
      const durationMs = Date.now() - start;
      const failure = error instanceof Error ? error : new Error(String(error));
      const path = new URL(context.request.url).pathname;
      context.logger.debug("Request failed", {
        durationMs,
        method: context.request.method,
        path,
        error: failure.message,
      });
      write().httpRequest({
        method: context.request.method,
        path,
        status: isHttpError(error) ? error.status : 500,
        durationMs,
        requestId: context.requestId,
        traceId: context.traceId,
        error: failure.message,
      });
      throw error;
    }
  };
}
