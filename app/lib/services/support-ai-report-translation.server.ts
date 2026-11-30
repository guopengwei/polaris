import type { Env } from "@workers/shared/bindings";
import { generateGeminiContent } from "@workers/shared/gemini-request";
import { assertGeneratedLanguage } from "@workers/shared/language-guardrail";
import { EncryptedLlmCache, hashFingerprint } from "@workers/shared/llm-cache";
import { appEnvironmentFields } from "~/lib/config/env-schema.generated";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getResponseText } from "~/lib/gemini/response";
import type { GuidelineAnalysisPayload } from "~/lib/guideline/contract";
import { validateGuidelineAnalysisPayload } from "~/lib/guideline/report";
import { getLanguageName } from "~/lib/i18n/language-names";
import {
  createTranslatedDerivative,
  I18N_TRANSLATION_RULE_VERSION,
  type TranslatedDerivative,
  translatedDerivativeCacheKeyParts,
} from "~/lib/i18n/translated-derivative";
import type { LanguageCode } from "~/lib/i18n/types";
import { normalizeProviderCredential } from "~/lib/provider-credentials";
import type { SecondOpinionPayload } from "~/lib/second-opinion/contract";
import { normalizeSecondOpinionPayload } from "~/lib/second-opinion/contract";

const PROMPT_VERSION = "support-ai-report-translation:v1" as const;

const GUIDELINE_ANALYSIS_NAMESPACE =
  "support:translate:guideline-analysis:v1" as const;
const SECOND_OPINION_NAMESPACE = "support:translate:second-opinion:v1" as const;

function collectHumanFacingText(value: unknown, output: string[] = []): string {
  if (typeof value === "string") {
    output.push(value);
  } else if (Array.isArray(value)) {
    for (const entry of value) collectHumanFacingText(entry, output);
  } else if (value && typeof value === "object") {
    for (const entry of Object.values(value)) {
      collectHumanFacingText(entry, output);
    }
  }
  return output.join("\n");
}

function assertTranslatedPayloadLanguage(
  value: unknown,
  targetLanguage: LanguageCode,
  artifact: string,
) {
  assertGeneratedLanguage(
    collectHumanFacingText(value),
    targetLanguage,
    artifact,
  );
}

type TranslationResult<T> = {
  translated: T;
  derivative: TranslatedDerivative<T>;
  cached: boolean;
};

const translationSettings = appEnvironmentFields.pick({
  GEMINI_API_KEY: true,
  GEMINI_MODEL: true,
  ENVIRONMENT: true,
});

async function createTranslationContext(bindings: Env) {
  const settings = translationSettings.parse(bindings);
  return {
    cache: await EncryptedLlmCache.fromEnv(bindings),
    env: {
      GEMINI_MODEL: settings.GEMINI_MODEL,
      GEMINI_API_KEY: normalizeProviderCredential(
        settings.GEMINI_API_KEY,
        settings.ENVIRONMENT,
      ),
    },
  };
}

function buildGuidelineAnalysisTranslationPrompt(options: {
  sourceJson: string;
  targetLanguage: LanguageCode;
}) {
  const languageName = getLanguageName(options.targetLanguage);
  return [
    `Translate the following JSON report to ${languageName}.`,
    "",
    "Rules:",
    "- Output ONLY valid JSON (no markdown, no prose).",
    "- Do NOT translate JSON keys.",
    "- Preserve the JSON structure exactly (same keys, same array ordering).",
    "- Translate ONLY human-facing text values.",
    "- Do NOT translate enum values. Keep these exact strings unchanged wherever they appear:",
    ' - overallAssessment: "compliant" | "partially_compliant" | "needs_optimization" | "critical_gaps" | "insufficient_evidence" | "not_assessed"',
    ' - markerType: "prognostic" | "predictive" | "both"',
    ' - urgency: "immediate" | "high" | "moderate"',
    ' - familialPattern: "likely_familial" | "possibly_familial" | "likely_sporadic"',
    ' - priority: "critical" | "important" | "helpful"',
    "- Translate diagnoses, staging, treatments, headings, and explanations; preserve only immutable identifiers, codes, citation keys, and verbatim source quotations.",
    "",
    "JSON:",
    options.sourceJson,
  ].join("\n");
}

