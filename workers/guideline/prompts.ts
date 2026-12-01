import { type GoogleGenAI, ThinkingLevel } from "@google/genai";
import { generateGeminiContent } from "@workers/shared/gemini-request";
import { normalizeQueueLanguage } from "@workers/shared/queues";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getResponseText } from "~/lib/gemini/response";
import { resolveCanonicalGuidelineForCondition } from "~/lib/guidelines/condition-mapping";
import {
  getNccnGuidelineAliasHints,
  NCCN_GUIDELINE_IDS,
} from "~/lib/guidelines/nccn-data.server";
import { getLanguageName } from "~/lib/i18n/language-names";
import {
  extractGuidelineRecommendations,
  type GuidelineRecommendation,
  inspectGuidelineRecommendationPayload,
} from "./recommendations";
import {
  GUIDELINE_MAX_JOB_LATENCY_MS,
  GuidelineRecommendationError,
} from "./retry";
import { MODEL_NAME } from "./shared";

type LoggerLike = {
  warn(message: string, metadata?: Record<string, unknown>): void;
  error(message: string, metadata?: Record<string, unknown>): void;
};

export async function createGuidelineRecommendations(
  client: GoogleGenAI,
  summary: string,
  limit: number,
  logger: LoggerLike,
  language?: string,
  condition?: { label: string; canonicalGuidelineId?: string } | null,
  deadlineAt = Date.now() + GUIDELINE_MAX_JOB_LATENCY_MS,
): Promise<GuidelineRecommendation[]> {
  const boundedLimit = Math.max(1, Math.min(limit, 5)); // Max 5 recommendations
  const guidelineNames = NCCN_GUIDELINE_IDS;
  const canonicalGuidelineId = condition?.canonicalGuidelineId
    ? resolveCanonicalGuidelineForCondition(
        condition.canonicalGuidelineId,
        guidelineNames,
      )
    : condition?.label
      ? resolveCanonicalGuidelineForCondition(condition.label, guidelineNames)
      : null;
  const aliasHints = guidelineNames
    .map((guidelineId) => {
      const aliases = getNccnGuidelineAliasHints(guidelineId);
      if (aliases.length === 0) return null;
      return `- ${guidelineId}: ${aliases.join(", ")}`;
    })
    .filter((line): line is string => Boolean(line))
    .join("\n");
  const resolvedLanguage = normalizeQueueLanguage(language);
  const languageName = getLanguageName(resolvedLanguage);
  const languageInstruction =
    resolvedLanguage !== "en"
      ? `\n# LANGUAGE REQUIREMENT\nWrite every human-facing \`rationale\` value in ${languageName}, including diagnoses, staging, treatments, and explanations. Do NOT translate \`guidelineId\` values; preserve immutable identifiers, codes, citation keys, and verbatim source quotations.\n`
      : "";
  const responseJsonSchema = {
    type: "array",
    maxItems: boundedLimit,
    items: {
      type: "object",
      additionalProperties: false,
      properties: {
        guidelineId: {
          type: "string",
          enum: guidelineNames,
        },
        rationale: { type: "string" },
        confidence: {
          type: "number",
          minimum: 0,
          maximum: 1,
        },
      },
      required: ["guidelineId", "rationale", "confidence"],
    },
  } as const;

  const prompt = `${languageInstruction}You are an oncology AI assistant. Based on the patient summary below, identify the top ${boundedLimit} most relevant NCCN clinical guidelines.

Resolved primary condition:
${condition?.label ?? "Not resolved"}
Catalog mapping hint (verify against the full record; do not treat it as a decision): ${canonicalGuidelineId ?? "None"}

Patient Summary:
${summary}

Available NCCN Guidelines:
${guidelineNames.join(", ")}
${aliasHints ? `\nCommon legacy names and abbreviations:\n${aliasHints}` : ""}

Return ONLY a JSON array with up to ${boundedLimit} relevant guidelines, ordered by relevance (most relevant first). Return an empty array when no guideline is supported by the patient facts. The output MUST be valid JSON (no markdown, prose, comments, or trailing text). Format:
[
  {
    "guidelineId": "exact guideline name from the list above",
    "rationale": "brief 1-2 sentence explanation that cites patient facts supporting this match",
    "confidence": number between 0 and 1 (0.0 = not relevant, 1.0 = highly relevant; use up to 2 decimal places)
  }
]

Output requirements:
1. Response must contain only fact-supported matches. Never fill slots or guess. Use [] when no guideline is supported. Preserve low-confidence fact-supported candidates for human review.
2. Each \`guidelineId\` must be a case-sensitive match from the provided guideline list. Never invent or abbreviate names.
3. Do not repeat the same \`guidelineId\`. Deduplicate before responding.
4. The \`rationale\` must reference concrete details from the patient summary (diagnosis, biomarkers, stage, symptoms) rather than generic statements.
5. \`confidence\` must be a number (not a string) between 0 and 1, rounded to at most two decimal places, and monotonically non-increasing through the list.
6. Do not include any additional keys beyond \`guidelineId\`, \`rationale\`, and \`confidence\`.
7. Do NOT use tables in the rationale field.

Important:
- Use exact guideline names from the list
- The available guideline names are broad clinician guideline packages, so do not invent old stage-specific names.
- For multi-organ involvement (e.g., "adenocarcinoma of pancreas/stomach/duodenum"), identify the PRIMARY site and rank that guideline first
- Consider medical terminology and listed aliases/abbreviations when mapping patient diagnoses to current guideline names.
- Report competing plausible primary-site guidelines so the caller can detect ambiguity. Do not inflate confidence to force a selection.
- Order by clinical relevance, not alphabetically`;

  try {
    const response = await generateGeminiContent(
      client.models,
      {
        model: MODEL_NAME,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          maxOutputTokens: 4096,
          responseMimeType: "application/json",
          responseJsonSchema,
          tools: [{ googleSearch: {} }],
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
        },
      },
      deadlineAt,
    );

    const finishReason = response.candidates?.[0]?.finishReason;
    if (
      finishReason &&
      finishReason !== "STOP" &&
      finishReason !== "FINISH_REASON_UNSPECIFIED"
    ) {
      throw new GuidelineRecommendationError(
        "guideline_recommendation_incomplete",
        true,
      );
    }

    const raw = getResponseText(response);
    const parsed = parseGeminiJson(raw);
    if (parsed == null) {
      throw new GuidelineRecommendationError(
        "guideline_recommendation_unparseable",
        true,
      );
    }
    const inspected = inspectGuidelineRecommendationPayload(parsed);
    if (!inspected.recognized) {
      throw new GuidelineRecommendationError(
        "guideline_recommendation_invalid_output",
        true,
      );
    }
    if (inspected.candidates.length === 0) {
      logger.warn("Guideline recommendation found no applicable result", {
        code: "guideline_recommendation_not_applicable",
        summaryLength: summary.length,
      });
      return [];
    }
    const validated = extractGuidelineRecommendations(
      parsed,
      guidelineNames,
      boundedLimit,
      0,
    );

    if (validated.length === 0) {
      logger.warn("Guideline recommendation LLM returned empty set", {
        reason: "no_valid_recommendations",
        summaryLength: summary.length,
        responseLength: raw?.length ?? 0,
      });
      throw new GuidelineRecommendationError(
        "guideline_recommendation_invalid_output",
        true,
      );
    }

    return validated;
  } catch (error) {
    if (error instanceof GuidelineRecommendationError) {
      logger.warn("Guideline recommendation generation rejected", {
        code: error.code,
        retryable: error.retryable,
        summaryLength: summary.length,
      });
      throw error;
    }
    logger.error("Error generating guideline recommendations", {
      summaryLength: summary.length,
      error: error instanceof Error ? error.message : String(error),
    });
    throw new GuidelineRecommendationError(
      "guideline_recommendation_provider_error",
      true,
      { cause: error },
    );
  }
}
