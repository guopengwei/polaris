import type { TrialCandidate, TrialCandidateAssessment } from "./contracts";

export type ExportScopedCandidate = TrialCandidate & {
  canonicalExportRank: number;
};

export type ExportScopedAssessment = Omit<
  TrialCandidateAssessment,
  "candidates" | "portfolio"
> & {
  candidates: ExportScopedCandidate[];
  portfolio: ExportScopedCandidate[];
};

export function getCanonicalExportRank(
  candidate: TrialCandidate,
  fallbackRank: number,
): number {
  return "canonicalExportRank" in candidate &&
    typeof candidate.canonicalExportRank === "number"
    ? candidate.canonicalExportRank
    : fallbackRank;
}

export function scopeAssessmentCandidates(
  assessment: TrialCandidateAssessment,
  candidateIds: readonly string[],
): ExportScopedAssessment {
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
  const candidates = assessment.candidates.map((candidate, index) => ({
    ...candidate,
    canonicalExportRank: index + 1,
  }));
  const scopedCandidates =
    candidateIds.length === 0
      ? candidates
      : candidates.filter((candidate) => requested.has(candidate.id));
  const candidatesById = new Map(
    candidates.map((candidate) => [candidate.id, candidate]),
  );
  return {
    ...assessment,
    candidates: scopedCandidates,
    portfolio: assessment.portfolio.flatMap((candidate) => {
      if (candidateIds.length > 0 && !requested.has(candidate.id)) return [];
      const scopedCandidate = candidatesById.get(candidate.id);
      return scopedCandidate ? [scopedCandidate] : [];
    }),
  };
}
