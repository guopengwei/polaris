import { env as cloudflareModuleEnv } from "cloudflare:workers";
import { createMetricsDispatcher, type MetricsDispatcher } from "./metrics";

export type SendEmailAddress = string | EmailAddress;

export type SendEmailAttachment = EmailAttachment;

export type SendEmailMessageBuilder = {
  from: SendEmailAddress;
  to: string | string[];
  subject: string;
  replyTo?: SendEmailAddress;
  cc?: string | string[];
  bcc?: string | string[];
  headers?: Record<string, string>;
  text?: string;
  html?: string;
  attachments?: SendEmailAttachment[];
};

export type SendEmailResult = EmailSendResult;

export type SendEmailBinding = {
  send(message: EmailMessage): Promise<SendEmailResult>;
  send(builder: SendEmailMessageBuilder): Promise<SendEmailResult>;
};

type WorkerEnv = Cloudflare.Env & {
  APP_KV: KVNamespace;
  DB: D1Database;
  EMAIL?: SendEmailBinding;
  EMAIL_SENDER_ADDRESS?: string;
  EMAIL_SENDER_NAME?: string;
  R2: R2Bucket;
  APP_BASE_URL?: string;
  API_AUTH_TOKEN?: string;
  ANALYTICS_ACCOUNT_ID?: string;
  ANALYTICS_API_TOKEN?: string;
  BETTER_AUTH_SECRET?: string;
  COST_ALERT_THRESHOLD_USD?: string;
  COST_RATE_D1_PER_MILLION_QUERIES?: string;
  COST_RATE_GEMINI_PER_1K_TOKENS?: string;
  COST_RATE_R2_PER_MILLION_OPERATIONS?: string;
  COST_RATE_WORKER_PER_MILLION_REQUESTS?: string;
  COST_WINDOW_HOURS?: string;
  GEMINI_API_KEY?: string;
  OPENAI_API_KEY?: string;
  OPENAI_BASE_URL?: string;
  OPENAI_MODEL?: string;
  GENAI_PROVIDER_MODE?: string;
  PHI_AI_PROCESSING_APPROVED?: string;
  PATIENT_ASSISTANT_AI_RELEASE_APPROVED?: string;
  RESEARCH_EXPORT_RELEASE_APPROVED?: string;
  INTERNAL_API_HTTP_ENABLED?: string;
  OPENAI_HTTP_REFERER?: string;
  OPENAI_HTTP_TITLE?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  LLM_CACHE_ENCRYPTION_KEYS?: string;
  PAYMENT_PROVIDER_BASE_URL?: string;
  STREAMING_ALERT_MAX_BYTES?: string;
  STREAMING_ALERT_MAX_DURATION_MS?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  METRICS?: AnalyticsEngineDataset;
  DOCUMENT_QUEUE?: Queue;
  AI_QUEUE?: Queue;
  NOTIFICATION_QUEUE?: Queue;
  PAYMENT_QUEUE?: Queue;
  GUIDELINE_QUEUE?: Queue;
  SECOND_OPINION_QUEUE?: Queue;
  PDF_QUEUE?: Queue;
  PRO_REPORTS_QUEUE?: Queue;
  TRIAL_MATCHING_QUEUE?: Queue;
  CAMPAIGN_EXPORT_QUEUE?: Queue;
  API_SERVICE?: Fetcher;
  DOC_SERVICE?: Fetcher;
  AI_SERVICE?: Fetcher;
  GUIDELINE_SERVICE?: Fetcher;
  SECOND_OPINION_SERVICE?: Fetcher;
};

export type Env = WorkerEnv;

export type QueueRegistry = Readonly<{
  document?: Queue;
  ai?: Queue;
  notification?: Queue;
  payment?: Queue;
  guideline?: Queue;
  secondOpinion?: Queue;
  pdf?: Queue;
  proReports?: Queue;
  trialMatching?: Queue;
  campaignExport?: Queue;
}>;

export type ServiceRegistry = Readonly<{
  api?: Fetcher;
  doc?: Fetcher;
  ai?: Fetcher;
  guideline?: Fetcher;
  secondOpinion?: Fetcher;
}>;

export type BindingRegistry = Readonly<{
  kv: KVNamespace;
  db: D1Database;
  r2: R2Bucket;
  metrics?: AnalyticsEngineDataset;
  queues: QueueRegistry;
  services: ServiceRegistry;
}>;

type GlobalRuntimeEnv = typeof globalThis & { __CLOUDFLARE_ENV__?: Env };

const registryCache = new WeakMap<object, BindingRegistry>();

