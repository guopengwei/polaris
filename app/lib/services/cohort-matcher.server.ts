import { and, asc, eq, gt, inArray } from "drizzle-orm";
import { nanoid } from "nanoid";

import { db as defaultDb } from "~/lib/database/db.server";
import {
  biomarkerResults,
  campaignCohortFilters,
  campaignMatches,
  cohortRefreshProgress,
  dataCampaigns,
  patientProfiles,
} from "~/lib/database/schema";

type LoggerLike = {
  info?(message: string, meta?: Record<string, unknown>): void;
  warn?(message: string, meta?: Record<string, unknown>): void;
  error?(message: string, meta?: Record<string, unknown>): void;
  debug?(message: string, meta?: Record<string, unknown>): void;
};

type AgeRange = {
  min?: number;
  max?: number;
};

export type CohortCriteria = {
  diagnoses: string[];
  stages: string[];
  biomarkers: string[];
  ageRange?: AgeRange;
};

type EvaluatableCriteria = {
  criteria: CohortCriteria;
  source: string;
};

type PatientContext = {
  patientId: string;
  diagnosis: string | null;
  diagnosisStage: string | null;
  ageYears: number | null;
  biomarkerTokens: Set<string>;
};

type RefreshOptions = {
  db?: typeof defaultDb;
  logger?: LoggerLike;
  now?: Date;
  campaignIds?: string[];
  patientIds?: string[];
};

export type CohortMatchRefreshResult = {
  campaignsProcessed: number;
  patientsEvaluated: number;
  matchesComputed: number;
  inserted: number;
  updated: number;
  removed: number;
};

type DesiredMatch = {
  campaignId: string;
  patientId: string;
  reason: string;
};

const MATCH_REASON_PREFIX = "Matched cohort filter";
const COHORT_PAGE_SIZE = 75;

