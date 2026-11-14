import type { GeminiProxyEnv } from "@workers/gemini-proxy";
import geminiProxyWorker from "@workers/gemini-proxy";
import { afterEach, describe, expect, it, vi } from "vitest";

const originalFetch = globalThis.fetch;

function createExecutionContext(): ExecutionContext {
  return {
    passThroughOnException() {},
    props: undefined,
    waitUntil() {},
    get exports(): never {
      throw new Error("unused test execution exports");
    },
    get tracing(): never {
      throw new Error("unused test execution tracing");
    },
    abort() {},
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
    vi.useRealTimers();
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

  it("returns 401 when no auth is provided", async () => {
    const response = await callWorker("/v1beta/models");

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      error: "unauthorized",
    });
  });

  it("authenticates via x-goog-api-key header", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const response = await callWorker("/v1beta/models", {
      headers: { "x-goog-api-key": "proxy-token" },
    });

    expect(response.status).toBe(200);
  });

  it("authenticates via key query parameter", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const response = await callWorker("/v1beta/models?key=proxy-token");

    expect(response.status).toBe(200);
  });

  it("rejects wrong x-goog-api-key", async () => {
    const response = await callWorker("/v1beta/models", {
      headers: { "x-goog-api-key": "wrong-token" },
    });

    expect(response.status).toBe(401);
  });

  it("proxies authenticated GET requests to Gemini", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const response = await callWorker(
      "/v1beta/models?foo=bar&key=proxy-token",
      {
        headers: { "x-goog-api-key": "proxy-token" },
      },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ success: true });

    const call = fetchMock.mock.calls[0] as
      | [RequestInfo | URL, ...unknown[]]
      | undefined;
    expect(call).toBeDefined();
    if (!call) throw new Error("expected upstream request");
    const forwarded = call[0];
    expect(forwarded).toBeInstanceOf(Request);
    const upstreamRequest = forwarded as Request;

    expect(upstreamRequest.url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models?foo=bar",
    );
    expect(upstreamRequest.headers.get("authorization")).toBeNull();
    expect(upstreamRequest.headers.get("x-goog-api-key")).toBe(
      "real-gemini-key",
    );
  });

  it("forces manual redirect handling when proxying", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const response = await callWorker("/v1beta/models", {
      headers: { authorization: "Bearer proxy-token" },
    });

    expect(response.status).toBe(200);

    const call = fetchMock.mock.calls[0] as
      | [RequestInfo | URL, ...unknown[]]
      | undefined;
    expect(call).toBeDefined();
    if (!call) throw new Error("expected upstream request");
    const forwarded = call[0];
    const upstreamRequest = forwarded as Request;

    expect(upstreamRequest.redirect).toBe("manual");
  });

  it("returns 404 for paths outside Gemini REST prefixes", async () => {
    const response = await callWorker("/metrics", {
      headers: { authorization: "Bearer proxy-token" },
    });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: "not_found" });
  });
});

