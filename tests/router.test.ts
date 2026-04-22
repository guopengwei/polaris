import type {
  BindingRegistry,
  SendEmailBinding,
} from "@workers/shared/bindings";
import type { WorkerContext } from "@workers/shared/context";
import { createLogger } from "@workers/shared/logger";
import { type RouteContext, Router } from "@workers/shared/router";
import { describe, expect, it, vi } from "vitest";

const kvStub = {
  get: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
} as unknown as KVNamespace;

const dbStub = {
  prepare: vi.fn(),
} as unknown as D1Database;

const fetcherStub = { fetch: vi.fn() } as unknown as Fetcher;
const queueStub: Queue = {
  metrics: vi.fn(async () => ({ backlogCount: 0, backlogBytes: 0 })),
  send: vi.fn(async () => ({
    metadata: {
      metrics: { backlogCount: 0, backlogBytes: 0 },
    },
  })),
  sendBatch: vi.fn(async () => ({
    metadata: {
      metrics: { backlogCount: 0, backlogBytes: 0 },
    },
  })),
};

const metricsStub: AnalyticsEngineDataset = {
  writeDataPoint: vi.fn(),
};

const emailStub = {
  send: vi.fn(async () => ({ messageId: "email-1" })),
} as unknown as SendEmailBinding;

const baseEnv = {
  APP_KV: kvStub,
  ALLOWED_ORIGINS: "http://localhost:5173",
  ENVIRONMENT: "test",
  BETTER_AUTH_URL: "http://localhost:5173/auth",
  SESSION_MAX_AGE_SECONDS: "1209600",
  SESSION_UPDATE_AGE_SECONDS: "43200",
  SESSION_FRESH_AGE_SECONDS: "300",
  SESSION_COOKIE_CACHE_MAX_AGE_SECONDS: "300",
  API_AUTH_TOKEN:
    "X8Upas+vjmlOHl/LrUDpjywpapo6fOgKFAzO6TH4pfrfUxTp5tqTLxH6Gy3FAfQS",
  BETTER_AUTH_SECRET: "secret",
  GOOGLE_CLIENT_ID: "google-id",
  GOOGLE_CLIENT_SECRET: "google-secret",
  GEMINI_API_KEY: "gemini-key",
  LLM_CACHE_ENCRYPTION_KEYS: "v1:key",
  LLM_CACHE_ACTIVE_KEY_VERSION: "1",
  LLM_CACHE_DEFAULT_TTL_SECONDS: "86400",
  R2: {} as R2Bucket,
  DB: dbStub,
  API_SERVICE: fetcherStub,
  DOC_SERVICE: fetcherStub,
  AI_SERVICE: fetcherStub,
  METRICS: metricsStub,
  EMAIL: emailStub,
  EMAIL_SENDER_NAME: "Polaris Health",
  EMAIL_SENDER_ADDRESS: "support@polaris.dpath.ai",
  ANALYTICS_ACCOUNT_ID: "",
  ANALYTICS_API_TOKEN: "",
  COST_RATE_GEMINI_PER_1K_TOKENS: "",
  COST_RATE_WORKER_PER_MILLION_REQUESTS: "",
  COST_RATE_D1_PER_MILLION_QUERIES: "",
  COST_RATE_R2_PER_MILLION_OPERATIONS: "",
  COST_ALERT_THRESHOLD_USD: "",
  COST_WINDOW_HOURS: "",
  STREAMING_ALERT_MAX_BYTES: "",
  STREAMING_ALERT_MAX_DURATION_MS: "",
  PAYMENT_PROVIDER_BASE_URL: "",
  AMAZON_GIFT_CARD_SKU: "",
  DOCUMENT_QUEUE: queueStub,
  AI_QUEUE: queueStub,
  PAYMENT_QUEUE: queueStub,
} as unknown as Env;

const bindingStub: BindingRegistry = Object.freeze({
  kv: baseEnv.APP_KV,
  db: baseEnv.DB,
  r2: baseEnv.R2,
  metrics: baseEnv.METRICS,
  queues: Object.freeze({
    document: baseEnv.DOCUMENT_QUEUE,
    ai: baseEnv.AI_QUEUE,
    notification: undefined,
    payment: baseEnv.PAYMENT_QUEUE,
    pdf: queueStub,
  }),
  services: Object.freeze({
    api: baseEnv.API_SERVICE,
    doc: baseEnv.DOC_SERVICE,
    ai: baseEnv.AI_SERVICE,
  }),
});

function createContext(
  method: string,
  url: string,
): WorkerContext<Env> & { params?: Record<string, string> } {
  const logger = createLogger("test-router", {
    requestId: "req-1",
    traceId: "trace-1",
  });

  return {
    request: new Request(url, { method }),
    env: baseEnv,
    execution: {
      waitUntil: vi.fn(),
      passThroughOnException: vi.fn(),
    } as unknown as ExecutionContext,
    bindings: bindingStub,
    requestId: "req-1",
    traceId: "trace-1",
    logger,
    timestamp: Date.now(),
    now: () => Date.now(),
    withMeta(meta) {
      return logger.child(meta);
    },
  };
}

describe("Router", () => {
  it("routes requests to the registered handler with params", async () => {
    const router = new Router<Env>();
    router.post("/documents/:id", async (context) => {
      const paramsId = context.params.id;
      return new Response(
        JSON.stringify({
          id: paramsId,
          method: context.request.method,
        }),
        {
          headers: { "content-type": "application/json" },
        },
      );
    });

    const context = createContext(
      "POST",
      "https://polaris.test/documents/abc-123",
    );
    const response = await router.handle(context);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      id: "abc-123",
      method: "POST",
    });
  });

  it("decodes dynamic parameters and supports wildcard routes", async () => {
    const router = new Router<Env>();
    router.get(
      "/patients/:patientId/documents/:name",
      async (context: RouteContext<Env>) => {
        return new Response(
          JSON.stringify({
            patient: context.params.patientId,
            name: context.params.name,
          }),
          { headers: { "content-type": "application/json" } },
        );
      },
    );
    router.on("*", "/static/*", async () => {
      return new Response("static");
    });

    const contextWithParams = createContext(
      "GET",
      "https://polaris.test/patients/p-42/documents/report%20one",
    );
    const paramsResponse = await router.handle(contextWithParams);
    await expect(paramsResponse.json()).resolves.toEqual({
      patient: "p-42",
      name: "report one",
    });

    const wildcardResponse = await router.handle(
      createContext("DELETE", "https://polaris.test/static/assets/logo.svg"),
    );
    expect(await wildcardResponse.text()).toBe("static");
  });

  it("returns 404 when no route matches", async () => {
    const router = new Router<Env>();
    router.get("/health", async () => new Response("ok"));

    const response = await router.handle(
      createContext("POST", "https://polaris.test/unknown"),
    );
    expect(response.status).toBe(404);
    expect(await response.text()).toBe("Not Found");
  });
});
