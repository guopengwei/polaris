import { type GoogleGenAI, ThinkingLevel } from "@google/genai";
import { normalizeQueueLanguage } from "@workers/shared/queues";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getResponseText } from "~/lib/gemini/response";
import {
  getNccnGuidelineAliasHints,
  NCCN_GUIDELINE_IDS,
} from "~/lib/guidelines/nccn-data.server";
import { getLanguageName } from "~/lib/i18n/language-names";
import {
  buildGuidelineRecommendationFallback,
  extractGuidelineRecommendations,
  type GuidelineRecommendation,
  mergeGuidelineRecommendations,
} from "./recommendations";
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
): Promise<GuidelineRecommendation[]> {
  const boundedLimit = Math.max(1, Math.min(limit, 5)); // Max 5 recommendations
  const guidelineNames = NCCN_GUIDELINE_IDS;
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
      ? `\n# LANGUAGE REQUIREMENT\nWrite the \`rationale\` values in ${languageName}. Do NOT translate \`guidelineId\` values (they must be exact matches from the provided list). Keep medical terminology (diagnoses, biomarkers, drug names) in English for accuracy.\n`
      : "";

  const prompt = `${languageInstruction}You are an oncology AI assistant. Based on the patient summary below, identify the top ${boundedLimit} most relevant NCCN clinical guidelines.

Patient Summary:
${summary}

Available NCCN Guidelines:
${guidelineNames.join(", ")}
${aliasHints ? `\nCommon legacy names and abbreviations:\n${aliasHints}` : ""}

Return ONLY a JSON array with the top ${boundedLimit} most relevant guidelines, ordered by relevance (most relevant first). The output MUST be valid JSON (no markdown, prose, comments, or trailing text) and must contain **exactly ${boundedLimit} objects** even if confidence is low. Format:
[
  {
    "guidelineId": "exact guideline name from the list above",
    "rationale": "brief 1-2 sentence explanation that cites patient facts supporting this match",
    "confidence": number between 0 and 1 (0.0 = not relevant, 1.0 = highly relevant; use up to 2 decimal places)
  }
]

Output requirements:
1. Response must be a JSON array with EXACTLY ${boundedLimit} objects. If fewer than ${boundedLimit} strong matches exist, fill the remaining slots with the best available guideline names and set confidence to <= 0.25 while explaining the uncertainty in the rationale.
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
- Order by clinical relevance, not alphabetically`;

  try {
    const response = await client.models.generateContent({
      model: MODEL_NAME,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        maxOutputTokens: 65536,
        responseMimeType: "application/json",
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MEDIUM,
        },
      },
    });

    const raw = getResponseText(response);
    const parsed = parseGeminiJson<unknown>(raw);
    const validated = extractGuidelineRecommendations(
      parsed,
      guidelineNames,
      boundedLimit,
    );

    if (validated.length === 0) {
      logger.warn("Guideline recommendation LLM returned empty set", {
        reason: parsed ? "no_valid_recommendations" : "no_parsed_results",
        summaryLength: summary.length,
        rawResponse: raw ?? null,
      });
    }

    const fallback = buildGuidelineRecommendationFallback(
      summary,
      guidelineNames,
      boundedLimit,
      new Set(validated.map((recommendation) => recommendation.guidelineId)),
    );

    if (validated.length < boundedLimit) {
      logger.warn("Guideline recommendation fallback used", {
        modelCount: validated.length,
        fallbackCount: Math.max(0, boundedLimit - validated.length),
      });
    }

    return mergeGuidelineRecommendations(validated, fallback, boundedLimit);
  } catch (error) {
    // Log error and return fallback
    logger.error("Error generating guideline recommendations", {
      summaryLength: summary.length,
      error: error instanceof Error ? error.message : String(error),
    });

    return buildGuidelineRecommendationFallback(
      summary,
      guidelineNames,
      boundedLimit,
    );
  }
}
