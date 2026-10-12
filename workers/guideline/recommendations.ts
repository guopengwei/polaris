import {
  getGuidelineAliasSearchPhrases,
  normalizeGuidelineIdentifier,
  resolveCanonicalGuidelineId,
  tokenizeGuidelineIdentifier,
} from "~/lib/guidelines/nccn-aliases";
import { en } from "~/lib/i18n/locales/en";

export type GuidelineRecommendation = {
  guidelineId: string;
  rationale: string;
  confidence: number;
};

export const MIN_APPLICABLE_GUIDELINE_CONFIDENCE = 0.55;

const MAX_GUIDELINE_RECOMMENDATIONS = 5;
const RECOMMENDATION_CONTAINER_KEYS = [
  "recommendations",
  "guidelines",
  "items",
  "results",
  "data",
  "response",
  "output",
  "result",
  "json",
  "payload",
] as const;

type GuidelineLookup = {
  exact: Set<string>;
  lower: Map<string, string>;
  normalized: Map<string, string | null>;
};

type RankedRecommendation = GuidelineRecommendation & { order: number };

export type GuidelineRecommendationPayloadInspection = {
  recognized: boolean;
  candidates: unknown[];
};

export function extractGuidelineRecommendations(
  parsed: unknown,
  guidelineNames: readonly string[],
  limit: number,
  minimumConfidence = MIN_APPLICABLE_GUIDELINE_CONFIDENCE,
): GuidelineRecommendation[] {
  const boundedLimit = clampLimit(limit);
  const lookup = createGuidelineLookup(guidelineNames);
  const sourceRecommendations = extractRecommendationArray(parsed);

  const normalized = sourceRecommendations
    .map((candidate, order) =>
      normalizeRecommendation(candidate, order, lookup),
    )
    .filter(
      (candidate): candidate is RankedRecommendation => candidate !== null,
    )
    .filter((candidate) => candidate.confidence >= minimumConfidence)
    .sort((left, right) => {
      if (right.confidence !== left.confidence) {
        return right.confidence - left.confidence;
      }
      return left.order - right.order;
    });

  const deduped: GuidelineRecommendation[] = [];
  const seen = new Set<string>();
  for (const recommendation of normalized) {
    if (seen.has(recommendation.guidelineId)) {
      continue;
    }
    seen.add(recommendation.guidelineId);
    deduped.push({
      guidelineId: recommendation.guidelineId,
      rationale: recommendation.rationale,
      confidence: recommendation.confidence,
    });
    if (deduped.length >= boundedLimit) {
      break;
    }
  }

  return deduped;
}

export function buildGuidelineRecommendationFallback(
  summary: string,
  guidelineNames: readonly string[],
  limit: number,
  excludedGuidelineIds: ReadonlySet<string> = new Set<string>(),
): GuidelineRecommendation[] {
  const boundedLimit = clampLimit(limit);
  const summaryTokens = new Set(tokenizeGuidelineIdentifier(summary));

  return guidelineNames
    .filter((guidelineId) => !excludedGuidelineIds.has(guidelineId))
    .map((guidelineId, index) => {
      const score = scoreGuidelineAgainstSummary(guidelineId, summaryTokens);
      return {
        guidelineId,
        score,
        index,
      };
    })
    .sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }
      return left.index - right.index;
    })
    .filter(({ score }) => score > 0)
    .slice(0, boundedLimit)
    .map(({ guidelineId, score }) => ({
      guidelineId,
      rationale:
        score > 0
          ? en.common.aiFallbacks.guidelineKeywordOverlap
          : en.common.aiFallbacks.guidelineRelevanceUnknown,
      confidence: 0.2,
    }));
}

export function mergeGuidelineRecommendations(
  primary: readonly GuidelineRecommendation[],
  fallback: readonly GuidelineRecommendation[],
  limit: number,
): GuidelineRecommendation[] {
  const boundedLimit = clampLimit(limit);
  const merged: GuidelineRecommendation[] = [];
  const seen = new Set<string>();

  for (const recommendation of primary) {
    if (seen.has(recommendation.guidelineId)) {
      continue;
    }
    seen.add(recommendation.guidelineId);
    merged.push({
      guidelineId: recommendation.guidelineId,
      rationale: recommendation.rationale,
      confidence: clampConfidence(recommendation.confidence),
    });
    if (merged.length >= boundedLimit) {
      return merged;
    }
  }

  for (const recommendation of fallback) {
    if (seen.has(recommendation.guidelineId)) {
      continue;
    }
    seen.add(recommendation.guidelineId);
    merged.push({
      guidelineId: recommendation.guidelineId,
      rationale: recommendation.rationale,
      confidence: clampConfidence(recommendation.confidence),
    });
    if (merged.length >= boundedLimit) {
      break;
    }
  }

  return merged;
}

