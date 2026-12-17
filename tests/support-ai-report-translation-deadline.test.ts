import type { Env } from "@workers/shared/bindings";
import { EncryptedLlmCache } from "@workers/shared/llm-cache";
import { expect, it, vi } from "vitest";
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

it.each(["guideline", "second"])(
  "bounds %s translation without caching or modifying the report, then permits a fresh request",
  async (family) => {
    const g = createGuidelineAnalysisPayload();
    const so = createFallbackSecondOpinionReport({
      executiveSummary: "Review of available records.",
      diagnosticCertaintyExplanation: "Evidence is limited.",
      diagnosticQuality: "Records incomplete.",
      treatmentAssessment: "Review the current plan.",
      alignmentWithStandards: "Review guidelines.",
      candidAssessment: "More information is needed.",
    });
    const env = {
      ENVIRONMENT: "staging",
      GEMINI_API_KEY: "fake",
      GEMINI_MODEL: "model",
    } as Env;
    const opts = {
      env,
      sourceLanguage: "es" as const,
      targetLanguage: "en" as const,
    };
    const payload = family === "guideline" ? g : so;
    const before = JSON.stringify(payload);
    const translate = () =>
      family === "guideline"
        ? guideline({ ...opts, runId: "run", payload: g })
        : second({ ...opts, reportId: "report", payload: so });
    const write = vi.fn();
    vi.spyOn(EncryptedLlmCache, "fromEnv").mockResolvedValue({
      read: vi.fn(),
      write,
    } as unknown as EncryptedLlmCache);
    vi.useFakeTimers();
    try {
      let signal: AbortSignal | undefined;
      sdk.generate.mockImplementationOnce(({ config }) => {
        signal = config.abortSignal;
        return new Promise(() => {});
      });
      const assertion = expect(translate()).rejects.toMatchObject({
        name: "TimeoutError",
      });
      await vi.waitFor(() => expect(signal).toBeDefined());
      await vi.advanceTimersByTimeAsync(60_000);
      await assertion;
      expect(signal?.aborted).toBe(true);
      expect(write).not.toHaveBeenCalled();
      sdk.generate.mockImplementationOnce(async ({ contents }) => ({
        text: contents[0].parts[0].text.split("\n")[2],
      }));
      expect(await translate()).toMatchObject({ cached: false });
      expect(write).toHaveBeenCalledTimes(1);
      expect(sdk.generate.mock.lastCall?.[0].config.tools).toBeUndefined();
      expect(JSON.stringify(payload)).toBe(before);
    } finally {
      vi.useRealTimers();
      vi.restoreAllMocks();
      sdk.generate.mockReset();
    }
  },
);
