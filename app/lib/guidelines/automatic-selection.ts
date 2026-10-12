export const AUTOMATIC_GUIDELINE_CONFIDENCE = 0.85;
export const AUTOMATIC_GUIDELINE_MARGIN = 0.1;
export const AUTOMATIC_GUIDELINE_CANDIDATE_LIMIT = 3;

type Candidate = { guidelineId: string; confidence: number; rationale: string };

/** Relevance scores are model estimates, not calibrated probabilities. */
export function chooseAutomaticGuideline(candidates: readonly Candidate[]) {
  const ranked = candidates
    .filter(
      (candidate) =>
        candidate.guidelineId.trim() &&
        candidate.rationale.trim() &&
        Number.isFinite(candidate.confidence) &&
        candidate.confidence >= 0 &&
        candidate.confidence <= 1,
    )
    .sort((a, b) => b.confidence - a.confidence);
  const best = ranked[0];
  if (!best || best.confidence < AUTOMATIC_GUIDELINE_CONFIDENCE) return null;
  const alternative = ranked.find(
    (candidate) => candidate.guidelineId !== best.guidelineId,
  );
  if (
    alternative &&
    best.confidence - alternative.confidence <
      AUTOMATIC_GUIDELINE_MARGIN - Number.EPSILON
  )
    return null;
  return best.guidelineId;
}
