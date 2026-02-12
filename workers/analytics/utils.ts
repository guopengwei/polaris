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
  /(syntax|parse|parser|mismatched input|unexpected token|unexpected character|invalid query|unknown identifier|unknown column|unknown function|line\s+\d+[:]\d+|sql)/i;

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
  const message = toErrorMessage(error);
  return SQL_PARSER_ERROR_PATTERN.test(message);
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
    },
  });

  options.logger.error("Analytics monitor query failed", {
    worker: options.worker,
    kind,
    severity,
    error: errorMessage,
    ...(options.context ?? {}),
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

  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `Analytics query failed (${response.status}): ${text || response.statusText}`,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    throw new Error(
      `Analytics query returned non-JSON response: ${failure.message}`,
    );
  }

  if (!payload || typeof payload !== "object") {
    throw new Error("Analytics query response was not a JSON object");
  }

  const rows = (payload as { data?: unknown }).data;
  if (!Array.isArray(rows)) {
    throw new Error(
      "Analytics query response JSON did not include a data array",
    );
  }

  return rows as T[];
}
