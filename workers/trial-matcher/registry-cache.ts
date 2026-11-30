import {
  type EncryptedLlmCache,
  hashFingerprint,
} from "@workers/shared/llm-cache";
import { isRegistryPage } from "~/lib/clinical-trials-gov-client";
import type { ClinicalTrialsApiResponse } from "./types";

const namespace = "trial-matcher:registry-page-v1";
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
        if (isRegistryPage(parsed)) return parsed;
      }
    } catch {
      /* Refetch invalid, expired or unavailable cache entries. */
    }
  }
  const page = await fetchPage();
  const response = JSON.stringify(page);
  if (
    cache &&
    isRegistryPage(page) &&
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
