import { HttpError, isHttpError } from "./errors";

export interface CorsConfig {
  readonly allowOrigins: readonly string[];
  readonly allowMethods?: readonly string[];
  readonly allowHeaders?: readonly string[];
  readonly exposeHeaders?: readonly string[];
  readonly allowCredentials?: boolean;
  readonly maxAgeSeconds?: number;
}

export type JsonRecord = Record<string, unknown>;

const defaultCorsMethods = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"];
const defaultCorsHeaders = ["content-type", "authorization"];

export async function readJsonBody<T = unknown>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch (error) {
    throw new HttpError(400, "Invalid JSON payload", {
      code: "invalid_json",
      expose: true,
      cause: error,
    });
  }
}

export function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  if (!headers.has("content-type")) {
    headers.set("content-type", "application/json; charset=utf-8");
  }

  const payload = JSON.stringify(body);
  return new Response(payload, { ...init, headers });
}

export function created(body: unknown, init: ResponseInit = {}): Response {
  return jsonResponse(body, { ...init, status: init.status ?? 201 });
}

export function noContent(init: ResponseInit = {}): Response {
  return new Response(null, { ...init, status: init.status ?? 204 });
}

export interface ProblemDetails extends JsonRecord {
  readonly status: number;
  readonly title: string;
  readonly detail?: string;
  readonly code?: string;
  readonly instance?: string;
  readonly details?: Record<string, unknown>;
}

export function problemResponse(error: unknown, request?: Request): Response {
  const failure = error instanceof Error ? error : new Error(String(error));
  const status = isHttpError(failure) ? failure.status : 500;

  const title = failure.name || "Error";
  const expose = isHttpError(failure) ? failure.expose : status < 500;
  const detail = expose ? failure.message : "Internal server error";
  const code = isHttpError(failure) ? failure.code : undefined;
  const details = isHttpError(failure) ? failure.details : undefined;
  const instance = request ? new URL(request.url).pathname : undefined;

  const problem: ProblemDetails = {
    status,
    title,
    detail,
    ...(code ? { code } : {}),
    ...(details ? { details } : {}),
    ...(instance ? { instance } : {}),
  };

  return jsonResponse(problem, {
    status,
    headers: { "content-type": "application/problem+json; charset=utf-8" },
  });
}

function normaliseHeaderValues(values?: readonly string[]): string {
  const list = values?.map((value) => value.trim()).filter(Boolean);
  if (!list || list.length === 0) return "";
  return Array.from(new Set(list.map((value) => value.toLowerCase()))).join(
    ", ",
  );
}

function resolveAllowedOrigin(
  request: Request,
  config: CorsConfig,
): string | null {
  const requestOrigin = request.headers.get("origin");
  const allowOrigins = config.allowOrigins.map((origin) => origin.trim());

  if (allowOrigins.includes("*")) {
    return "*";
  }
  if (requestOrigin && allowOrigins.includes(requestOrigin)) {
    return requestOrigin;
  }
  return null;
}

export function buildCorsHeaders(
  request: Request,
  config: CorsConfig,
): Headers | null {
  const origin = resolveAllowedOrigin(request, config);
  if (!origin) return null;

  const headers = new Headers();
  headers.set("access-control-allow-origin", origin);

  if (origin !== "*") {
    headers.set("vary", "Origin");
  }

  if (config.allowCredentials) {
    headers.set("access-control-allow-credentials", "true");
  }

  const methods = normaliseHeaderValues(
    config.allowMethods ?? defaultCorsMethods,
  );
  if (methods) {
    headers.set("access-control-allow-methods", methods);
  }

  const allowHeaders = normaliseHeaderValues(
    config.allowHeaders ?? defaultCorsHeaders,
  );
  if (allowHeaders) {
    headers.set("access-control-allow-headers", allowHeaders);
  }

  const exposeHeaders = normaliseHeaderValues(config.exposeHeaders);
  if (exposeHeaders) {
    headers.set("access-control-expose-headers", exposeHeaders);
  }

  if (config.maxAgeSeconds && Number.isFinite(config.maxAgeSeconds)) {
    headers.set("access-control-max-age", String(config.maxAgeSeconds));
  }

  return headers;
}

export function handleCorsPreflight(
  request: Request,
  config: CorsConfig,
): Response | null {
  if (request.method !== "OPTIONS") return null;

  const headers = buildCorsHeaders(request, config);
  if (!headers) {
    throw new HttpError(403, "Origin not allowed by CORS policy", {
      code: "cors_not_allowed",
    });
  }

  if (!headers.has("content-type")) {
    headers.set("content-type", "text/plain");
  }
  return new Response(null, { status: 204, headers });
}

export function applyCors(
  response: Response,
  request: Request,
  config: CorsConfig,
): Response {
  const headers = buildCorsHeaders(request, config);
  if (!headers) {
    return response;
  }

  const next = new Response(response.body, response);
  headers.forEach((value, key) => {
    next.headers.set(key, value);
  });
  return next;
}
