import { z } from "zod";
import { trialRecruitment } from "./trial-recruitment";

export const trialSearchTermsSchema = z.object({
  condition: z.string(),
  biomarkers: z.array(z.string()),
  location: z.string(),
  conditionKeywords: z.array(z.string()),
  keywords: z.array(z.string()),
  mutationKeywords: z.array(z.string()),
  cancerSubtype: z.string().optional(),
  negativeKeywords: z.array(z.string()),
  staging: z.string().optional(),
  treatmentStatus: z.string().optional(),
  demographics: z.object({
    sex: z.enum(["male", "female", "other"]).optional(),
    minAge: z.number().finite().optional(),
    maxAge: z.number().finite().optional(),
  }),
});

export const trialSiteSchema = z.object({
  facility: z.string().optional(),
  city: z.string().optional(),
  region: z.string().optional(),
  country: z.string().optional(),
  status: z.string(),
});
export type TrialSite = z.infer<typeof trialSiteSchema>;
const policySchema = z.object({
  searchTerms: trialSearchTermsSchema,
  strictLocation: z.boolean(),
});
export type TrialRankingPolicy = z.infer<typeof policySchema>;

// Keep site and policy evidence in the same immutable row as the score.
// Historical arrays remain readable but cannot supply an original policy.
const rankingSchema = z.object({
  version: z.literal("trial-ranking/2"),
  policy: policySchema.optional(),
  sites: z.array(trialSiteSchema),
  factors: z.array(
    z.object({
      factor: z.string(),
      score: z.number().finite(),
      evidence_refs: z.array(z.string()),
    }),
  ),
});

export function serializeTrialRanking(
  factors: z.infer<typeof rankingSchema>["factors"] = [],
  sites: TrialSite[] = [],
  policy?: TrialRankingPolicy,
) {
  return JSON.stringify(
    rankingSchema.parse({ version: "trial-ranking/2", factors, sites, policy }),
  );
}

export function readTrialRanking(value: string | null) {
  if (!value?.trimStart().startsWith("{")) return null;
  try {
    return rankingSchema.parse(JSON.parse(value));
  } catch {
    return null;
  }
}

// Study-level freshness is a prerequisite, never a substitute for explicit
// site recruitment. Match the 30-day report staleness boundary.
export function siteFreshness(
  date: Date | string | null | undefined,
  now = Date.now(),
) {
  const instant =
    date instanceof Date ? date.getTime() : Date.parse(date ?? "");
  if (!Number.isFinite(instant) || instant > now) return "unverified";
  return now - instant > 30 * 86_400_000 ? "stale" : "current";
}
export function openRegistrySites(trial: {
  sites?: TrialSite[];
  registryUpdatedAt?: Date | string | null;
  status?: string | null;
}) {
  if (
    siteFreshness(trial.registryUpdatedAt) !== "current" ||
    trialRecruitment(trial.status) !== "open"
  )
    return [];
  return (trial.sites ?? []).filter(
    (site) => trialRecruitment(site.status) === "open",
  );
}

export function registryLocationSummary(input: {
  sites?: TrialSite[];
  registryUpdatedAt?: Date | string | null;
  location?: string | null;
}) {
  const freshness = siteFreshness(input.registryUpdatedAt);
  const sites = input.sites ?? [];
  if (!sites.length)
    return [input.location, "Local recruitment unverified"]
      .filter(Boolean)
      .join(" · ");
  const labels = new Set(
    sites.map((site) => {
      const name =
        [site.city, site.region, site.country].filter(Boolean).join(", ") ||
        site.facility ||
        "Unknown site";
      return (
        name +
        " [" +
        (freshness === "current"
          ? site.status || "unknown"
          : `${freshness} · local recruitment unverified`) +
        "]"
      );
    }),
  );
  return Array.from(labels).join("; ");
}

// Do not infer screening from discovery text. Historical deferred rows could
// store hits from any part of a registry entry (even exclusion criteria) in
// matched_criteria. Rebuild the display list from the same bound findings for
// lists, shares, assistant context and PDFs; never trust that text column.
export function trialNeedsAssessment(row: {
  decision: string;
  criteriaAssessments: string | null;
}) {
  return (
    row.decision === "Not Assessed" ||
    row.decision === "Error" ||
    (row.decision === "More Information Needed" &&
      row.criteriaAssessments == null)
  );
}

const inclusionMatch = z.object({
  criterion: z.string().trim().min(1),
  criterion_kind: z.literal("inclusion"),
  result: z.literal("met"),
  patient_evidence_refs: z.array(z.string()),
});

export function matchedInclusionCriteria(row: {
  decision: string;
  criteriaAssessments: string | null;
}) {
  if (trialNeedsAssessment(row) || !row.criteriaAssessments) return [];
  try {
    const findings: unknown = JSON.parse(row.criteriaAssessments);
    if (!Array.isArray(findings)) return [];
    const matched = new Set<string>();
    for (const finding of findings) {
      const parsed = inclusionMatch.safeParse(finding);
      if (
        parsed.success &&
        parsed.data.patient_evidence_refs.some((ref) =>
          /^patient:1:line:\d+:\d{4}-\d\d-\d\d:[a-z0-9]+:(?:positive|negative)$/u.test(
            ref,
          ),
        )
      )
        matched.add(parsed.data.criterion);
    }
    return Array.from(matched);
  } catch {
    return [];
  }
}
