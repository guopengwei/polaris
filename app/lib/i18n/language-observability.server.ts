import { createMetricsDispatcher } from "@workers/shared/metrics";

import type { EffectiveAiLanguageResolution } from "./effective-language.server";
import type { LanguageResolution } from "./server";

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

export function recordLanguageResolution(options: {
  env?: Env;
  feature: string;
  resolution: LanguageResolution;
  traceId?: string | null;
  requestId?: string | null;
}): void {
  const metrics = createMetricsDispatcher({
    dataset: options.env?.METRICS,
    scope: "app",
  });

  metrics.record("language.resolution", {
    dims: {
      feature: options.feature,
      requestedLanguage: options.resolution.requestedLanguage,
      effectiveLanguage: options.resolution.effectiveLanguage,
      source: options.resolution.source,
      fallbackReason: options.resolution.fallbackReason ?? "none",
    },
    traceId: options.traceId,
    requestId: options.requestId,
  });
}
