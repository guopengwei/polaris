export type TrialMatchingJobStatus =
  | "pending"
  | "queued"
  | "processing"
  | "completed"
  | "failed";

export type TrialMatchingProgress = {
  percent: number;
  phase: "waiting" | "searching" | "analyzing" | "saving" | "done" | "error";
};

/**
 * Compute real progress from job state.
 *
 * Layout: 0-10 waiting | 10-40 searching | 40-95 analyzing | 95-100 saving
 *
 * During "processing", liveMatchCount tracks how many trial records have been
 * written so far. The first batch (provisional heuristic matches) lands quickly
 * at ~10-40%. The LLM assessment phase then rewrites them, which we approximate
 * by comparing liveMatchCount against assessmentLimit.
 */
export function getTrialMatchingProgress(
  status: TrialMatchingJobStatus,
  liveMatchCount = 0,
  assessmentLimit = 100,
): TrialMatchingProgress {
  switch (status) {
    case "pending":
      return { percent: 3, phase: "waiting" };
    case "queued":
      return { percent: 8, phase: "waiting" };
    case "processing": {
      if (liveMatchCount === 0) {
        return { percent: 12, phase: "searching" };
      }
      const limit = Math.max(assessmentLimit, 1);
      const ratio = Math.min(liveMatchCount / limit, 1);
      // Map ratio 0→40, 1→95
      const percent = Math.round(40 + ratio * 55);
      return {
        percent: Math.min(percent, 95),
        phase: ratio < 1 ? "analyzing" : "saving",
      };
    }
    case "completed":
      return { percent: 100, phase: "done" };
    case "failed":
      return { percent: 0, phase: "error" };
    default:
      return { percent: 0, phase: "waiting" };
  }
}

/** @deprecated Use getTrialMatchingProgress instead */
export function getTrialMatchingJobProgress(
  status: TrialMatchingJobStatus,
): number {
  return getTrialMatchingProgress(status).percent;
}

const PHASE_SORT_ORDER = [
  "I",
  "I/II",
  "II",
  "II/III",
  "III",
  "III/IV",
  "IV",
] as const;

type NormalizedPhase = (typeof PHASE_SORT_ORDER)[number];

export function extractCountryFromLocation(
  location: string | null,
): string | null {
  return extractCountriesFromLocation(location)[0] ?? null;
}

export function extractCountriesFromLocation(
  location: string | null,
): string[] {
  if (!location) return [];

  const countries = new Map<string, string>();
  const locationSummaries = location
    .split(";")
    .map((summary) => summary.trim())
    .filter((summary) => summary && !/^\+\d+\s+more$/i.test(summary));

  for (const summary of locationSummaries) {
    const parts = summary
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const country = parts.at(-1);
    if (!country) continue;
    const key = country.toLowerCase();
    if (!countries.has(key)) {
      countries.set(key, country);
    }
  }

  return Array.from(countries.values());
}

export function locationMatchesCountry(
  location: string | null,
  country: string,
): boolean {
  const normalizedCountry = country.trim().toLowerCase();
  if (!normalizedCountry) return false;
  return extractCountriesFromLocation(location).some(
    (locationCountry) => locationCountry.toLowerCase() === normalizedCountry,
  );
}

export function normalizeTrialPhase(
  phase: string | null | undefined,
): string | null {
  if (!phase) return null;
  const lower = phase.toLowerCase().trim();
  const cleaned = lower.replace(/^phase\s*/i, "");

  if (cleaned === "1" || cleaned === "i") return "I";
  if (cleaned === "2" || cleaned === "ii") return "II";
  if (cleaned === "3" || cleaned === "iii") return "III";
  if (cleaned === "4" || cleaned === "iv") return "IV";
  if (/1.*2|i.*ii/i.test(cleaned)) return "I/II";
  if (/2.*3|ii.*iii/i.test(cleaned)) return "II/III";
  if (/3.*4|iii.*iv/i.test(cleaned)) return "III/IV";

  return phase;
}

export function phaseComparator(a: string, b: string): number {
  const aIndex = PHASE_SORT_ORDER.indexOf(a as NormalizedPhase);
  const bIndex = PHASE_SORT_ORDER.indexOf(b as NormalizedPhase);
  if (aIndex === -1 && bIndex === -1) return a.localeCompare(b);
  if (aIndex === -1) return 1;
  if (bIndex === -1) return -1;
  return aIndex - bIndex;
}

function isNormalizedPhase(value: string): value is NormalizedPhase {
  return (PHASE_SORT_ORDER as readonly string[]).includes(value);
}

export function formatTrialPhaseLabel(
  phase: string,
  phasePrefixTemplate: string,
): string {
  if (!isNormalizedPhase(phase)) {
    return phase;
  }
  return phasePrefixTemplate.replace(/\{phase\}/g, phase);
}
