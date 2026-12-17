export const registryStudiesUrl = "https://clinicaltrials.gov/api/v2/studies";

export type RegistryPage = {
  studies: Record<string, unknown>[];
  nextPageToken?: string;
};

export function isRegistryPage(value: unknown): value is RegistryPage {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    Array.isArray(record.studies) &&
    record.studies.every(
      (item) => item && typeof item === "object" && !Array.isArray(item),
    ) &&
    (record.nextPageToken === undefined ||
      typeof record.nextPageToken === "string")
  );
}

export function registryPageUrl(
  base: string,
  params: Record<string, string | undefined>,
) {
  const url = new URL(base);
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  return url.toString();
}

// Bound decoded bytes, including chunked and compressed responses, before
// parsing. Reject the entire page rather than silently dropping a study.
const MAX_REGISTRY_PAGE_BYTES = 8 * 1024 * 1024;
class OversizedRegistryPage extends Error {
  constructor() {
    super("registry-page-too-large");
  }
}

async function readRegistryPage(response: Response): Promise<unknown> {
  if (!response.body) {
    // Non-streaming adapters can expose JSON directly.
    const page: unknown = await response.json();
    if (
      new TextEncoder().encode(JSON.stringify(page)).byteLength >
      MAX_REGISTRY_PAGE_BYTES
    )
      throw new OversizedRegistryPage();
    return page;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  const chunks: string[] = [];
  try {
    while (true) {
      const next = await reader.read();
      if (next.done) break;
      bytes += next.value.byteLength;
      if (bytes > MAX_REGISTRY_PAGE_BYTES) {
        await reader.cancel().catch(() => {});
        throw new OversizedRegistryPage();
      }
      chunks.push(decoder.decode(next.value, { stream: true }));
    }
    chunks.push(decoder.decode());
    return JSON.parse(chunks.join(""));
  } finally {
    reader.releaseLock();
  }
}

export async function fetchRegistryPage(
  url: string,
  options: {
    fetcher?: typeof fetch;
    userAgent: string;
    attempts: number;
    onRetry?: (attempt: number) => void | Promise<void>;
  },
): Promise<RegistryPage> {
  if (
    !Number.isSafeInteger(options.attempts) ||
    options.attempts < 1 ||
    options.attempts > 6
  )
    throw new RangeError("invalid-registry-attempt-budget");
  for (let attempt = 1; ; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30_000);
    try {
      const response = await (options.fetcher ?? fetch)(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": options.userAgent,
        },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`upstream-http-${response.status}`);
      const page = await readRegistryPage(response);
      if (!isRegistryPage(page)) {
        throw new Error("invalid-registry-page");
      }
      return {
        studies: page.studies,
        nextPageToken: page.nextPageToken || undefined,
      };
    } catch (error) {
      if (error instanceof OversizedRegistryPage || attempt >= options.attempts)
        throw error;
    } finally {
      clearTimeout(timer);
    }
    await options.onRetry?.(attempt);
  }
}
