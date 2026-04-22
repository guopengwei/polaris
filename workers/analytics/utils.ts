import type { AlertDispatcher, AlertSeverity } from "@workers/shared/alerts";
import type { WorkerLogger } from "@workers/shared/logger";

export type FetchLike = (
  input: RequestInfo,
  init?: RequestInit,
) => Promise<Response>;

export type AnalyticsEnv = Env & {
  ANALYTICS_ACCOUNT_ID?: string;
  ANALYTICS_API_TOKEN?: string;
};

const SQL_PARSER_ERROR_PATTERN =
  /(syntax|parse|parser|mismatched input|invalid query|unknown identifier|unknown column|unknown function|line\s+\d+[:]\d+|sql)/i;
const ANALYTICS_QUERY_MAX_ATTEMPTS = 3;
const RETRYABLE_ANALYTICS_STATUS_CODES = new Set([
  408, 429, 500, 502, 503, 504,
]);

type AnalyticsQueryErrorKind =
  | "http"
  | "network"
  | "non_json"
  | "invalid_payload";

type AnalyticsQueryError = Error & {
  readonly kind: AnalyticsQueryErrorKind;
  readonly retryable: boolean;
  readonly status?: number;
  readonly contentType?: string;
  readonly responseSnippet?: string;
};

function createAnalyticsQueryError(
  message: string,
  details: Omit<AnalyticsQueryError, "name" | "message">,
): AnalyticsQueryError {
  const error = new Error(message) as AnalyticsQueryError;
  Object.assign(error, details);
  return error;
}

function isAnalyticsQueryError(error: unknown): error is AnalyticsQueryError {
  if (!(error instanceof Error)) {
    return false;
  }
  const candidate = error as Partial<AnalyticsQueryError>;
  return (
    typeof candidate.kind === "string" &&
    typeof candidate.retryable === "boolean"
  );
}

function formatAnalyticsResponseSnippet(value: string): string {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (!normalized) {
    return "";
  }
  return normalized.slice(0, 160);
}

function normalizeAnalyticsQueryError(error: unknown): AnalyticsQueryError {
  if (isAnalyticsQueryError(error)) {
    return error;
  }

  const message = toErrorMessage(error);
  return createAnalyticsQueryError(message, {
    kind: "network",
    retryable: true,
  });
}

export function parseNumber(
  value: string | undefined,
  fallback: number,
): number {
  const parsed = Number.parseFloat(value ?? "");
  if (Number.isFinite(parsed) && !Number.isNaN(parsed)) {
    return parsed;
  }
  return fallback;
}

export function parseBoolean(
  value: string | undefined,
  fallback: boolean,
): boolean {
  if (value == null) {
    return fallback;
  }
  const normalised = value.trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalised)) {
    return true;
  }
  if (["0", "false", "no", "off"].includes(normalised)) {
    return false;
  }
  return fallback;
}

export function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  return String(error);
}

export function isAnalyticsQuerySyntaxError(error: unknown): boolean {
  if (isAnalyticsQueryError(error)) {
    return (
      error.kind === "http" && SQL_PARSER_ERROR_PATTERN.test(error.message)
    );
  }

  const message = toErrorMessage(error);
  if (
    /non-JSON response|response was not a JSON object|did not include a data array/i.test(
      message,
    )
  ) {
    return false;
  }
  return SQL_PARSER_ERROR_PATTERN.test(message);
}

export function toFiniteNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return 0;
}

