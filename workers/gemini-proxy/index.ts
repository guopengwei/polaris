export type GeminiProxyEnv = {
  GEMINI_API_KEY?: string;
  PROXY_API_TOKEN?: string;
  ENVIRONMENT?: string;
};

const ALLOWED_PREFIXES = [
  "/v1/",
  "/v1beta/",
  "/upload/v1/",
  "/upload/v1beta/",
] as const;

const UPSTREAM_ORIGIN = "https://generativelanguage.googleapis.com";
const MAX_UPSTREAM_TIMEOUT_SECONDS = 110;
const UPSTREAM_TIMEOUT_MS = MAX_UPSTREAM_TIMEOUT_SECONDS * 1000;
const SERVER_TIMEOUT_HEADER = "x-server-timeout";

function buildUpstreamUrl(requestUrl: URL): URL {
  const upstream = new URL(requestUrl.pathname, UPSTREAM_ORIGIN);
  const searchParams = new URLSearchParams(requestUrl.search);
  searchParams.delete("key");
  upstream.search = searchParams.toString();
  return upstream;
}

function shouldConstrainServerTimeout(pathname: string): boolean {
  return pathname.endsWith(":generateContent");
}

function constrainServerTimeoutHeader(headers: Headers): void {
  const requested = Number(headers.get(SERVER_TIMEOUT_HEADER) ?? "");
  if (
    !Number.isFinite(requested) ||
    requested <= 0 ||
    requested > MAX_UPSTREAM_TIMEOUT_SECONDS
  ) {
    headers.set(SERVER_TIMEOUT_HEADER, String(MAX_UPSTREAM_TIMEOUT_SECONDS));
  }
}

function buildUpstreamHeaders(
  request: Request,
  env: GeminiProxyEnv,
  requestUrl: URL,
): Headers {
  const headers = new Headers(request.headers);
  headers.delete("authorization");
  headers.delete("x-goog-api-key");
  headers.delete("host");
  headers.delete("content-length");
  headers.delete("connection");
  headers.delete("keep-alive");
  headers.delete("proxy-authorization");
  headers.delete("te");
  headers.delete("trailer");
  headers.delete("transfer-encoding");
  headers.delete("upgrade");
  headers.set("x-goog-api-key", env.GEMINI_API_KEY as string);
  if (shouldConstrainServerTimeout(requestUrl.pathname)) {
    constrainServerTimeoutHeader(headers);
  }
  return headers;
}

type RequestInitWithDuplex = RequestInit & { duplex?: "half" };

function shouldForwardBody(method: string): boolean {
  const normalized = method.toUpperCase();
  return normalized !== "GET" && normalized !== "HEAD";
}

function buildUpstreamRequest(
  request: Request,
  env: GeminiProxyEnv,
  signal?: AbortSignal,
): Request {
  const requestUrl = new URL(request.url);
  const init: RequestInitWithDuplex = {
    method: request.method,
    headers: buildUpstreamHeaders(request, env, requestUrl),
    redirect: "manual",
  };
  if (signal) {
    init.signal = signal;
  }

  if (shouldForwardBody(request.method)) {
    init.body = request.body;
    init.duplex = "half";
  }

  return new Request(buildUpstreamUrl(requestUrl), init);
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function extractBearerToken(header: string | null): string | null {
  if (!header) return null;
  const [scheme, value] = header.split(" ", 2);
  if (scheme?.toLowerCase() !== "bearer" || !value) {
    return null;
  }
  return value.trim() || null;
}

function extractClientToken(request: Request, url: URL): string | null {
  const apiKey = request.headers.get("x-goog-api-key");
  if (apiKey) return apiKey;

  const keyParam = url.searchParams.get("key");
  if (keyParam) return keyParam;

  return extractBearerToken(request.headers.get("authorization"));
}

function timingSafeEqual(a: string, b: string): boolean {
  const length = Math.max(a.length, b.length);
  let result = a.length ^ b.length;
  for (let index = 0; index < length; index += 1) {
    const charCodeA = a.charCodeAt(index) || 0;
    const charCodeB = b.charCodeAt(index) || 0;
    result |= charCodeA ^ charCodeB;
  }
  return result === 0;
}

function isAllowedGeminiPath(pathname: string): boolean {
  return ALLOWED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isAbortError(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === "AbortError" || error.message.includes("aborted"))
  );
}

export default {
  async fetch(
    request: Request,
    env: GeminiProxyEnv,
    _ctx: ExecutionContext,
  ): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return jsonResponse(200, { status: "ok" });
    }

    if (!isAllowedGeminiPath(url.pathname)) {
      return jsonResponse(404, { error: "not_found" });
    }

    if (!env.GEMINI_API_KEY || !env.PROXY_API_TOKEN) {
      return jsonResponse(500, { error: "proxy_not_configured" });
    }

    const provided = extractClientToken(request, url);
    if (!provided || !timingSafeEqual(provided, env.PROXY_API_TOKEN)) {
      return jsonResponse(401, { error: "unauthorized" });
    }

    const shouldTimeout = shouldConstrainServerTimeout(url.pathname);
    const controller = shouldTimeout ? new AbortController() : null;
    let timedOut = false;
    const timeoutId = shouldTimeout
      ? setTimeout(() => {
          timedOut = true;
          controller?.abort();
        }, UPSTREAM_TIMEOUT_MS)
      : null;

    try {
      const upstreamRequest = buildUpstreamRequest(
        request,
        env,
        controller?.signal,
      );
      return await fetch(upstreamRequest);
    } catch (error) {
      if (timedOut || isAbortError(error)) {
        return jsonResponse(504, { error: "upstream_timeout" });
      }
      return jsonResponse(502, { error: "upstream_fetch_failed" });
    } finally {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
    }
  },
} satisfies ExportedHandler<GeminiProxyEnv>;
