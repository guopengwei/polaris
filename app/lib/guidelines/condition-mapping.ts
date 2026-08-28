import {
  getGuidelineAliasSearchPhrases,
  resolveCanonicalGuidelineId,
  tokenizeGuidelineIdentifier,
} from "./nccn-aliases";

/** Conservative deterministic mapping. Ambiguous token matches fail closed. */
export function resolveCanonicalGuidelineForCondition(
  condition: string,
  guidelineIds: readonly string[],
): string | null {
  const exact = resolveCanonicalGuidelineId(condition, guidelineIds);
  if (exact) return exact;

  const conditionTokens = new Set(tokenizeGuidelineIdentifier(condition));
  if (conditionTokens.size === 0) return null;
  const matches = guidelineIds.filter((guidelineId) => {
    const phrases = [
      guidelineId,
      ...getGuidelineAliasSearchPhrases(guidelineId),
    ];
    return phrases.some((phrase) => {
      const tokens = tokenizeGuidelineIdentifier(phrase);
      return (
        tokens.length > 0 && tokens.every((token) => conditionTokens.has(token))
      );
    });
  });
  return matches.length === 1 ? (matches[0] ?? null) : null;
}
