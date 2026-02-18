import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import type { GuidelineAnalysisPayload } from "@workers/guideline/types";
import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { EncryptedLlmCache, hashFingerprint } from "@workers/shared/llm-cache";
import { env } from "~/lib/env.server";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getResponseText } from "~/lib/gemini/response";
import { normalizeGuidelineAnalysisPayload } from "~/lib/guideline/report";
import { getLanguageName } from "~/lib/i18n/language-names";
import type { LanguageCode } from "~/lib/i18n/types";
import {
  normalizeSecondOpinionReport,
  type SecondOpinionFallbackCopy,
} from "~/lib/second-opinion/report";

const PROMPT_VERSION = "support-ai-report-translation:v1" as const;

const GUIDELINE_ANALYSIS_NAMESPACE =
  "support:translate:guideline-analysis:v1" as const;
const SECOND_OPINION_NAMESPACE = "support:translate:second-opinion:v1" as const;

type TranslationResult<T> = {
  translated: T;
  cached: boolean;
};

let cachedCachePromise: Promise<EncryptedLlmCache> | null = null;
function getTranslationCache(): Promise<EncryptedLlmCache> {
  if (!cachedCachePromise) {
    cachedCachePromise = EncryptedLlmCache.fromEnv(getRuntimeEnv());
  }
  return cachedCachePromise;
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
    '  - overallAssessment: "compliant" | "partially_compliant" | "needs_optimization" | "critical_gaps"',
    '  - markerType: "prognostic" | "predictive" | "both"',
    '  - urgency: "immediate" | "high" | "moderate"',
    '  - familialPattern: "likely_familial" | "possibly_familial" | "likely_sporadic"',
    '  - priority: "critical" | "important" | "helpful"',
    "- Keep medical terminology (drug names, biomarkers, diagnoses, staging, NCCN categories) in English.",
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
    '  - confidence: "high" | "moderate" | "low"',
    '  - diagnostic assessment: "high" | "moderate" | "needs_verification"',
    '  - urgency: "immediate" | "high" | "moderate" | "routine"',
    '  - priority: "critical" | "important" | "helpful"',
    '  - red flag severity: "critical" | "high" | "moderate"',
    '  - NCCN category: "1" | "2A" | "2B" | "3"',
    "- Keep medical terminology (drug names, biomarkers, diagnoses, staging, trial identifiers, NCCN categories) in English.",
    "",
    "JSON:",
    options.sourceJson,
  ].join("\n");
}

async function translateJsonWithGemini(
  prompt: string,
): Promise<unknown | null> {
  const client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const response = await client.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      maxOutputTokens: 65536,
      responseMimeType: "application/json",
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.HIGH,
      },
    },
  });

  const rawText = getResponseText(response);
  return parseGeminiJson<unknown>(rawText);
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

function buildSecondOpinionFallbackCopy(
  payload: SecondOpinionPayload,
): SecondOpinionFallbackCopy {
  return {
    executiveSummary: payload.executiveSummary ?? "",
    diagnosticCertaintyExplanation:
      payload.diagnosticCertainty?.explanation ?? "",
    diagnosticQuality: payload.diagnosticCertainty?.diagnosticQuality ?? "",
    treatmentAssessment:
      payload.treatmentReview?.currentApproachAssessment ?? "",
    alignmentWithStandards:
      payload.treatmentReview?.alignmentWithStandards ?? "",
    candidAssessment: payload.candidAssessment ?? "",
  };
}

export async function translateGuidelineAnalysisPayloadForSupportDisplay(input: {
  runId: string;
  payload: GuidelineAnalysisPayload;
  targetLanguage: LanguageCode;
}): Promise<TranslationResult<GuidelineAnalysisPayload> | null> {
  const cache = await getTranslationCache();
  const sourceJson = JSON.stringify(input.payload);
  const fingerprint = await hashFingerprint([
    PROMPT_VERSION,
    env.GEMINI_MODEL,
    "guideline_analysis",
    input.runId,
    input.targetLanguage,
    sourceJson,
  ]);

  const hit = await cache.read(GUIDELINE_ANALYSIS_NAMESPACE, fingerprint);
  if (hit) {
    try {
      const parsed = JSON.parse(hit.response) as unknown;
      const normalized = normalizeGuidelineAnalysisPayload(parsed);
      if (normalized) {
        return { translated: normalized, cached: true };
      }
    } catch {
      // Ignore cache parse errors and regenerate below.
    }
  }

  const prompt = buildGuidelineAnalysisTranslationPrompt({
    sourceJson,
    targetLanguage: input.targetLanguage,
  });
  const translatedCandidate = await translateJsonWithGemini(prompt);
  const normalized = normalizeGuidelineAnalysisPayload(translatedCandidate);
  if (!normalized) {
    return null;
  }

  const translated = applyGuidelineEnumOverrides({
    original: input.payload,
    translated: normalized,
  });

  await cache.write({
    namespace: GUIDELINE_ANALYSIS_NAMESPACE,
    fingerprint,
    response: JSON.stringify(translated),
    metadata: {
      artifactType: "guideline_analysis",
      artifactId: input.runId,
      targetLanguage: input.targetLanguage,
      model: env.GEMINI_MODEL,
      promptVersion: PROMPT_VERSION,
      cachedAt: new Date().toISOString(),
    },
    ttlSeconds: null,
  });

  return { translated, cached: false };
}

export async function translateSecondOpinionPayloadForSupportDisplay(input: {
  reportId: string;
  payload: SecondOpinionPayload;
  targetLanguage: LanguageCode;
}): Promise<TranslationResult<SecondOpinionPayload> | null> {
  const cache = await getTranslationCache();
  const sourceJson = JSON.stringify(input.payload);
  const fingerprint = await hashFingerprint([
    PROMPT_VERSION,
    env.GEMINI_MODEL,
    "second_opinion",
    input.reportId,
    input.targetLanguage,
    sourceJson,
  ]);

  const hit = await cache.read(SECOND_OPINION_NAMESPACE, fingerprint);
  if (hit) {
    try {
      const parsed = JSON.parse(hit.response) as unknown;
      if (parsed && typeof parsed === "object") {
        return { translated: parsed as SecondOpinionPayload, cached: true };
      }
    } catch {
      // Ignore cache parse errors and regenerate below.
    }
  }

  const prompt = buildSecondOpinionTranslationPrompt({
    sourceJson,
    targetLanguage: input.targetLanguage,
  });
  const translatedCandidate = await translateJsonWithGemini(prompt);
  if (!translatedCandidate || typeof translatedCandidate !== "object") {
    return null;
  }

  const fallbackCopy = buildSecondOpinionFallbackCopy(input.payload);
  const normalized = normalizeSecondOpinionReport(
    translatedCandidate as SecondOpinionPayload,
    fallbackCopy,
  );

  const translated = applySecondOpinionEnumOverrides({
    original: normalizeSecondOpinionReport(input.payload, fallbackCopy),
    translated: normalized,
  });

  await cache.write({
    namespace: SECOND_OPINION_NAMESPACE,
    fingerprint,
    response: JSON.stringify(translated),
    metadata: {
      artifactType: "second_opinion",
      artifactId: input.reportId,
      targetLanguage: input.targetLanguage,
      model: env.GEMINI_MODEL,
      promptVersion: PROMPT_VERSION,
      cachedAt: new Date().toISOString(),
    },
    ttlSeconds: null,
  });

  return { translated, cached: false };
}