function resolveQueueBinding(
  env: Env,
  key:
    | "DOCUMENT_QUEUE"
    | "AI_QUEUE"
    | "NOTIFICATION_QUEUE"
    | "PAYMENT_QUEUE"
    | "GUIDELINE_QUEUE"
    | "SECOND_OPINION_QUEUE"
    | "PDF_QUEUE"
    | "PRO_REPORTS_QUEUE"
    | "TRIAL_MATCHING_QUEUE"
    | "CAMPAIGN_EXPORT_QUEUE",
): Queue | undefined {
  if (key in env) {
    const record = env as unknown as Record<string, unknown>;
    const value = record[key];
    if (value && typeof (value as Queue).sendBatch === "function") {
      return value as Queue;
    }
  }
  return undefined;
}

function resolveServiceBinding(
  env: Env,
  key:
    | "API_SERVICE"
    | "DOC_SERVICE"
    | "AI_SERVICE"
    | "GUIDELINE_SERVICE"
    | "SECOND_OPINION_SERVICE",
): Fetcher | undefined {
  if (key in env) {
    const record = env as unknown as Record<string, unknown>;
    const value = record[key];
    if (value && typeof (value as Fetcher).fetch === "function") {
      return value as Fetcher;
    }
  }
  return undefined;
}

function resolveAnalyticsBinding(
  env: Env,
  key: "METRICS",
): AnalyticsEngineDataset | undefined {
  if (key in env) {
    const record = env as unknown as Record<string, unknown>;
    const value = record[key];
    if (
      value &&
      typeof (value as AnalyticsEngineDataset).writeDataPoint === "function"
    ) {
      return value as AnalyticsEngineDataset;
    }
  }
  return undefined;
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    // Capture full error chain including cause
    const parts = [error.message];
    let current: Error | undefined = error;

    while (current?.cause) {
      if (current.cause instanceof Error) {
        parts.push(`[Cause: ${current.cause.message}]`);
        current = current.cause;
      } else if (typeof current.cause === "string") {
        parts.push(`[Cause: ${current.cause}]`);
        break;
      } else {
        parts.push(`[Cause: ${String(current.cause)}]`);
        break;
      }
    }

    return parts.join(" ");
  }
  if (typeof error === "string") {
    return error;
  }
  return String(error);
}

function isPromiseLike(value: unknown): value is Promise<unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    "then" in value &&
    typeof (value as { then?: unknown }).then === "function"
  );
}

function recordDbQueryMetric(options: {
  metrics: MetricsDispatcher;
  operation: string;
  status: "succeeded" | "failed";
  count: number;
  startedAt: number;
  error?: unknown;
}): void {
  options.metrics.record("db.query", {
    dims: {
      operation: options.operation,
      status: options.status,
    },
    values: {
      count: Math.max(options.count, 1),
      durationMs: Date.now() - options.startedAt,
    },
    error: options.error == null ? undefined : toErrorMessage(options.error),
  });
}

function recordR2OperationMetric(options: {
  metrics: MetricsDispatcher;
  operation: string;
  status: "succeeded" | "failed";
  startedAt: number;
  error?: unknown;
}): void {
  options.metrics.record("r2.operation", {
    dims: {
      operation: options.operation,
      status: options.status,
    },
    values: {
      count: 1,
      durationMs: Date.now() - options.startedAt,
    },
    error: options.error == null ? undefined : toErrorMessage(options.error),
  });
}

const D1_EXECUTION_METHODS = new Set(["run", "all", "first", "raw"]);

function wrapD1PreparedStatement(
  statement: unknown,
  metrics: MetricsDispatcher,
): unknown {
  if (!statement || typeof statement !== "object") {
    return statement;
  }

  return new Proxy(statement as object, {
    get(target, property, receiver) {
      const value = Reflect.get(target, property, receiver);
      if (typeof value !== "function") {
        return value;
      }

      const methodName = String(property);

      if (methodName === "bind") {
        return (...args: unknown[]) => {
          const bound = Reflect.apply(value, target, args);
          return wrapD1PreparedStatement(bound, metrics);
        };
      }

      if (!D1_EXECUTION_METHODS.has(methodName)) {
        return value.bind(target);
      }

      return (...args: unknown[]) => {
        const startedAt = Date.now();
        try {
          const result = Reflect.apply(value, target, args);
          if (isPromiseLike(result)) {
            return result
              .then((resolved) => {
                recordDbQueryMetric({
                  metrics,
                  operation: methodName,
                  status: "succeeded",
                  count: 1,
                  startedAt,
                });
                return resolved;
              })
              .catch((error) => {
                recordDbQueryMetric({
                  metrics,
                  operation: methodName,
                  status: "failed",
                  count: 1,
                  startedAt,
                  error,
                });
                throw error;
              });
          }

          recordDbQueryMetric({
            metrics,
            operation: methodName,
            status: "succeeded",
            count: 1,
            startedAt,
          });
          return result;
        } catch (error) {
          recordDbQueryMetric({
            metrics,
            operation: methodName,
            status: "failed",
            count: 1,
            startedAt,
            error,
          });
          throw error;
        }
      };
    },
  });
}

