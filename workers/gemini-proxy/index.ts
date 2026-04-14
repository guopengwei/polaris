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

function buildUpstreamUrl(requestUrl: URL): URL {
  const upstream = new URL(requestUrl.pathname, UPSTREAM_ORIGIN);
  const searchParams = new URLSearchParams(requestUrl.search);
  searchParams.delete("key");
  upstream.search = searchParams.toString();
  return upstream;
}

function buildUpstreamHeaders(request: Request, env: GeminiProxyEnv): Headers {
  const headers = new Headers(request.headers);
  headers.delete("authorization");
  headers.delete("x-goog-api-key");
  headers.delete("host");
  headers.delete("content-length");
  headers.set("x-goog-api-key", env.GEMINI_API_KEY as string);
  return headers;
}

async function buildForwardRequest(
  request: Request,
  env: GeminiProxyEnv,
): Promise<Request> {
  const init: RequestInit = {
    method: request.method,
    headers: buildUpstreamHeaders(request, env),
  };

  if (!["GET", "HEAD"].includes(request.method.toUpperCase())) {
    init.body = await request.text();
  }

  return new Request(buildUpstreamUrl(new URL(request.url)), init);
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

    const provided = extractBearerToken(request.headers.get("authorization"));
    if (!provided || !timingSafeEqual(provided, env.PROXY_API_TOKEN)) {
      return jsonResponse(401, { error: "unauthorized" });
    }

    const method = request.method.toUpperCase();
    const contentType =
      request.headers.get("content-type")?.toLowerCase() ?? "";
    const isJsonBody = contentType.includes("application/json");
    const shouldProxy = method === "GET" || method === "HEAD" || isJsonBody;

    if (!shouldProxy) {
      return jsonResponse(501, { error: "not_implemented" });
    }

    try {
      const upstreamRequest = await buildForwardRequest(request, env);
      const upstreamResponse = await fetch(upstreamRequest);
      const responseBody = await upstreamResponse.text();

      return new Response(responseBody, {
        status: upstreamResponse.status,
        headers: {
          "content-type":
            upstreamResponse.headers.get("content-type") ??
            "application/json; charset=utf-8",
        },
      });
    } catch (_error) {
      return jsonResponse(502, { error: "upstream_fetch_failed" });
    }
  },
} satisfies ExportedHandler<GeminiProxyEnv>;