export async function refreshCampaignMatches(
  options: RefreshOptions = {},
): Promise<CohortMatchRefreshResult> {
  const database = options.db ?? defaultDb;
  const logger = options.logger;
  const now = options.now ?? new Date();

  if ((options.campaignIds?.length ?? 0) > 90) {
    const results: CohortMatchRefreshResult[] = [];
    for (let offset = 0; offset < options.campaignIds!.length; offset += 90)
      results.push(
        await refreshCampaignMatches({
          ...options,
          campaignIds: options.campaignIds!.slice(offset, offset + 90),
        }),
      );
    return results.reduce((total, row) => ({
      campaignsProcessed: total.campaignsProcessed + row.campaignsProcessed,
      patientsEvaluated: Math.max(
        total.patientsEvaluated,
        row.patientsEvaluated,
      ),
      matchesComputed: total.matchesComputed + row.matchesComputed,
      inserted: total.inserted + row.inserted,
      updated: total.updated + row.updated,
      removed: total.removed + row.removed,
    }));
  }
  const patientFilter = options.patientIds
    ? inArray(patientProfiles.patientId, options.patientIds)
    : undefined;
  let campaignFilter = eq(dataCampaigns.status, "active");
  if (options.campaignIds && options.campaignIds.length > 0) {
    const scopedFilter = and(
      campaignFilter,
      inArray(dataCampaigns.id, options.campaignIds),
    );
    if (scopedFilter) {
      campaignFilter = scopedFilter;
    }
  }

  const scheduledCampaignId =
    options.campaignIds?.length === 1 ? options.campaignIds[0] : undefined;
  const [campaigns, cohortFilters, profiles, biomarkerRows, existingMatches] =
    await Promise.all([
      database.select().from(dataCampaigns).where(campaignFilter),
      database
        .select()
        .from(campaignCohortFilters)
        .where(
          scheduledCampaignId
            ? eq(campaignCohortFilters.campaignId, scheduledCampaignId)
            : undefined,
        ),
      database.select().from(patientProfiles).where(patientFilter),
      database
        .select({
          patientId: biomarkerResults.patientId,
          biomarker: biomarkerResults.biomarker,
          stringValue: biomarkerResults.stringValue,
        })
        .from(biomarkerResults)
        .where(
          options.patientIds
            ? inArray(biomarkerResults.patientId, options.patientIds)
            : undefined,
        ),
      database
        .select()
        .from(campaignMatches)
        .where(
          and(
            scheduledCampaignId
              ? eq(campaignMatches.campaignId, scheduledCampaignId)
              : undefined,
            options.patientIds
              ? inArray(campaignMatches.patientId, options.patientIds)
              : undefined,
          ),
        ),
    ]);

  if (campaigns.length === 0 || profiles.length === 0) {
    return {
      campaignsProcessed: campaigns.length,
      patientsEvaluated: profiles.length,
      matchesComputed: 0,
      inserted: 0,
      updated: 0,
      removed: 0,
    };
  }

  const processedCampaignIds = new Set(
    campaigns.map((campaign) => campaign.id),
  );
  const filtersByCampaign = mapFiltersByCampaign(cohortFilters);
  const patientContexts = buildPatientContexts(profiles, biomarkerRows, now);

  const desiredMatches: DesiredMatch[] = [];
  for (const campaign of campaigns) {
    if (!isCampaignActive(campaign, now)) {
      continue;
    }

    const criteriaList = buildCriteriaList(
      campaign,
      filtersByCampaign.get(campaign.id) ?? [],
      logger,
    );
    if (criteriaList.length === 0) {
      logger?.warn?.("Skipping campaign with no valid cohort criteria", {
        campaignId: campaign.id,
      });
      continue;
    }

    for (const patient of patientContexts) {
      const evaluation = evaluateCriteriaList(patient, criteriaList);
      if (!evaluation) {
        continue;
      }
      desiredMatches.push({
        campaignId: campaign.id,
        patientId: patient.patientId,
        reason: buildMatchReason(evaluation.source, evaluation.reasons),
      });
    }
  }

  const existingMap = new Map<string, typeof campaignMatches.$inferSelect>();
  for (const existing of existingMatches) {
    if (!processedCampaignIds.has(existing.campaignId)) {
      continue;
    }
    existingMap.set(
      buildMatchKey(existing.campaignId, existing.patientId),
      existing,
    );
  }

  const desiredKeys = new Set<string>();
  const inserts: (typeof campaignMatches.$inferInsert)[] = [];
  const updates: { id: string; reason: string }[] = [];
  for (const match of desiredMatches) {
    const key = buildMatchKey(match.campaignId, match.patientId);
    if (desiredKeys.has(key)) {
      continue;
    }
    desiredKeys.add(key);

    const existing = existingMap.get(key);
    if (existing) {
      if (
        existing.matchReason !== match.reason ||
        existing.eligibilityStatus !== "matched"
      ) {
        updates.push({ id: existing.id, reason: match.reason });
      }
      continue;
    }

    inserts.push({
      id: nanoid(),
      campaignId: match.campaignId,
      patientId: match.patientId,
      eligibilityStatus: "matched",
      matchReason: match.reason,
      matchedAt: now,
      updatedAt: now,
    });
  }

  const removals: string[] = [];
  for (const [key, existing] of existingMap.entries()) {
    if (!desiredKeys.has(key)) {
      removals.push(existing.id);
    }
  }

  if (inserts.length || updates.length || removals.length) {
    const statements = [];

    if (updates.length) {
      for (const update of updates) {
        statements.push(
          database
            .update(campaignMatches)
            .set({
              eligibilityStatus: "matched",
              matchReason: update.reason,
              updatedAt: now,
            })
            .where(eq(campaignMatches.id, update.id)),
        );
      }
    }
    if (inserts.length) {
      for (let offset = 0; offset < inserts.length; offset += 14) {
        statements.push(
          database
            .insert(campaignMatches)
            .values(inserts.slice(offset, offset + 14))
            .onConflictDoNothing(),
        );
      }
    }
    if (removals.length) {
      for (let offset = 0; offset < removals.length; offset += 90) {
        statements.push(
          database
            .delete(campaignMatches)
            .where(
              inArray(campaignMatches.id, removals.slice(offset, offset + 90)),
            ),
        );
      }
    }

    if (statements.length > 0) {
      for (const statement of statements) {
        await statement;
      }
    }
  }

  logger?.info?.("Cohort matches refreshed", {
    campaignsProcessed: campaigns.length,
    patientsEvaluated: patientContexts.length,
    desiredMatches: desiredMatches.length,
    inserted: inserts.length,
    updated: updates.length,
    removed: removals.length,
  });

  return {
    campaignsProcessed: campaigns.length,
    patientsEvaluated: patientContexts.length,
    matchesComputed: desiredMatches.length,
    inserted: inserts.length,
    updated: updates.length,
    removed: removals.length,
  };
}

