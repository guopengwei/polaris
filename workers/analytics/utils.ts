export type FetchLike = (
  input: RequestInfo,
  init?: RequestInit,
) => Promise<Response>;

export type AnalyticsEnv = Env & {
  ANALYTICS_ACCOUNT_ID?: string;
  ANALYTICS_API_TOKEN?: string;
};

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
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ sql }),
    },
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `Analytics query failed (${response.status}): ${text || response.statusText}`,
    );
  }

  const payload = (await response.json()) as { result?: T[] };
  return payload.result ?? [];
}