function buildSecondOpinionTranslationPrompt(options: {
  sourceJson: string;
  targetLanguage: LanguageCode;
}) {
  const languageName = getLanguageName(options.targetLanguage);
  return [
    `Translate the following JSON report to ${languageName}.`,
    "",
    "Rules:",
    "- Output ONLY valid JSON (no markdown, no prose).",
    "- Do NOT translate JSON keys.",
    "- Preserve the JSON structure exactly (same keys, same array ordering).",
    "- Translate ONLY human-facing text values.",
    "- Do NOT translate enum values. Keep these exact strings unchanged wherever they appear:",
    ' - assessmentStatus: "assessed" | "insufficient_evidence" | "not_assessed"',
    ' - confidence: "high" | "moderate" | "low"',
    ' - diagnostic assessment: "high" | "moderate" | "needs_verification" | "not_assessed"',
    ' - urgency: "immediate" | "high" | "moderate" | "routine"',
    ' - priority: "critical" | "important" | "helpful"',
    ' - red flag severity: "critical" | "high" | "moderate"',
    ' - NCCN category: "1" | "2A" | "2B" | "3"',
    "- Translate diagnoses, staging, treatments, headings, and explanations; preserve only immutable identifiers, codes, citation keys, and verbatim source quotations.",
    "",
    "JSON:",
    options.sourceJson,
  ].join("\n");
}

// A synchronous translation and its optional language retry share one minute.
const TRANSLATION_REQUEST_BUDGET_MS = 60_000;

async function translateJsonWithGemini(
  env: Awaited<ReturnType<typeof createTranslationContext>>["env"],
  prompt: string,
  deadlineAt: number,
): Promise<unknown | null> {
  if (!env.GEMINI_API_KEY) {
    return null;
  }
  const { GoogleGenAI, ThinkingLevel } = await import("@google/genai");
  const client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const response = await generateGeminiContent(
    client.models,
    {
      model: env.GEMINI_MODEL,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        maxOutputTokens: 65536,
        responseMimeType: "application/json",
        tools: [{ googleSearch: {} }],
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.HIGH,
        },
      },
    },
    deadlineAt,
  );

  const rawText = getResponseText(response);
  return parseGeminiJson(rawText);
}

function applyGuidelineEnumOverrides(options: {
  original: GuidelineAnalysisPayload;
  translated: GuidelineAnalysisPayload;
}): GuidelineAnalysisPayload {
  const { original, translated } = options;

  const translatedMarkers = translated.diagnosis.molecularProfile.map(
    (marker, index) => ({
      ...marker,
      markerType: original.diagnosis.molecularProfile[index]?.markerType
        ? original.diagnosis.molecularProfile[index].markerType
        : marker.markerType,
    }),
  );

  const translatedDataGaps = translated.diagnosis.criticalDataGaps.map(
    (gap, index) => ({
      ...gap,
      urgency: original.diagnosis.criticalDataGaps[index]?.urgency
        ? original.diagnosis.criticalDataGaps[index].urgency
        : gap.urgency,
    }),
  );

  const translatedQuestions = translated.questionsForDoctor.map(
    (question, index) => ({
      ...question,
      priority: original.questionsForDoctor[index]?.priority
        ? original.questionsForDoctor[index].priority
        : question.priority,
    }),
  );

  return {
    ...translated,
    overallAssessment: original.overallAssessment,
    complianceScore: original.complianceScore,
    diagnosis: {
      ...translated.diagnosis,
      molecularProfile: translatedMarkers,
      criticalDataGaps: translatedDataGaps,
    },
    holisticCare: {
      ...translated.holisticCare,
      psychosocial: {
        ...translated.holisticCare.psychosocial,
        familialPattern: original.holisticCare.psychosocial.familialPattern,
      },
    },
    questionsForDoctor: translatedQuestions,
  };
}