describe("gemini proxy worker json forwarding", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    globalThis.fetch = originalFetch;
  });

  it("sanitizes auth and forwards JSON requests to Google", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                role: "model",
                parts: [{ text: "pong" }],
              },
            },
          ],
        }),
        {
          status: 200,
          headers: { "content-type": "application/json; charset=utf-8" },
        },
      );
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const response = await callWorker(
      "/v1beta/models/gemini-4-hydrogen:generateContent?key=proxy-token",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": "proxy-token",
          "x-goog-api-client": "genai-js/1.0.0",
          "x-request-id": "req-123",
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: "ping" }] }],
        }),
      },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      candidates: [
        {
          content: {
            role: "model",
            parts: [{ text: "pong" }],
          },
        },
      ],
    });

    const call = fetchMock.mock.calls[0] as
      | [RequestInfo | URL, ...unknown[]]
      | undefined;
    expect(call).toBeDefined();
    if (!call) {
      throw new Error("expected upstream request");
    }
    const forwarded = call[0];
    expect(forwarded).toBeInstanceOf(Request);
    const upstreamRequest = forwarded as Request;

    expect(upstreamRequest.url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent",
    );
    expect(upstreamRequest.headers.get("x-goog-api-key")).toBe(
      "real-gemini-key",
    );
    expect(upstreamRequest.headers.get("authorization")).toBeNull();
    expect(upstreamRequest.headers.get("x-goog-api-client")).toBe(
      "genai-js/1.0.0",
    );
    expect(await upstreamRequest.text()).toContain('"ping"');
  });

  it("caps client requested server timeout below the Cloudflare 524 window", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const response = await callWorker(
      "/v1beta/models/gemini-4-hydrogen:generateContent",
      {
        method: "POST",
        headers: {
          authorization: "Bearer proxy-token",
          "content-type": "application/json",
          "x-server-timeout": "600",
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: "think carefully" }] }],
        }),
      },
    );

    expect(response.status).toBe(200);

    const call = fetchMock.mock.calls[0] as
      | [RequestInfo | URL, ...unknown[]]
      | undefined;
    expect(call).toBeDefined();
    if (!call) {
      throw new Error("expected upstream request");
    }
    const upstreamRequest = call[0] as Request;

    expect(upstreamRequest.headers.get("x-server-timeout")).toBe("110");
  });

  it("strips hop-by-hop headers while preserving safe headers", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const response = await callWorker("/v1beta/models", {
      method: "POST",
      headers: {
        authorization: "Bearer proxy-token",
        connection: "keep-alive",
        "keep-alive": "timeout=5",
        "proxy-authorization": "Basic abc",
        te: "trailers",
        trailer: "Expires",
        "transfer-encoding": "chunked",
        upgrade: "websocket",
        "content-type": "application/json",
        "x-goog-api-client": "genai-js/1.0.0",
      },
      body: JSON.stringify({ contents: [] }),
    });

    expect(response.status).toBe(200);

    const call = fetchMock.mock.calls[0] as
      | [RequestInfo | URL, ...unknown[]]
      | undefined;
    expect(call).toBeDefined();
    if (!call) {
      throw new Error("expected upstream request");
    }
    const forwarded = call[0];
    const upstreamRequest = forwarded as Request;

    expect(upstreamRequest.headers.get("connection")).toBeNull();
    expect(upstreamRequest.headers.get("keep-alive")).toBeNull();
    expect(upstreamRequest.headers.get("proxy-authorization")).toBeNull();
    expect(upstreamRequest.headers.get("te")).toBeNull();
    expect(upstreamRequest.headers.get("trailer")).toBeNull();
    expect(upstreamRequest.headers.get("transfer-encoding")).toBeNull();
    expect(upstreamRequest.headers.get("upgrade")).toBeNull();
    expect(upstreamRequest.headers.get("content-type")).toBe(
      "application/json",
    );
    expect(upstreamRequest.headers.get("x-goog-api-client")).toBe(
      "genai-js/1.0.0",
    );
  });

  it("passes Google JSON errors through unchanged", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          error: {
            code: 429,
            message: "Quota exceeded",
            status: "RESOURCE_EXHAUSTED",
          },
        }),
        {
          status: 429,
          headers: { "content-type": "application/json; charset=utf-8" },
        },
      );
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const response = await callWorker("/v1beta/models", {
      method: "POST",
      headers: {
        authorization: "Bearer proxy-token",
        "content-type": "application/json",
      },
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(429);
    await expect(response.text()).resolves.toBe(
      '{"error":{"code":429,"message":"Quota exceeded","status":"RESOURCE_EXHAUSTED"}}',
    );
    expect(response.headers.get("content-type")).toContain("application/json");
  });

  it("returns 502 when upstream fetch fails", async () => {
    globalThis.fetch = vi.fn(async () => {
      throw new Error("oops");
    }) as typeof fetch;

    const response = await callWorker("/v1beta/models", {
      method: "POST",
      headers: {
        authorization: "Bearer proxy-token",
        "content-type": "application/json",
      },
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toEqual({
      error: "upstream_fetch_failed",
    });
  });

  it("returns 504 when the upstream stays silent past the proxy timeout", async () => {
    vi.useFakeTimers();

    const capturedSignals: AbortSignal[] = [];
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const signal =
        typeof input === "object" && input !== null && "signal" in input
          ? input.signal
          : null;
      if (signal) {
        capturedSignals.push(signal);
      }
      return new Promise<Response>((_resolve, reject) => {
        signal?.addEventListener("abort", () => {
          reject(new DOMException("The operation was aborted.", "AbortError"));
        });
      });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const responsePromise = callWorker(
      "/v1beta/models/gemini-4-hydrogen:generateContent",
      {
        method: "POST",
        headers: {
          authorization: "Bearer proxy-token",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: "slow request" }] }],
        }),
      },
    );

    await vi.advanceTimersByTimeAsync(111_000);
    await Promise.resolve();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(capturedSignals[0]?.aborted).toBe(true);

    const response = await responsePromise;

    expect(response.status).toBe(504);
    await expect(response.json()).resolves.toEqual({
      error: "upstream_timeout",
    });
  });

  it("forwards upload request bodies without parsing", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify({ name: "files/123" }), {
        status: 200,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const uploadBytes = new Uint8Array([1, 2, 3, 4]);
    const response = await callWorker(
      "/upload/v1beta/files?uploadType=media&key=proxy-token",
      {
        method: "POST",
        headers: {
          "x-goog-api-key": "proxy-token",
          "content-type": "application/octet-stream",
        },
        body: uploadBytes,
      },
    );

    expect(response.status).toBe(200);

    const call = fetchMock.mock.calls[0] as [RequestInfo | URL] | undefined;
    expect(call).toBeDefined();
    if (!call) throw new Error("expected upstream request");
    const forwarded = call[0];
    const upstreamRequest = forwarded as Request;
    expect(upstreamRequest.url).toBe(
      "https://generativelanguage.googleapis.com/upload/v1beta/files?uploadType=media",
    );
    expect(upstreamRequest.headers.get("content-type")).toBe(
      "application/octet-stream",
    );
    expect(
      Array.from(new Uint8Array(await upstreamRequest.arrayBuffer())),
    ).toEqual([1, 2, 3, 4]);
  });

  it("preserves streaming upstream responses", async () => {
    const encoder = new TextEncoder();
    let controller: ReadableStreamDefaultController<Uint8Array> | undefined;
    let streamClosed = false;
    const stream = new ReadableStream({
      start(ctrl) {
        controller = ctrl;
        const originalClose = ctrl.close.bind(ctrl);
        ctrl.close = () => {
          streamClosed = true;
          originalClose();
        };
        controller.enqueue(encoder.encode("data: first\\n\\n"));
      },
    });

    const fetchMock = vi.fn(async () => {
      return new Response(stream, {
        status: 200,
        headers: { "content-type": "text/event-stream" },
      });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const response = await callWorker(
      "/v1beta/models/gemini-4-hydrogen:streamGenerateContent",
      {
        method: "POST",
        headers: {
          authorization: "Bearer proxy-token",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: "stream please" }] }],
        }),
      },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/event-stream");
    expect(streamClosed).toBe(false);

    if (!controller) {
      throw new Error("stream controller missing");
    }
    const textPromise = response.text();
    controller.enqueue(encoder.encode("data: second\\n\\n"));
    controller.close();

    await expect(textPromise).resolves.toBe(
      "data: first\\n\\ndata: second\\n\\n",
    );
  });

  it("does not apply the non-streaming timeout to streamGenerateContent requests", async () => {
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
    const fetchMock = vi.fn(async () => {
      return new Response("data: first\\n\\n", {
        status: 200,
        headers: { "content-type": "text/event-stream" },
      });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const response = await callWorker(
      "/v1beta/models/gemini-4-hydrogen:streamGenerateContent?alt=sse",
      {
        method: "POST",
        headers: {
          authorization: "Bearer proxy-token",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: "stream please" }] }],
        }),
      },
    );

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(setTimeoutSpy).not.toHaveBeenCalledWith(
      expect.any(Function),
      110_000,
    );
  });

  it("does not abort streaming upstream responses at the non-streaming timeout", async () => {
    vi.useFakeTimers();

    const encoder = new TextEncoder();
    let controller: ReadableStreamDefaultController<Uint8Array> | undefined;
    const capturedSignals: AbortSignal[] = [];
    const stream = new ReadableStream({
      start(ctrl) {
        controller = ctrl;
        ctrl.enqueue(encoder.encode("data: first\\n\\n"));
      },
    });

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const signal =
        typeof input === "object" && input !== null && "signal" in input
          ? input.signal
          : null;
      if (signal) {
        capturedSignals.push(signal);
      }
      return Promise.resolve(
        new Response(stream, {
          status: 200,
          headers: { "content-type": "text/event-stream" },
        }),
      );
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const response = await callWorker(
      "/v1beta/models/gemini-4-hydrogen:streamGenerateContent?alt=sse",
      {
        method: "POST",
        headers: {
          authorization: "Bearer proxy-token",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: "stream slowly" }] }],
        }),
      },
    );

    await vi.advanceTimersByTimeAsync(600_000);
    await Promise.resolve();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(capturedSignals[0]?.aborted).not.toBe(true);

    const call = fetchMock.mock.calls[0] as
      | [RequestInfo | URL, ...unknown[]]
      | undefined;
    expect(call).toBeDefined();
    if (!call) {
      throw new Error("expected upstream request");
    }
    expect((call[0] as Request).url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:streamGenerateContent?alt=sse",
    );

    if (!controller) {
      throw new Error("stream controller missing");
    }
    const textPromise = response.text();
    controller.enqueue(encoder.encode("data: done\\n\\n"));
    controller.close();

    await expect(textPromise).resolves.toBe(
      "data: first\\n\\ndata: done\\n\\n",
    );
  });

  it("returns 502 when the upstream fetch throws before Google responds", async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error("socket hang up");
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const response = await callWorker("/v1beta/models", {
      headers: { authorization: "Bearer proxy-token" },
    });

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toEqual({
      error: "upstream_fetch_failed",
    });
  });
});
