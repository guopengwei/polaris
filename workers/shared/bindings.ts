import { env as cloudflareModuleEnv } from "cloudflare:workers";

type WorkerEnv = Cloudflare.Env & {
  APP_KV: KVNamespace;
  DB: D1Database;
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
  OPENAI_HTTP_REFERER?: string;
  OPENAI_HTTP_TITLE?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  LLM_CACHE_ENCRYPTION_KEYS?: string;
  PAYMENT_PROVIDER_BASE_URL?: string;
  RESEND_API_KEY?: string;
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

function createRegistry(env: Env): BindingRegistry {
  const registry: BindingRegistry = Object.freeze({
    kv: env.APP_KV,
    db: env.DB,
    r2: env.R2,
    metrics: resolveAnalyticsBinding(env, "METRICS"),
    queues: Object.freeze({
      document: resolveQueueBinding(env, "DOCUMENT_QUEUE"),
      ai: resolveQueueBinding(env, "AI_QUEUE"),
      notification: resolveQueueBinding(env, "NOTIFICATION_QUEUE"),
      payment: resolveQueueBinding(env, "PAYMENT_QUEUE"),
      guideline: resolveQueueBinding(env, "GUIDELINE_QUEUE"),
      secondOpinion: resolveQueueBinding(env, "SECOND_OPINION_QUEUE"),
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
