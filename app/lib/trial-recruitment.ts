export function trialRecruitment(status?: string | null) {
  const key = status
    ?.replace(/[_,-]+/gu, " ")
    .trim()
    .replace(/\s+/gu, " ")
    .toLowerCase();
  switch (key) {
    case "recruiting":
      return "open";
    case "not yet recruiting":
      return "planned";
    case "enrolling by invitation":
      return "invitation";
    case "active not recruiting":
    case "terminated":
    case "suspended":
    case "completed":
    case "withdrawn":
    case "no longer available":
      return "closed";
    default:
      return "unknown";
  }
}

type SiteFilter = {
  countries?: string[];
  siteIds?: string[];
  recruitmentStatuses?: string[];
  maximumDistanceKm?: number;
};
type SiteEvidence = {
  id: string;
  country?: string;
  status: string;
  distanceKm?: number;
};

// Never combine the country of one site with the recruitment or distance
// of a different site in the same study.
export function matchesTrialSites(sites: SiteEvidence[], filters: SiteFilter) {
  if (
    !filters.countries?.length &&
    !filters.siteIds?.length &&
    !filters.recruitmentStatuses?.length &&
    filters.maximumDistanceKm === undefined
  )
    return true;
  return sites.some(
    (site) =>
      (!filters.countries?.length ||
        (site.country && filters.countries.includes(site.country))) &&
      (!filters.siteIds?.length || filters.siteIds.includes(site.id)) &&
      (!filters.recruitmentStatuses?.length ||
        filters.recruitmentStatuses.includes(site.status)) &&
      (filters.maximumDistanceKm === undefined ||
        (site.distanceKm !== undefined &&
          site.distanceKm <= filters.maximumDistanceKm)),
  );
}
