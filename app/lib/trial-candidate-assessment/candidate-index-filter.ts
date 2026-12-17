import type { trialCandidateAssessmentCandidateIndex } from "~/lib/database/schema";
import { matchesTrialSites } from "~/lib/trial-recruitment";
import type { CandidateFilters } from "./presentation";

export function indexMatchesFilters(
  row: typeof trialCandidateAssessmentCandidateIndex.$inferSelect,
  filters: CandidateFilters,
  parseStringArray: (value: string) => string[],
): boolean {
  const includes = (encoded: string, requested: string[] | undefined) => {
    if (!requested?.length) return true;
    const values = parseStringArray(encoded);
    return values.some((value) => requested.includes(value));
  };
  const siteMatches = () => {
    if (row.siteIds.startsWith("{")) {
      // Digest-verified compact site tuples avoid fetching artifacts or
      // joining unrelated sites while filtering a paginated result.
      return matchesTrialSites(JSON.parse(row.siteIds).sites, filters);
    }
    // Prior indexes hold independent arrays. They cannot establish a
    // conjunction of site constraints for a multi-site study.
    const siteIds = parseStringArray(row.siteIds);
    const selectors = [
      filters.countries?.length,
      filters.siteIds?.length,
      filters.recruitmentStatuses?.length,
      filters.maximumDistanceKm !== undefined,
    ].filter(Boolean);
    return (
      (selectors.length <= 1 || siteIds.length === 1) &&
      includes(row.countries, filters.countries) &&
      includes(row.siteIds, filters.siteIds) &&
      includes(row.recruitmentStatuses, filters.recruitmentStatuses) &&
      (filters.maximumDistanceKm === undefined ||
        (row.minimumDistanceKm !== null &&
          row.minimumDistanceKm <= filters.maximumDistanceKm))
    );
  };
  return (
    (!filters.query?.trim() ||
      Boolean(
        row.title
          ?.toLocaleLowerCase("en-US")
          .includes(filters.query.trim().toLocaleLowerCase("en-US")),
      ) ||
      row.candidateId
        .toLocaleLowerCase("en-US")
        .includes(filters.query.trim().toLocaleLowerCase("en-US")) ||
      Boolean(
        row.sourceRecordId
          ?.toLocaleLowerCase("en-US")
          .includes(filters.query.trim().toLocaleLowerCase("en-US")),
      )) &&
    (!filters.tiers?.length ||
      filters.tiers.some((tier) => tier === row.reviewTier)) &&
    (!filters.screeningOutlooks?.length ||
      (row.screeningOutlook !== null &&
        filters.screeningOutlooks.includes(row.screeningOutlook))) &&
    includes(row.criterionStates, filters.criterionStates) &&
    includes(row.phases, filters.phases) &&
    (!filters.sources?.length || filters.sources.includes(row.source)) &&
    (!filters.freshness?.length || filters.freshness.includes(row.freshness)) &&
    (!filters.states?.length ||
      filters.states.some((state) => state === row.accountingState)) &&
    siteMatches() &&
    includes(row.interventionNames, filters.interventionNames) &&
    includes(row.modalities, filters.modalities) &&
    includes(row.mechanisms, filters.mechanisms) &&
    (!filters.preferenceFit?.length ||
      filters.preferenceFit.some((value) => value === row.preferenceFit)) &&
    (!filters.lifecycles?.length ||
      filters.lifecycles.some((value) => value === row.lifecycle))
  );
}