function applySecondOpinionEnumOverrides(options: {
  original: SecondOpinionPayload;
  translated: SecondOpinionPayload;
}): SecondOpinionPayload {
  const { original, translated } = options;

  const translatedRecommendedTests =
    translated.diagnosticCertainty.recommendedTests.map((test, index) => ({
      ...test,
      urgency: original.diagnosticCertainty.recommendedTests[index]?.urgency
        ? original.diagnosticCertainty.recommendedTests[index].urgency
        : test.urgency,
    }));

  const translatedAlternativeOptions =
    translated.treatmentReview.alternativeOptions.map((option, index) => ({
      ...option,
      confidence: original.treatmentReview.alternativeOptions[index]?.confidence
        ? original.treatmentReview.alternativeOptions[index].confidence
        : option.confidence,
      nccnCategory: original.treatmentReview.alternativeOptions[index]
        ?.nccnCategory
        ? original.treatmentReview.alternativeOptions[index].nccnCategory
        : option.nccnCategory,
    }));

  const translatedGaps = translated.gapsIdentified.map((gap, index) => ({
    ...gap,
    urgency: original.gapsIdentified[index]?.urgency
      ? original.gapsIdentified[index].urgency
      : gap.urgency,
  }));

  const translatedFlags = translated.redFlags.map((flag, index) => ({
    ...flag,
    severity: original.redFlags[index]?.severity
      ? original.redFlags[index].severity
      : flag.severity,
  }));

  const translatedQuestions = translated.questionsForOncologist.map(
    (question, index) => ({
      ...question,
      priority: original.questionsForOncologist[index]?.priority
        ? original.questionsForOncologist[index].priority
        : question.priority,
    }),
  );

  const translatedActions = translated.patientActions.map((action, index) => ({
    ...action,
    urgency: original.patientActions[index]?.urgency
      ? original.patientActions[index].urgency
      : action.urgency,
  }));

  return {
    ...translated,
    assessmentStatus: original.assessmentStatus,
    overallConfidence: original.overallConfidence,
    diagnosticCertainty: {
      ...translated.diagnosticCertainty,
      assessment: original.diagnosticCertainty.assessment,
      confidence: original.diagnosticCertainty.confidence,
      recommendedTests: translatedRecommendedTests,
    },
    treatmentReview: {
      ...translated.treatmentReview,
      alternativeOptions: translatedAlternativeOptions,
    },
    gapsIdentified: translatedGaps,
    redFlags: translatedFlags,
    questionsForOncologist: translatedQuestions,
    patientActions: translatedActions,
  };
}

