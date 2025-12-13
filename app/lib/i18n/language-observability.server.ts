import { createMetricsDispatcher } from "@workers/shared/metrics";

import type { EffectiveAiLanguageResolution } from "./effective-language.server";

function formatRole(role: unknown): string {
  return typeof role === "string" && role.trim() ? role : "unknown";
}

export function recordAiLanguageResolution(options: {
  env?: Env;
  feature: string;
  userRole: unknown;
  resolution: EffectiveAiLanguageResolution;
  traceId?: string | null;
  requestId?: string | null;
}): void {
  const dataset = options.env?.METRICS;
  const metrics = createMetricsDispatcher({ dataset, scope: "app" });

  metrics.record("language.ai.resolution", {
    dims: {
      feature: options.feature,
      role: formatRole(options.userRole),
      requestLanguage: options.resolution.requestLanguage,
      requestSource: options.resolution.requestSource,
      storedPreference: options.resolution.storedPreference ?? "none",
      hasStoredPreference: options.resolution.storedPreference != null,
      effectiveLanguage: options.resolution.language,
      effectiveSource: options.resolution.effectiveSource,
    },
    traceId: options.traceId,
    requestId: options.requestId,
  });
}
