import {
  type EncryptedLlmCache,
  hashFingerprint,
} from "@workers/shared/llm-cache";
import type { ClinicalTrialsApiResponse } from "./types";

const namespace = "trial-matcher:registry-page-v1";
function valid(value: unknown): value is ClinicalTrialsApiResponse {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    Array.isArray(record.studies) &&
    record.studies.every((item) => item && typeof item === "object") &&
    (record.nextPageToken === undefined ||
      typeof record.nextPageToken === "string")
  );
}
/** Only public registry payloads; patient scoring always runs after retrieval. */
export async function loadRegistryPage(
  cache: Pick<EncryptedLlmCache, "read" | "write"> | undefined,
  url: string,
  fetchPage: () => Promise<ClinicalTrialsApiResponse>,
): Promise<ClinicalTrialsApiResponse> {
  const fingerprint = await hashFingerprint([url]);
  if (cache) {
    try {
      const hit = await cache.read(namespace, fingerprint);
      if (hit) {
        const parsed: unknown = JSON.parse(hit.response);
        if (valid(parsed)) return parsed;
      }
    } catch {
      /* Refetch invalid, expired or unavailable cache entries. */
    }
  }
  const page = await fetchPage();
  const response = JSON.stringify(page);
  if (
    cache &&
    valid(page) &&
    new TextEncoder().encode(response).length <= 128_000
  ) {
    try {
      await cache.write({
        namespace,
        fingerprint,
        response,
        ttlSeconds: 15 * 60,
      });
    } catch {
      /* Registry retrieval must not depend on optional caching. */
    }
  }
  return page;
}