function buildMatchKey(campaignId: string, patientId: string) {
  return `${campaignId}:${patientId}`;
}

function isCampaignActive(
  campaign: typeof dataCampaigns.$inferSelect,
  now: Date,
) {
  if (!campaign.endDate) {
    return true;
  }
  const end = new Date(campaign.endDate);
  if (Number.isNaN(end.getTime())) {
    return true;
  }
  return end.getTime() >= now.getTime();
}

function mapFiltersByCampaign(
  filters: (typeof campaignCohortFilters.$inferSelect)[],
) {
  const map = new Map<string, (typeof campaignCohortFilters.$inferSelect)[]>();
  for (const filter of filters) {
    const list = map.get(filter.campaignId) ?? [];
    list.push(filter);
    map.set(filter.campaignId, list);
  }
  return map;
}

function buildCriteriaList(
  campaign: typeof dataCampaigns.$inferSelect,
  filters: (typeof campaignCohortFilters.$inferSelect)[],
  logger?: LoggerLike,
) {
  const list: EvaluatableCriteria[] = [];
  const baseCriteria = parseCohortCriteria(campaign.cohortCriteria);
  if (baseCriteria) {
    list.push({
      criteria: baseCriteria,
      source: `${campaign.title} cohort`,
    });
  }

  for (const filter of filters) {
    const parsed = parseCohortCriteria(filter.jsonFilter);
    if (!parsed) {
      logger?.warn?.("Invalid cohort filter ignored", {
        filterId: filter.id,
        campaignId: campaign.id,
      });
      continue;
    }
    list.push({
      criteria: parsed,
      source: filter.description
        ? filter.description
        : `Cohort filter ${filter.id}`,
    });
  }

  return list;
}

export function parseCohortCriteria(input: unknown): CohortCriteria | null {
  if (!input) return null;
  const raw =
    typeof input === "string"
      ? safeJsonParse<Record<string, unknown>>(input)
      : (input as Record<string, unknown> | null);
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const diagnoses = normaliseStringArray(raw.diagnosis ?? raw.diagnoses);
  const stages = normaliseStageArray(raw.stage ?? raw.stages);
  const biomarkers = normaliseStringArray(raw.biomarkers);
  const ageRange = parseAgeRange(raw.ageRange ?? raw.age_range);

  if (
    diagnoses.length === 0 &&
    stages.length === 0 &&
    biomarkers.length === 0 &&
    !ageRange
  ) {
    return null;
  }

  return {
    diagnoses,
    stages,
    biomarkers,
    ageRange: ageRange ?? undefined,
  };
}

function safeJsonParse<T>(value: string): T | null {
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function normaliseStringArray(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value
      .map((entry) =>
        typeof entry === "string" ? normaliseToken(entry) : null,
      )
      .filter((entry): entry is string => Boolean(entry));
  }
  if (typeof value === "string") {
    const token = normaliseToken(value);
    return token ? [token] : [];
  }
  return [];
}

function normaliseStageArray(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value
      .map((entry) =>
        typeof entry === "string" ? normaliseStage(entry) : null,
      )
      .filter((entry): entry is string => Boolean(entry));
  }
  if (typeof value === "string") {
    const token = normaliseStage(value);
    return token ? [token] : [];
  }
  return [];
}

function normaliseStage(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed.toUpperCase() : "";
}

function parseAgeRange(value: unknown): AgeRange | null {
  if (!value) return null;
  if (Array.isArray(value)) {
    return value.reduce<AgeRange | null>((acc, entry) => {
      const parsed = parseAgeToken(entry);
      if (!parsed) return acc;
      return mergeAgeRanges(acc, parsed);
    }, null);
  }

  if (typeof value === "object") {
    const range = value as Record<string, unknown>;
    const min = parseNumber(range.min ?? range.Min);
    const max = parseNumber(range.max ?? range.Max);
    if (min == null && max == null) {
      return null;
    }
    return { min: min ?? undefined, max: max ?? undefined };
  }

  return parseAgeToken(value);
}