function wrapD1Session(session: unknown, metrics: MetricsDispatcher): unknown {
  if (!session || typeof session !== "object") {
    return session;
  }

  return new Proxy(session as object, {
    get(target, property, receiver) {
      const value = Reflect.get(target, property, receiver);
      if (typeof value !== "function") {
        return value;
      }

      const methodName = String(property);
      if (methodName === "prepare") {
        return (query: string) => {
          const prepared = Reflect.apply(value, target, [query]);
          return wrapD1PreparedStatement(prepared, metrics);
        };
      }

      if (methodName !== "batch") {
        return value.bind(target);
      }

      return (...args: unknown[]) => {
        const startedAt = Date.now();
        const statementCount = Array.isArray(args[0]) ? args[0].length : 1;
        try {
          const result = Reflect.apply(value, target, args);
          if (isPromiseLike(result)) {
            return result
              .then((resolved) => {
                recordDbQueryMetric({
                  metrics,
                  operation: "batch",
                  status: "succeeded",
                  count: statementCount,
                  startedAt,
                });
                return resolved;
              })
              .catch((error) => {
                recordDbQueryMetric({
                  metrics,
                  operation: "batch",
                  status: "failed",
                  count: statementCount,
                  startedAt,
                  error,
                });
                throw error;
              });
          }

          recordDbQueryMetric({
            metrics,
            operation: "batch",
            status: "succeeded",
            count: statementCount,
            startedAt,
          });
          return result;
        } catch (error) {
          recordDbQueryMetric({
            metrics,
            operation: "batch",
            status: "failed",
            count: statementCount,
            startedAt,
            error,
          });
          throw error;
        }
      };
    },
  });
}

function instrumentD1Database(
  db: D1Database,
  metrics: MetricsDispatcher,
): D1Database {
  return new Proxy(db as object, {
    get(target, property, receiver) {
      const value = Reflect.get(target, property, receiver);
      if (typeof value !== "function") {
        return value;
      }

      const methodName = String(property);
      if (methodName === "prepare") {
        return (query: string) => {
          const prepared = Reflect.apply(value, target, [query]);
          return wrapD1PreparedStatement(prepared, metrics);
        };
      }

      if (methodName === "withSession") {
        return (...args: unknown[]) => {
          const session = Reflect.apply(value, target, args);
          return wrapD1Session(session, metrics);
        };
      }

      if (methodName !== "batch" && methodName !== "exec") {
        return value.bind(target);
      }

      return (...args: unknown[]) => {
        const startedAt = Date.now();
        const statementCount =
          methodName === "batch" && Array.isArray(args[0]) ? args[0].length : 1;

        try {
          const result = Reflect.apply(value, target, args);
          if (isPromiseLike(result)) {
            return result
              .then((resolved) => {
                recordDbQueryMetric({
                  metrics,
                  operation: methodName,
                  status: "succeeded",
                  count: statementCount,
                  startedAt,
                });
                return resolved;
              })
              .catch((error) => {
                recordDbQueryMetric({
                  metrics,
                  operation: methodName,
                  status: "failed",
                  count: statementCount,
                  startedAt,
                  error,
                });
                throw error;
              });
          }

          recordDbQueryMetric({
            metrics,
            operation: methodName,
            status: "succeeded",
            count: statementCount,
            startedAt,
          });
          return result;
        } catch (error) {
          recordDbQueryMetric({
            metrics,
            operation: methodName,
            status: "failed",
            count: statementCount,
            startedAt,
            error,
          });
          throw error;
        }
      };
    },
  }) as D1Database;
}

const R2_OPERATION_METHODS = new Set([
  "get",
  "put",
  "delete",
  "head",
  "list",
  "createMultipartUpload",
  "resumeMultipartUpload",
]);

