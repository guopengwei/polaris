import {
  type EncryptedLlmCache,
  hashFingerprint,
} from "@workers/shared/llm-cache";
import { providerDiagnostics } from "~/lib/gemini/provider-diagnostics";
import { SEARCH_MODEL } from "./constants";

const namespace = "trial-matcher:timeout-partition-v1";
export async function assessmentPartition(
  cache: Pick<EncryptedLlmCache, "read" | "write"> | undefined,
  scope: string | undefined,
  prompt: string,
) {
  const fingerprint = await hashFingerprint([
    scope ?? "",
    SEARCH_MODEL,
    prompt,
  ]);
  return {
    async wasSplit() {
      if (!cache) return false;
      try {
        return (await cache.read(namespace, fingerprint))?.response === "split";
      } catch {
        return false;
      }
    },
    async remember(error: unknown) {
      const diagnostic = providerDiagnostics(error, SEARCH_MODEL, "assess");
      if (
        !cache ||
        (!diagnostic.timeoutStage &&
          ![408, 504, 524].includes(diagnostic.httpStatus ?? 0))
      )
        return;
      try {
        await cache.write({
          namespace,
          fingerprint,
          response: "split",
          ttlSeconds: 6 * 60 * 60,
        });
      } catch {
        /* Recovery works without a cache; it may repeat a parent attempt. */
      }
    },
  };
}