function parseAgeToken(value: unknown): AgeRange | null {
  if (typeof value !== "string") return null;
  const token = value.trim();
  if (!token) return null;

  const between = token.match(/^(\d+)\s*-\s*(\d+)$/);
  if (between) {
    return {
      min: Number.parseInt(between[1] ?? "0", 10),
      max: Number.parseInt(between[2] ?? "0", 10),
    };
  }

  const minMatch = token.match(/^>=\s*(\d+)$/);
  if (minMatch) {
    return { min: Number.parseInt(minMatch[1] ?? "0", 10) };
  }

  const maxMatch = token.match(/^<=\s*(\d+)$/);
  if (maxMatch) {
    return { max: Number.parseInt(maxMatch[1] ?? "0", 10) };
  }

  return null;
}

function mergeAgeRanges(
  current: AgeRange | null,
  next: AgeRange,
): AgeRange | null {
  if (!current) return next;
  const merged: AgeRange = {
    min:
      current.min != null && next.min != null
        ? Math.max(current.min, next.min)
        : (current.min ?? next.min),
    max:
      current.max != null && next.max != null
        ? Math.min(current.max, next.max)
        : (current.max ?? next.max),
  };
  if (merged.min != null && merged.max != null && merged.min > merged.max) {
    return null;
  }
  return merged;
}

function parseNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function buildPatientContexts(
  profiles: (typeof patientProfiles.$inferSelect)[],
  biomarkers: Array<{
    patientId: string;
    biomarker: string | null;
    stringValue: string | null;
  }>,
  now: Date,
) {
  const biomarkerMap = new Map<string, Set<string>>();
  for (const row of biomarkers) {
    const tokens = getOrCreateBiomarkerSet(biomarkerMap, row.patientId);
    addBiomarkerTokens(tokens, row.biomarker, row.stringValue);
  }

  return profiles.map<PatientContext>((profile) => ({
    patientId: profile.patientId,
    diagnosis: profile.primaryDiagnosis,
    diagnosisStage: profile.diagnosisStage,
    ageYears: calculateAge(profile.dateOfBirth, now),
    biomarkerTokens: biomarkerMap.get(profile.patientId) ?? new Set(),
  }));
}

function getOrCreateBiomarkerSet(
  map: Map<string, Set<string>>,
  patientId: string,
) {
  const existing = map.get(patientId);
  if (existing) return existing;
  const next = new Set<string>();
  map.set(patientId, next);
  return next;
}

function addBiomarkerTokens(
  set: Set<string>,
  biomarker: string | null,
  stringValue: string | null,
) {
  const biomarkerToken = biomarker ? normaliseToken(biomarker) : null;
  const valueToken = stringValue ? normaliseToken(stringValue) : null;
  if (biomarkerToken) {
    set.add(biomarkerToken);
  }
  if (valueToken) {
    set.add(valueToken);
  }
  if (biomarkerToken && valueToken) {
    set.add(normaliseToken(`${biomarkerToken} ${valueToken}`));
  }
}

function calculateAge(dateOfBirth: string | null, now: Date): number | null {
  if (!dateOfBirth) return null;
  const birth = new Date(dateOfBirth);
  if (Number.isNaN(birth.getTime())) {
    return null;
  }
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - birth.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && now.getUTCDate() < birth.getUTCDate())
  ) {
    age -= 1;
  }
  return age;
}

function evaluateCriteriaList(
  patient: PatientContext,
  criteriaList: EvaluatableCriteria[],
) {
  for (const entry of criteriaList) {
    const evaluation = evaluateCriteria(patient, entry.criteria);
    if (evaluation.matched) {
      return { source: entry.source, reasons: evaluation.reasons };
    }
  }
  return null;
}

