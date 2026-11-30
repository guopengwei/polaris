import type { Env } from "@workers/shared/bindings";
import { EncryptedLlmCache } from "@workers/shared/llm-cache";
import { afterEach, expect, it, vi } from "vitest";
import type { GuidelineAnalysisPayload } from "~/lib/guideline/contract";
import { createFallbackSecondOpinionReport } from "~/lib/second-opinion/report";
import {
  translateGuidelineAnalysisPayloadForSupportDisplay as guideline,
  translateSecondOpinionPayloadForSupportDisplay as second,
} from "~/lib/services/support-ai-report-translation.server";

const sdk = vi.hoisted(() => ({ generate: vi.fn() }));
vi.mock("@google/genai", () => ({
  ThinkingLevel: { HIGH: "HIGH" },
  GoogleGenAI: class {
    models = { generateContent: sdk.generate };
  },
}));
afterEach(() => {
  vi.restoreAllMocks();
  sdk.generate.mockReset();
});
function createGuidelineAnalysisPayload(): GuidelineAnalysisPayload {
  return {
    diagnosis: {
      oneLineSummary: "Guideline lineage diagnosis.",
      tnmStaging: null,
      molecularProfile: [],
      criticalDataGaps: [],
    },
    treatmentStrategy: {
      decisionTree: [],
      visualTimeline: [],
      clinicalTrialKeywords: [],
    },
    toxicityManagement: {
      sideEffectMatrix: [],
      prehabilitationPlan: [],
    },
    holisticCare: {
      nutritionalStrategy: {
        dietaryApproach: "No nutritional strategy was supplied.",
        specificRecommendations: [],
        supplementInteractions: [],
      },
      psychosocial: {
        heritableRiskAnalysis: "No heritable-risk analysis was supplied.",
        familialPattern: "likely_sporadic",
        caregiverGuidance: "Discuss support needs with the treating team.",
      },
    },
    questionsForDoctor: [],
    overallAssessment: "partially_compliant",
    complianceScore: 72,
    executiveSummary: "Guideline lineage summary.",
  };
}
it("isolates bindings and model identity and recovers from cache initialization failure for both reports", async () => {
  const a = {
    ENVIRONMENT: "staging",
    GEMINI_MODEL: "model-a",
    GEMINI_API_KEY: "fake",
  } as Env;
  const b = { ...a, GEMINI_MODEL: "model-b" } as Env;
  const stores = new Map<
    Env,
    Map<string, { response: string; metadata: Record<string, unknown> }>
  >();
  const writes: Array<{
    namespace: string;
    metadata: Record<string, unknown>;
  }> = [];
  const factory = vi
    .spyOn(EncryptedLlmCache, "fromEnv")
    .mockRejectedValueOnce(new Error("keyring unavailable"))
    .mockImplementation(async (env) => {
      const store = stores.get(env) ?? new Map();
      stores.set(env, store);
      return {
        read: async (namespace: string, fingerprint: string) =>
          store.get(namespace + fingerprint),
        write: async (value: {
          namespace: string;
          fingerprint: string;
          response: string;
          metadata: Record<string, unknown>;
        }) => {
          writes.push(value);
          store.set(value.namespace + value.fingerprint, value);
        },
      } as unknown as EncryptedLlmCache;
    });
  const g = createGuidelineAnalysisPayload();
  const so = createFallbackSecondOpinionReport({
    executiveSummary: "Review of available records.",
    diagnosticCertaintyExplanation: "Evidence is limited.",
    diagnosticQuality: "Records incomplete.",
    treatmentAssessment: "Review the current plan.",
    alignmentWithStandards: "Review guidelines.",
    candidAssessment: "More information is needed.",
  });
  const pair = { sourceLanguage: "es" as const, targetLanguage: "en" as const };
  const translate = (env: Env) =>
    guideline({ ...pair, env, runId: "run", payload: g });
  await expect(translate(a)).rejects.toThrow("keyring unavailable");
  sdk.generate.mockResolvedValue({ text: JSON.stringify(g) });
  const first = await translate(a);
  expect(first).toMatchObject({
    cached: false,
    derivative: {
      source: { artifactId: "run" },
      languagePair: { source: "es", target: "en" },
    },
  });
  expect(await translate(a)).toMatchObject({
    cached: true,
    derivative: first?.derivative,
  });
  expect(await translate(b)).toMatchObject({ cached: false });
  sdk.generate.mockResolvedValue({ text: JSON.stringify(so) });
  const opts = { ...pair, env: b, reportId: "second", payload: so };
  const soFirst = await second(opts);
  expect(soFirst).toMatchObject({
    cached: false,
    derivative: { source: { artifactId: "second" } },
  });
  expect(await second(opts)).toMatchObject({
    cached: true,
    derivative: soFirst?.derivative,
  });
  expect(factory.mock.calls.map(([env]) => env)).toEqual([a, a, a, b, b, b]);
  expect(writes.map((w) => [w.namespace, w.metadata.model])).toEqual([
    ["support:translate:guideline-analysis:v1", "model-a"],
    ["support:translate:guideline-analysis:v1", "model-b"],
    ["support:translate:second-opinion:v1", "model-b"],
  ]);
});