export async function translateGuidelineAnalysisPayloadForSupportDisplay(input: {
  env: Env;
  runId: string;
  payload: GuidelineAnalysisPayload;
  sourceLanguage: LanguageCode;
  targetLanguage: LanguageCode;
}): Promise<TranslationResult<GuidelineAnalysisPayload> | null> {
  const deadlineAt = Date.now() + TRANSLATION_REQUEST_BUDGET_MS;
  const { cache, env } = await createTranslationContext(input.env);
  const sourceJson = JSON.stringify(input.payload);
  const sourceRevisionHash = await hashFingerprint([sourceJson]);
  const fingerprint = await hashFingerprint([
    ...translatedDerivativeCacheKeyParts({
      artifactType: "guideline_analysis",
      artifactId: input.runId,
      sourceRevisionHash,
      sourceLanguage: input.sourceLanguage,
      targetLanguage: input.targetLanguage,
      translationRuleVersion: I18N_TRANSLATION_RULE_VERSION,
      promptVersion: PROMPT_VERSION,
    }),
    env.GEMINI_MODEL,
  ]);

  const hit = await cache.read(GUIDELINE_ANALYSIS_NAMESPACE, fingerprint);
  if (hit) {
    try {
      const parsed = JSON.parse(hit.response) as unknown;
      const normalized = validateGuidelineAnalysisPayload(parsed);
      if (normalized) {
        assertTranslatedPayloadLanguage(
          normalized,
          input.targetLanguage,
          "guideline analysis translation cache",
        );
        const generatedAt =
          typeof hit.metadata?.generatedAt === "string"
            ? hit.metadata.generatedAt
            : new Date().toISOString();
        return {
          translated: normalized,
          derivative: createTranslatedDerivative({
            artifactType: "guideline_analysis",
            artifactId: input.runId,
            sourceRevisionHash,
            sourceLanguage: input.sourceLanguage,
            targetLanguage: input.targetLanguage,
            generatedAt,
            translationRuleVersion: I18N_TRANSLATION_RULE_VERSION,
            promptVersion: PROMPT_VERSION,
            content: normalized,
          }),
          cached: true,
        };
      }
    } catch {
      // Ignore cache parse errors and regenerate below.
    }
  }

  const prompt = buildGuidelineAnalysisTranslationPrompt({
    sourceJson,
    targetLanguage: input.targetLanguage,
  });
  let translatedCandidate = await translateJsonWithGemini(
    env,
    prompt,
    deadlineAt,
  );
  let normalized = validateGuidelineAnalysisPayload(translatedCandidate);
  if (!normalized) {
    return null;
  }

  try {
    assertTranslatedPayloadLanguage(
      normalized,
      input.targetLanguage,
      "guideline analysis translation",
    );
  } catch {
    translatedCandidate = await translateJsonWithGemini(
      env,
      `${prompt}\n\nRETRY REQUIREMENT: The prior response used the wrong language. Translate every human-facing value to the requested target language.`,
      deadlineAt,
    );
    normalized = validateGuidelineAnalysisPayload(translatedCandidate);
    if (!normalized) return null;
    assertTranslatedPayloadLanguage(
      normalized,
      input.targetLanguage,
      "guideline analysis translation retry",
    );
  }

  const translated = applyGuidelineEnumOverrides({
    original: input.payload,
    translated: normalized,
  });
  const generatedAt = new Date().toISOString();
  const derivative = createTranslatedDerivative({
    artifactType: "guideline_analysis",
    artifactId: input.runId,
    sourceRevisionHash,
    sourceLanguage: input.sourceLanguage,
    targetLanguage: input.targetLanguage,
    generatedAt,
    translationRuleVersion: I18N_TRANSLATION_RULE_VERSION,
    promptVersion: PROMPT_VERSION,
    content: translated,
  });

  await cache.write({
    namespace: GUIDELINE_ANALYSIS_NAMESPACE,
    fingerprint,
    response: JSON.stringify(translated),
    metadata: {
      artifactType: "guideline_analysis",
      artifactId: input.runId,
      targetLanguage: input.targetLanguage,
      sourceLanguage: input.sourceLanguage,
      sourceRevisionHash,
      translationRuleVersion: I18N_TRANSLATION_RULE_VERSION,
      model: env.GEMINI_MODEL,
      promptVersion: PROMPT_VERSION,
      generatedAt,
    },
    ttlSeconds: null,
  });

  return { translated, derivative, cached: false };
}