export async function notifyAnalyticsQueryFailure(options: {
  alerts: AlertDispatcher;
  logger: WorkerLogger;
  worker: string;
  error: unknown;
  context?: Record<string, unknown>;
}): Promise<{
  kind: string;
  severity: AlertSeverity;
  errorMessage: string;
}> {
  const analyticsError = isAnalyticsQueryError(options.error)
    ? options.error
    : undefined;
  const errorMessage = toErrorMessage(options.error);
  const syntaxError = isAnalyticsQuerySyntaxError(options.error);
  const kind = syntaxError
    ? "analytics.query_syntax_error"
    : "analytics.query_failed";
  const severity: AlertSeverity = syntaxError ? "critical" : "warning";

  await options.alerts.notify({
    worker: options.worker,
    severity,
    kind,
    message: syntaxError
      ? "Analytics SQL parser/syntax error detected."
      : "Analytics query execution failed.",
    context: {
      ...(options.context ?? {}),
      error: errorMessage,
      ...(analyticsError?.status != null
        ? { status: analyticsError.status }
        : {}),
      ...(analyticsError?.contentType
        ? { contentType: analyticsError.contentType }
        : {}),
      ...(analyticsError?.responseSnippet
        ? { responseSnippet: analyticsError.responseSnippet }
        : {}),
    },
  });

  options.logger.error("Analytics monitor query failed", {
    worker: options.worker,
    kind,
    severity,
    error: errorMessage,
    ...(options.context ?? {}),
    ...(analyticsError?.status != null
      ? { status: analyticsError.status }
      : {}),
    ...(analyticsError?.contentType
      ? { contentType: analyticsError.contentType }
      : {}),
    ...(analyticsError?.responseSnippet
      ? { responseSnippet: analyticsError.responseSnippet }
      : {}),
  });

  return { kind, severity, errorMessage };
}

export async function executeAnalyticsQuery<T>(
  env: AnalyticsEnv,
  sql: string,
  fetchImpl: FetchLike,
): Promise<T[]> {
  const accountId = env.ANALYTICS_ACCOUNT_ID;
  const token = env.ANALYTICS_API_TOKEN;
  if (!accountId || !token) {
    throw new Error(
      "ANALYTICS_ACCOUNT_ID and ANALYTICS_API_TOKEN must be configured",
    );
  }

  let lastError: AnalyticsQueryError | null = null;

  for (let attempt = 1; attempt <= ANALYTICS_QUERY_MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetchImpl(
        `https://api.cloudflare.com/client/v4/accounts/${accountId}/analytics_engine/sql`,
        {
          method: "POST",
          headers: {
            "content-type": "text/plain;charset=UTF-8",
            accept: "application/json",
            authorization: `Bearer ${token}`,
          },
          body: sql,
        },
      );

      const contentType =
        response.headers.get("content-type")?.trim() || undefined;
      const responseText = await response.text();
      const responseSnippet = formatAnalyticsResponseSnippet(responseText);

      if (!response.ok) {
        throw createAnalyticsQueryError(
          `Analytics query failed (${response.status}): ${responseSnippet || response.statusText}`,
          {
            kind: "http",
            retryable: RETRYABLE_ANALYTICS_STATUS_CODES.has(response.status),
            status: response.status,
            contentType,
            responseSnippet,
          },
        );
      }

      let payload: unknown;
      try {
        payload = JSON.parse(responseText);
      } catch {
        throw createAnalyticsQueryError(
          `Analytics query returned non-JSON response${contentType ? ` (${contentType})` : ""}: ${responseSnippet || "empty response body"}`,
          {
            kind: "non_json",
            retryable: true,
            status: response.status,
            contentType,
            responseSnippet,
          },
        );
      }

      if (!payload || typeof payload !== "object") {
        throw createAnalyticsQueryError(
          "Analytics query response was not a JSON object",
          {
            kind: "invalid_payload",
            retryable: false,
            status: response.status,
            contentType,
            responseSnippet,
          },
        );
      }

      const rows = (payload as { data?: unknown }).data;
      if (!Array.isArray(rows)) {
        throw createAnalyticsQueryError(
          "Analytics query response JSON did not include a data array",
          {
            kind: "invalid_payload",
            retryable: false,
            status: response.status,
            contentType,
            responseSnippet,
          },
        );
      }

      return rows as T[];
    } catch (error) {
      lastError = normalizeAnalyticsQueryError(error);
      if (!lastError.retryable || attempt === ANALYTICS_QUERY_MAX_ATTEMPTS) {
        break;
      }
    }
  }

  if (lastError) {
    throw lastError;
  }

  throw new Error("Analytics query failed without a captured error");
}
