import { problemResponse } from "./http";
import type { WorkerContext } from "./context";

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

export function createErrorMiddleware<RuntimeEnv extends Env>(): Middleware<RuntimeEnv> {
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
>(): Middleware<RuntimeEnv> {
  return async (context, next) => {
    const start = Date.now();
    const response = await next();
    const durationMs = Date.now() - start;
    context.logger.debug("Request completed", {
      durationMs,
      status: response.status,
      method: context.request.method,
      path: new URL(context.request.url).pathname,
    });
    return response;
  };
}
