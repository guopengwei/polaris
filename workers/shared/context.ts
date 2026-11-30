import {
  createLogger,
  type Logger,
  type LogMeta,
} from "~/lib/observability/logger";
import { type BindingRegistry, getBindingRegistry } from "./bindings";
import type { LlmJobWriteGuard } from "./llm-jobs/types";

export interface WorkerContext<Env> {
  readonly executionGuard?: LlmJobWriteGuard | null;
  readonly request: Request;
  readonly env: Env;
  readonly execution: ExecutionContext;
  readonly bindings: BindingRegistry;
  readonly requestId: string;
  readonly traceId: string;
  readonly logger: Logger;
  readonly timestamp: number;
  now(): number;
  withMeta(meta: LogMeta): Logger;
}

const TRACE_ID_PATTERN = /^[0-9a-f]{32}$/i;
const TRACE_PARENT_PATTERN =
  /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/i;
const CF_RAY_PATTERN = /^[0-9a-f]{16,32}(?:-[a-z0-9]{3})?$/i;

function isNonZeroHex(value: string): boolean {
  return !/^0+$/.test(value);
}

export function resolveTraceId(request: Request, fallback: string): string {
  const traceParent = request.headers.get("traceparent");
  if (traceParent) {
    const match = TRACE_PARENT_PATTERN.exec(traceParent.trim());
    if (
      match &&
      match[1]?.toLowerCase() !== "ff" &&
      match[2] &&
      isNonZeroHex(match[2]) &&
      match[3] &&
      isNonZeroHex(match[3])
    ) {
      return match[2].toLowerCase();
    }
  }

  for (const header of ["x-trace-id", "trace-id"]) {
    const candidate = request.headers.get(header)?.trim();
    if (
      candidate &&
      TRACE_ID_PATTERN.test(candidate) &&
      isNonZeroHex(candidate)
    ) {
      return candidate.toLowerCase();
    }
  }

  return fallback;
}

export function resolveRequestId(request: Request, fallback: string): string {
  const cfRay = request.headers.get("cf-ray")?.trim();
  return cfRay && CF_RAY_PATTERN.test(cfRay) ? cfRay : fallback;
}

export function createWorkerContext<RuntimeEnv extends Env>(
  worker: string,
  request: Request,
  env: RuntimeEnv,
  execution: ExecutionContext,
): WorkerContext<RuntimeEnv> {
  const requestId = resolveRequestId(request, crypto.randomUUID());
  const traceId = resolveTraceId(
    request,
    crypto.randomUUID().replaceAll("-", ""),
  );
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