function evaluateCriteria(patient: PatientContext, criteria: CohortCriteria) {
  const reasons: string[] = [];

  if (criteria.stages.length > 0) {
    const patientStage = patient.diagnosisStage
      ? normaliseStage(patient.diagnosisStage)
      : "";
    if (!patientStage || !criteria.stages.includes(patientStage)) {
      return { matched: false, reasons: [] };
    }
    reasons.push("stage");
  }

  if (criteria.diagnoses.length > 0) {
    const diagnosis = patient.diagnosis ? patient.diagnosis.toLowerCase() : "";
    if (!diagnosis) {
      return { matched: false, reasons: [] };
    }
    const diagnosisMatch = criteria.diagnoses.some((term) =>
      diagnosis.includes(term),
    );
    if (!diagnosisMatch) {
      return { matched: false, reasons: [] };
    }
    reasons.push("diagnosis");
  }

  if (criteria.ageRange) {
    if (patient.ageYears == null) {
      return { matched: false, reasons: [] };
    }
    const { min, max } = criteria.ageRange;
    if (
      (min != null && patient.ageYears < min) ||
      (max != null && patient.ageYears > max)
    ) {
      return { matched: false, reasons: [] };
    }
    reasons.push("age");
  }

  if (criteria.biomarkers.length > 0) {
    if (patient.biomarkerTokens.size === 0) {
      return { matched: false, reasons: [] };
    }
    const biomarkerMatch = criteria.biomarkers.every((marker) =>
      hasBiomarkerToken(patient.biomarkerTokens, marker),
    );
    if (!biomarkerMatch) {
      return { matched: false, reasons: [] };
    }
    reasons.push("biomarkers");
  }

  return { matched: true, reasons };
}

function hasBiomarkerToken(tokens: Set<string>, marker: string) {
  const token = normaliseToken(marker);
  if (!token) return false;
  for (const candidate of tokens) {
    if (candidate.includes(token)) {
      return true;
    }
  }
  return false;
}

function buildMatchReason(source: string, reasons: string[]) {
  if (reasons.length === 0) {
    return `${MATCH_REASON_PREFIX} (${source})`;
  }
  return `${MATCH_REASON_PREFIX} (${source}: ${reasons.join(", ")})`;
}

function normaliseToken(value: string) {
  const trimmed = value.trim().toLowerCase();
  return trimmed.replace(/\s+/g, " ");
}

/** Advance a durable bounded scan; repeat work safely if a run dies before its checkpoint. */
export async function refreshNextCampaignMatchPage(
  options: Omit<RefreshOptions, "campaignIds" | "patientIds"> = {},
) {
  const database = options.db ?? defaultDb;
  await database
    .insert(cohortRefreshProgress)
    .values({ id: "scheduled" })
    .onConflictDoNothing();
  const progress = await database.query.cohortRefreshProgress.findFirst({
    where: eq(cohortRefreshProgress.id, "scheduled"),
  });
  if (!progress) throw new Error("cohort_progress_missing");
  let campaignId = progress.campaignId;
  let afterPatientId = progress.afterPatientId;
  if (!campaignId) {
    const first = await database.query.dataCampaigns.findFirst({
      where: eq(dataCampaigns.status, "active"),
      orderBy: asc(dataCampaigns.id),
    });
    campaignId = first?.id ?? null;
  }
  if (!campaignId)
    return {
      campaignsProcessed: 0,
      patientsEvaluated: 0,
      matchesComputed: 0,
      inserted: 0,
      updated: 0,
      removed: 0,
      checkpointAdvanced: false,
      cycleComplete: true,
    };
  const profiles = await database
    .select({ id: patientProfiles.patientId })
    .from(patientProfiles)
    .where(
      afterPatientId
        ? gt(patientProfiles.patientId, afterPatientId)
        : undefined,
    )
    .orderBy(asc(patientProfiles.patientId))
    .limit(COHORT_PAGE_SIZE + 1);
  const page = profiles.slice(0, COHORT_PAGE_SIZE);
  const result = await refreshCampaignMatches({
    ...options,
    campaignIds: [campaignId],
    patientIds: page.map((p) => p.id),
  });
  if (profiles.length <= COHORT_PAGE_SIZE) {
    const next = await database.query.dataCampaigns.findFirst({
      where: and(
        eq(dataCampaigns.status, "active"),
        gt(dataCampaigns.id, campaignId),
      ),
      orderBy: asc(dataCampaigns.id),
    });
    campaignId = next?.id ?? null;
    afterPatientId = null;
  } else afterPatientId = page.at(-1)?.id ?? null;
  const committed = await database
    .update(cohortRefreshProgress)
    .set({ campaignId, afterPatientId, revision: progress.revision + 1 })
    .where(
      and(
        eq(cohortRefreshProgress.id, progress.id),
        eq(cohortRefreshProgress.revision, progress.revision),
      ),
    )
    .returning({ revision: cohortRefreshProgress.revision });
  return {
    ...result,
    checkpointAdvanced: committed.length === 1,
    cycleComplete: campaignId === null,
  };
}
