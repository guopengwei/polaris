import {
  getGuidelineAliasSearchPhrases,
  normalizeGuidelineIdentifier,
  resolveCanonicalGuidelineId,
} from "~/lib/guidelines/nccn-aliases";

export type GuidelineRecommendation = {
  guidelineId: string;
  rationale: string;
  confidence: number;
};

const MAX_GUIDELINE_RECOMMENDATIONS = 5;
export const MIN_SELECTABLE_GUIDELINE_CONFIDENCE = 0.5;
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

export function extractGuidelineRecommendations(
  parsed: unknown,
  guidelineNames: readonly string[],
  limit: number,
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
    .filter(
      (candidate) =>
        candidate.confidence >= MIN_SELECTABLE_GUIDELINE_CONFIDENCE,
    )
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
      : null;
  const confidence = normalizeConfidence(record.confidence);
  if (!rationale || confidence === null) {
    return null;
  }

  return {
    guidelineId,
    rationale,
    confidence,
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

function normalizeConfidence(value: unknown): number | null {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 1
  ) {
    return null;
  }
  return clampConfidence(value);
}

function clampConfidence(value: number): number {
  const bounded = Math.max(0, Math.min(1, value));
  return Math.round(bounded * 100) / 100;
}

function clampLimit(limit: number): number {
  return Math.max(1, Math.min(limit, MAX_GUIDELINE_RECOMMENDATIONS));
}

function extractRecommendationArray(parsed: unknown, depth = 0): unknown[] {
  if (Array.isArray(parsed)) {
    return parsed;
  }

  if (!parsed || typeof parsed !== "object" || depth > 2) {
    return [];
  }

  const record = parsed as Record<string, unknown>;
  if (readGuidelineIdentifier(record)) {
    return [record];
  }

  for (const key of RECOMMENDATION_CONTAINER_KEYS) {
    const candidate = record[key];
    if (Array.isArray(candidate)) {
      return candidate;
    }
  }

  for (const key of RECOMMENDATION_CONTAINER_KEYS) {
    const candidate = record[key];
    if (!candidate || typeof candidate !== "object") {
      continue;
    }
    const nested = extractRecommendationArray(candidate, depth + 1);
    if (nested.length > 0) {
      return nested;
    }
  }

  return [];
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