function normalizeRecommendation(
  candidate: unknown,
  order: number,
  lookup: GuidelineLookup,
): RankedRecommendation | null {
  if (!candidate || typeof candidate !== "object") {
    return null;
  }

  const record = candidate as Record<string, unknown>;
  const rawGuidelineId = readGuidelineIdentifier(record);
  if (!rawGuidelineId) {
    return null;
  }

  const guidelineId = resolveGuidelineId(rawGuidelineId, lookup);
  if (!guidelineId) {
    return null;
  }

  const rationale =
    typeof record.rationale === "string" && record.rationale.trim().length > 0
      ? record.rationale.trim()
      : "Matched based on patient summary";

  return {
    guidelineId,
    rationale,
    confidence: normalizeConfidence(record.confidence),
    order,
  };
}

function readGuidelineIdentifier(
  record: Record<string, unknown>,
): string | null {
  const candidateKeys = ["guidelineId", "guideline", "id", "name"] as const;
  for (const key of candidateKeys) {
    const value = record[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return null;
}

function normalizeConfidence(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return clampConfidence(value);
  }
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return clampConfidence(parsed);
    }
  }
  return 0;
}

function clampConfidence(value: number): number {
  const bounded = Math.max(0, Math.min(1, value));
  return Math.round(bounded * 100) / 100;
}

function clampLimit(limit: number): number {
  return Math.max(1, Math.min(limit, MAX_GUIDELINE_RECOMMENDATIONS));
}

function extractRecommendationArray(parsed: unknown, depth = 0): unknown[] {
  return inspectGuidelineRecommendationPayload(parsed, depth).candidates;
}

export function inspectGuidelineRecommendationPayload(
  parsed: unknown,
  depth = 0,
): GuidelineRecommendationPayloadInspection {
  if (Array.isArray(parsed)) {
    return { recognized: true, candidates: parsed };
  }

  if (!parsed || typeof parsed !== "object" || depth > 2) {
    return { recognized: false, candidates: [] };
  }

  const record = parsed as Record<string, unknown>;
  if (readGuidelineIdentifier(record)) {
    return { recognized: true, candidates: [record] };
  }

  for (const key of RECOMMENDATION_CONTAINER_KEYS) {
    const candidate = record[key];
    if (Array.isArray(candidate)) {
      return { recognized: true, candidates: candidate };
    }
  }

  for (const key of RECOMMENDATION_CONTAINER_KEYS) {
    const candidate = record[key];
    if (!candidate || typeof candidate !== "object") {
      continue;
    }
    const nested = inspectGuidelineRecommendationPayload(candidate, depth + 1);
    if (nested.recognized) {
      return nested;
    }
  }

  return { recognized: false, candidates: [] };
}

function createGuidelineLookup(
  guidelineNames: readonly string[],
): GuidelineLookup {
  const exact = new Set<string>(guidelineNames);
  const lower = new Map<string, string>();
  const normalized = new Map<string, string | null>();

  for (const guidelineId of guidelineNames) {
    lower.set(guidelineId.toLowerCase(), guidelineId);

    const key = normalizeGuidelineIdentifier(guidelineId);
    const existing = normalized.get(key);
    if (existing === undefined) {
      normalized.set(key, guidelineId);
    } else if (existing !== guidelineId) {
      normalized.set(key, null);
    }

    for (const alias of getGuidelineAliasSearchPhrases(guidelineId)) {
      const aliasKey = normalizeGuidelineIdentifier(alias);
      const aliasExisting = normalized.get(aliasKey);
      if (aliasExisting === undefined) {
        normalized.set(aliasKey, guidelineId);
      } else if (aliasExisting !== guidelineId) {
        normalized.set(aliasKey, null);
      }
    }
  }

  return { exact, lower, normalized };
}

function resolveGuidelineId(
  rawGuidelineId: string,
  lookup: GuidelineLookup,
): string | null {
  const trimmed = rawGuidelineId.trim();
  if (trimmed.length === 0) {
    return null;
  }

  if (lookup.exact.has(trimmed)) {
    return trimmed;
  }

  const canonicalMatch = resolveCanonicalGuidelineId(trimmed, [
    ...lookup.exact,
  ]);
  if (canonicalMatch) {
    return canonicalMatch;
  }

  const lowerMatch = lookup.lower.get(trimmed.toLowerCase());
  if (lowerMatch) {
    return lowerMatch;
  }

  const normalizedMatch = lookup.normalized.get(
    normalizeGuidelineIdentifier(trimmed),
  );
  if (!normalizedMatch) {
    return null;
  }
  return normalizedMatch;
}

function scoreGuidelineAgainstSummary(
  guidelineId: string,
  summaryTokens: ReadonlySet<string>,
): number {
  const tokens = [
    ...tokenizeGuidelineIdentifier(guidelineId),
    ...getGuidelineAliasSearchPhrases(guidelineId).flatMap((alias) =>
      tokenizeGuidelineIdentifier(alias),
    ),
  ];
  let score = 0;
  const seen = new Set<string>();

  for (const token of tokens) {
    if (seen.has(token)) {
      continue;
    }
    seen.add(token);
    if (summaryTokens.has(token)) {
      score += token.length;
    }
  }

  return score;
}
