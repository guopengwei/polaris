import type { GeminiProxyEnv } from "@workers/gemini-proxy";
import geminiProxyWorker from "@workers/gemini-proxy";
import { afterEach, describe, expect, it, vi } from "vitest";

const originalFetch = globalThis.fetch;

function createExecutionContext(): ExecutionContext {
  return {
    passThroughOnException() {},
    props: undefined,
    waitUntil() {},
  } satisfies ExecutionContext;
}

function createEnv(overrides: Partial<GeminiProxyEnv> = {}): GeminiProxyEnv {
  return {
    GEMINI_API_KEY: "real-gemini-key",
    PROXY_API_TOKEN: "proxy-token",
    ENVIRONMENT: "test",
    ...overrides,
  };
}

async function callWorker(
  path: string,
  init: RequestInit = {},
  envOverrides: Partial<GeminiProxyEnv> = {},
) {
  return geminiProxyWorker.fetch(
    new Request(`https://proxy.test${path}`, init),
    createEnv(envOverrides),
    createExecutionContext(),
  );
}

describe("gemini proxy worker guard rails", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    globalThis.fetch = originalFetch;
  });

  it("serves /health without auth", async () => {
    const response = await callWorker("/health");

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "ok" });
  });

  it("returns 500 when required secrets are missing", async () => {
    const response = await callWorker(
      "/v1beta/models",
      { headers: { authorization: "Bearer proxy-token" } },
      { GEMINI_API_KEY: undefined },
    );

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: "proxy_not_configured",
    });
  });

  it("returns 401 when bearer auth is missing", async () => {
    const response = await callWorker("/v1beta/models");

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      error: "unauthorized",
    });
  });

  it("returns 501 when path, config, and auth are valid", async () => {
    const response = await callWorker("/v1beta/models", {
      headers: { authorization: "Bearer proxy-token" },
    });

    expect(response.status).toBe(501);
    await expect(response.json()).resolves.toEqual({
      error: "not_implemented",
    });
  });

  it("returns 404 for paths outside Gemini REST prefixes", async () => {
    const response = await callWorker("/metrics", {
      headers: { authorization: "Bearer proxy-token" },
    });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: "not_found" });
  });
});
