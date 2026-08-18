import type { TrialCandidate, TrialCandidateAssessment } from "./contracts";

const canonicalRanks = new WeakMap<TrialCandidate, number>();

export function getCanonicalExportRank(
  candidate: TrialCandidate,
  fallbackRank: number,
): number {
  return canonicalRanks.get(candidate) ?? fallbackRank;
}

export function scopeAssessmentCandidates(
  assessment: TrialCandidateAssessment,
  candidateIds: readonly string[],
): TrialCandidateAssessment {
  assessment.candidates.forEach((candidate, index) => {
    canonicalRanks.set(candidate, index + 1);
  });
  if (candidateIds.length === 0) return assessment;
  if (candidateIds.length > 100) {
    throw new Error("invalid-candidate-shortlist");
  }
  const requested = new Set(candidateIds);
  const available = new Set(
    assessment.candidates.map((candidate) => candidate.id),
  );
  if ([...requested].some((candidateId) => !available.has(candidateId))) {
    throw new Error("invalid-candidate-shortlist");
  }
  return {
    ...assessment,
    candidates: assessment.candidates.filter((candidate) =>
      requested.has(candidate.id),
    ),
    portfolio: assessment.portfolio.filter((candidate) =>
      requested.has(candidate.id),
    ),
  };
}