function instrumentR2Bucket(
  r2: R2Bucket,
  metrics: MetricsDispatcher,
): R2Bucket {
  return new Proxy(r2 as object, {
    get(target, property, receiver) {
      const value = Reflect.get(target, property, receiver);
      if (typeof value !== "function") {
        return value;
      }

      const methodName = String(property);
      if (!R2_OPERATION_METHODS.has(methodName)) {
        return value.bind(target);
      }

      return (...args: unknown[]) => {
        const startedAt = Date.now();
        try {
          const result = Reflect.apply(value, target, args);
          if (isPromiseLike(result)) {
            return result
              .then((resolved) => {
                recordR2OperationMetric({
                  metrics,
                  operation: methodName,
                  status: "succeeded",
                  startedAt,
                });
                return resolved;
              })
              .catch((error) => {
                recordR2OperationMetric({
                  metrics,
                  operation: methodName,
                  status: "failed",
                  startedAt,
                  error,
                });
                throw error;
              });
          }

          recordR2OperationMetric({
            metrics,
            operation: methodName,
            status: "succeeded",
            startedAt,
          });
          return result;
        } catch (error) {
          recordR2OperationMetric({
            metrics,
            operation: methodName,
            status: "failed",
            startedAt,
            error,
          });
          throw error;
        }
      };
    },
  }) as R2Bucket;
}

function createRegistry(env: Env): BindingRegistry {
  const analytics = resolveAnalyticsBinding(env, "METRICS");
  const instrumentationMetrics = createMetricsDispatcher({
    dataset: analytics,
    scope: "unknown",
  });

  const registry: BindingRegistry = Object.freeze({
    kv: env.APP_KV,
    db: env.DB
      ? instrumentD1Database(env.DB, instrumentationMetrics)
      : (undefined as unknown as D1Database),
    r2: env.R2
      ? instrumentR2Bucket(env.R2, instrumentationMetrics)
      : (undefined as unknown as R2Bucket),
    metrics: analytics,
    queues: Object.freeze({
      document: resolveQueueBinding(env, "DOCUMENT_QUEUE"),
      ai: resolveQueueBinding(env, "AI_QUEUE"),
      notification: resolveQueueBinding(env, "NOTIFICATION_QUEUE"),
      payment: resolveQueueBinding(env, "PAYMENT_QUEUE"),
      guideline: resolveQueueBinding(env, "GUIDELINE_QUEUE"),
      secondOpinion: resolveQueueBinding(env, "SECOND_OPINION_QUEUE"),
      pdf: resolveQueueBinding(env, "PDF_QUEUE"),
      proReports: resolveQueueBinding(env, "PRO_REPORTS_QUEUE"),
      trialMatching: resolveQueueBinding(env, "TRIAL_MATCHING_QUEUE"),
      campaignExport: resolveQueueBinding(env, "CAMPAIGN_EXPORT_QUEUE"),
    }),
    services: Object.freeze({
      api: resolveServiceBinding(env, "API_SERVICE"),
      doc: resolveServiceBinding(env, "DOC_SERVICE"),
      ai: resolveServiceBinding(env, "AI_SERVICE"),
      guideline: resolveServiceBinding(env, "GUIDELINE_SERVICE"),
      secondOpinion: resolveServiceBinding(env, "SECOND_OPINION_SERVICE"),
    }),
  });

  registryCache.set(env as unknown as object, registry);
  return registry;
}

export function getBindingRegistry(env: Env): BindingRegistry {
  const key = env as unknown as object;
  const cached = registryCache.get(key);
  if (cached) {
    return cached;
  }
  return createRegistry(env);
}

function resolveRuntimeEnv(): Env {
  const globalEnv = (globalThis as GlobalRuntimeEnv).__CLOUDFLARE_ENV__;
  if (globalEnv) {
    return globalEnv;
  }

  if (cloudflareModuleEnv) {
    return cloudflareModuleEnv as Env;
  }

  throw new Error(
    "Cloudflare runtime bindings are unavailable. Set __CLOUDFLARE_ENV__ or ensure cloudflare:workers can be imported.",
  );
}

export function getRuntimeBindings(): BindingRegistry {
  return getBindingRegistry(resolveRuntimeEnv());
}

export function getRuntimeEnv(): Env {
  return resolveRuntimeEnv();
}

export function getDatabaseBinding(env?: Env): D1Database {
  if (!env) {
    return getBindingRegistry(resolveRuntimeEnv()).db;
  }
  return getBindingRegistry(env).db;
}

export function getKvBinding(env?: Env): KVNamespace {
  if (!env) {
    return getBindingRegistry(resolveRuntimeEnv()).kv;
  }
  return getBindingRegistry(env).kv;
}

export function getR2Binding(env?: Env): R2Bucket {
  if (!env) {
    return getBindingRegistry(resolveRuntimeEnv()).r2;
  }
  return getBindingRegistry(env).r2;
}

export function getQueueBinding(
  env: Env,
  queue: keyof QueueRegistry,
): Queue | undefined {
  return getBindingRegistry(env).queues[queue];
}

export function getServiceBinding(
  env: Env,
  service: keyof ServiceRegistry,
): Fetcher | undefined {
  return getBindingRegistry(env).services[service];
}
