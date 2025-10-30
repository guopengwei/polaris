import { type BindingRegistry, getBindingRegistry } from "./bindings";
import { createLogger, type LogMeta, type WorkerLogger } from "./logger";

export interface WorkerContext<Env> {
  readonly request: Request;
  readonly env: Env;
  readonly execution: ExecutionContext;
  readonly bindings: BindingRegistry;
  readonly requestId: string;
  readonly traceId: string;
  readonly logger: WorkerLogger;
  readonly timestamp: number;
  now(): number;
  withMeta(meta: LogMeta): WorkerLogger;
}

function extractTraceId(request: Request, fallback: string): string {
  const traceParent = request.headers.get("traceparent");
  if (traceParent) {
    const parts = traceParent.split("-");
    if (parts.length >= 2 && parts[1]) {
      return parts[1];
    }
  }
  const traceId =
    request.headers.get("x-trace-id") ?? request.headers.get("trace-id");
  return traceId ?? fallback;
}

export function createWorkerContext<RuntimeEnv extends Env>(
  worker: string,
  request: Request,
  env: RuntimeEnv,
  execution: ExecutionContext,
): WorkerContext<RuntimeEnv> {
  const requestId =
    request.headers.get("cf-ray") ??
    request.headers.get("x-request-id") ??
    crypto.randomUUID();
  const traceId = extractTraceId(request, requestId);
  const timestamp = Date.now();

  const bindings = getBindingRegistry(env);
  const baseLogger = createLogger(worker, { requestId, traceId });

  return Object.freeze({
    request,
    env,
    execution,
    bindings,
    requestId,
    traceId,
    timestamp,
    logger: baseLogger,
    now() {
      return Date.now();
    },
    withMeta(meta: LogMeta) {
      return baseLogger.child(meta);
    },
  });
}