export async function translateSecondOpinionPayloadForSupportDisplay(input: {
  env: Env;
  reportId: string;
  payload: SecondOpinionPayload;
  sourceLanguage: LanguageCode;
  targetLanguage: LanguageCode;
}): Promise<TranslationResult<SecondOpinionPayload> | null> {
  const deadlineAt = Date.now() + TRANSLATION_REQUEST_BUDGET_MS;
  const { cache, env } = await createTranslationContext(input.env);
  const original = normalizeSecondOpinionPayload(input.payload);
  if (!original) return null;
  const sourceJson = JSON.stringify(original);
  const sourceRevisionHash = await hashFingerprint([sourceJson]);
  const fingerprint = await hashFingerprint([
    ...translatedDerivativeCacheKeyParts({
      artifactType: "second_opinion",
      artifactId: input.reportId,
      sourceRevisionHash,
      sourceLanguage: input.sourceLanguage,
      targetLanguage: input.targetLanguage,
      translationRuleVersion: I18N_TRANSLATION_RULE_VERSION,
      promptVersion: PROMPT_VERSION,
    }),
    env.GEMINI_MODEL,
  ]);

  const hit = await cache.read(SECOND_OPINION_NAMESPACE, fingerprint);
  if (hit) {
    try {
      const parsed = JSON.parse(hit.response) as unknown;
      const normalized = normalizeSecondOpinionPayload(parsed);
      if (normalized) {
        const translated = applySecondOpinionEnumOverrides({
          original,
          translated: normalized,
        });
        assertTranslatedPayloadLanguage(
          translated,
          input.targetLanguage,
          "second opinion translation cache",
        );
        const generatedAt =
          typeof hit.metadata?.generatedAt === "string"
            ? hit.metadata.generatedAt
            : new Date().toISOString();
        return {
          translated,
          derivative: createTranslatedDerivative({
            artifactType: "second_opinion",
            artifactId: input.reportId,
            sourceRevisionHash,
            sourceLanguage: input.sourceLanguage,
            targetLanguage: input.targetLanguage,
            generatedAt,
            translationRuleVersion: I18N_TRANSLATION_RULE_VERSION,
            promptVersion: PROMPT_VERSION,
            content: translated,
          }),
          cached: true,
        };
      }
    } catch {
      // Ignore cache parse errors and regenerate below.
    }
  }

  const prompt = buildSecondOpinionTranslationPrompt({
    sourceJson,
    targetLanguage: input.targetLanguage,
  });
  let translatedCandidate = await translateJsonWithGemini(
    env,
    prompt,
    deadlineAt,
  );
  if (!translatedCandidate || typeof translatedCandidate !== "object") {
    return null;
  }

  let normalized = normalizeSecondOpinionPayload(translatedCandidate);
  if (!normalized) return null;

  try {
    assertTranslatedPayloadLanguage(
      normalized,
      input.targetLanguage,
      "second opinion translation",
    );
  } catch {
    translatedCandidate = await translateJsonWithGemini(
      env,
      `${prompt}\n\nRETRY REQUIREMENT: The prior response used the wrong language. Translate every human-facing value to the requested target language.`,
      deadlineAt,
    );
    normalized = normalizeSecondOpinionPayload(translatedCandidate);
    if (!normalized) return null;
    assertTranslatedPayloadLanguage(
      normalized,
      input.targetLanguage,
      "second opinion translation retry",
    );
  }

  const translated = applySecondOpinionEnumOverrides({
    original,
    translated: normalized,
  });
  const generatedAt = new Date().toISOString();
  const derivative = createTranslatedDerivative({
    artifactType: "second_opinion",
    artifactId: input.reportId,
    sourceRevisionHash,
    sourceLanguage: input.sourceLanguage,
    targetLanguage: input.targetLanguage,
    generatedAt,
    translationRuleVersion: I18N_TRANSLATION_RULE_VERSION,
    promptVersion: PROMPT_VERSION,
    content: translated,
  });

  await cache.write({
    namespace: SECOND_OPINION_NAMESPACE,
    fingerprint,
    response: JSON.stringify(translated),
    metadata: {
      artifactType: "second_opinion",
      artifactId: input.reportId,
      targetLanguage: input.targetLanguage,
      sourceLanguage: input.sourceLanguage,
      sourceRevisionHash,
      translationRuleVersion: I18N_TRANSLATION_RULE_VERSION,
      model: env.GEMINI_MODEL,
      promptVersion: PROMPT_VERSION,
      generatedAt,
    },
    ttlSeconds: null,
  });

  return { translated, derivative, cached: false };
}
