import { and, desc, eq, inArray, sql } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import {
  clinicalTrialMatches,
  deepResearchRequests,
  deepResearchTrials,
} from "~/lib/database/schema";
import { en } from "~/lib/i18n/locales/en";

type ClinicalTrialMatchRecord = typeof clinicalTrialMatches.$inferSelect;
type DeepResearchTrialRecord = typeof deepResearchTrials.$inferSelect;
type DeepResearchRequestRecord = typeof deepResearchRequests.$inferSelect;

export type TrialSource = "match" | "deep_research";

export type TrialMatch = {
  id: string;
  nctId: string;
  title: string;
  phase?: string | null;
  status: string | null;
  sponsor?: string | null;
  location: string | null;
  decision: string;
  rankingScore: number;
  rationale: string | null;
  matchedCriteria: string[];
  missingInformation: string[];
  needsAssessment: boolean;
  contextHash?: string | null;
  matchedAt: string | null;
  source: TrialSource;
  matchLevel?: string | null;
  isRecruiting: boolean;
  originHint?: string | null;
};

export type TrialEligibilityStats = {
  topScore: number | null;
  averageScore: number | null;
  totalTrials: number;
  byDecision: Record<string, number>;
};

const MATCH_LEVEL_TO_SCORE: Record<string, number> = {
  high: 92,
  medium: 76,
  low: 58,
};
const DEEP_RESEARCH_DECISION = "Needs review";

export async function getPatientTrialMatches(
  patientId: string,
): Promise<TrialMatch[]> {
  const [recommendations, research] = await Promise.all([
    db.query.clinicalTrialMatches.findMany({
      where: eq(clinicalTrialMatches.patientId, patientId),
      orderBy: (trial, { desc: orderDesc }) => [
        orderDesc(trial.rankingScore),
        orderDesc(trial.matchedAt),
      ],
    }),
    fetchDeepResearchTrials(patientId),
  ]);

  const normalizedRecommendations = recommendations.map((trial) =>
    normalizeMatch(trial),
  );

  const normalizedResearch = research.map(({ trial, request }) =>
    normalizeResearchTrial(trial, request),
  );

  return dedupeTrialsByNctId([
    ...normalizedRecommendations,
    ...normalizedResearch,
  ]).sort((a, b) => (b.rankingScore ?? 0) - (a.rankingScore ?? 0));
}

export async function getPatientTrialMatchById(
  patientId: string,
  trialId: string,
): Promise<TrialMatch | null> {
  const match = await db.query.clinicalTrialMatches.findFirst({
    where: and(
      eq(clinicalTrialMatches.id, trialId),
      eq(clinicalTrialMatches.patientId, patientId),
    ),
  });

  return match ? normalizeMatch(match) : null;
}

export async function getPatientTrialDetail(
  patientId: string,
  nctId: string,
): Promise<TrialMatch | null> {
  const normalizedNctId = nctId.trim().toUpperCase();

  const match = await db.query.clinicalTrialMatches.findFirst({
    where: and(
      eq(clinicalTrialMatches.patientId, patientId),
      sql`upper(${clinicalTrialMatches.nctId}) = ${normalizedNctId}`,
    ),
    orderBy: (table, { desc: orderDesc }) => [
      orderDesc(table.rankingScore),
      orderDesc(table.matchedAt),
    ],
  });
  if (match) {
    return normalizeMatch(match);
  }

  const deepResearchTrial = await db
    .select({
      trial: deepResearchTrials,
      request: deepResearchRequests,
    })
    .from(deepResearchTrials)
    .innerJoin(
      deepResearchRequests,
      eq(deepResearchTrials.requestId, deepResearchRequests.id),
    )
    .where(
      and(
        eq(deepResearchRequests.patientId, patientId),
        sql`upper(${deepResearchTrials.nctId}) = ${normalizedNctId}`,
      ),
    )
    .orderBy(desc(deepResearchTrials.createdAt))
    .limit(1);

  const candidate = deepResearchTrial[0];
  if (!candidate) {
    return null;
  }
  return normalizeResearchTrial(candidate.trial, candidate.request);
}

export function computeTrialEligibilityStats(
  trials: TrialMatch[],
): TrialEligibilityStats {
  if (trials.length === 0) {
    return {
      topScore: null,
      averageScore: null,
      totalTrials: 0,
      byDecision: {},
    };
  }

  let totalScore = 0;
  let counted = 0;
  const byDecision: Record<string, number> = {};
  let topScore: number | null = null;

  for (const trial of trials) {
    if (typeof trial.rankingScore === "number") {
      totalScore += trial.rankingScore;
      counted += 1;
      if (topScore == null || trial.rankingScore > topScore) {
        topScore = trial.rankingScore;
      }
    }
    const decisionKey = trial.decision ?? "unsorted";
    byDecision[decisionKey] = (byDecision[decisionKey] ?? 0) + 1;
  }

  return {
    topScore,
    averageScore: counted > 0 ? Math.round(totalScore / counted) : null,
    totalTrials: trials.length,
    byDecision,
  };
}

export function buildTrialShareSummary({
  patientName,
  patientNameFallback = en.common.labels.patient,
  copy = DEFAULT_TRIAL_SHARE_SUMMARY_COPY,
  trials,
  selectedIds,
}: {
  patientName?: string | null;
  patientNameFallback?: string;
  copy?: TrialShareSummaryCopy;
  trials: TrialMatch[];
  selectedIds: string[];
}): string {
  const selectedSet = new Set(selectedIds);

  if (selectedIds.length === 0) {
    throw new Error("trial-selection-required");
  }

  const selectedTrials = trials.filter((trial) => selectedSet.has(trial.id));

  if (selectedTrials.length === 0) {
    throw new Error("trial-selection-mismatch");
  }

  const name =
    patientName && patientName.trim().length > 0
      ? patientName.trim()
      : patientNameFallback;
  const lines: string[] = [formatTemplate(copy.titleTemplate, { name }), ""];

  for (const trial of selectedTrials) {
    const summaryParts = [
      formatTemplate(copy.scoreTemplate, { score: String(trial.rankingScore) }),
      trial.status
        ? formatTemplate(copy.statusTemplate, { status: trial.status })
        : null,
      trial.location
        ? formatTemplate(copy.locationTemplate, { location: trial.location })
        : null,
      trial.sponsor
        ? formatTemplate(copy.sponsorTemplate, { sponsor: trial.sponsor })
        : null,
      trial.matchedCriteria.length
        ? formatTemplate(copy.matchedTemplate, {
            criteria: trial.matchedCriteria.join(", "),
          })
        : null,
      trial.missingInformation.length
        ? formatTemplate(copy.missingTemplate, {
            items: trial.missingInformation.join(", "),
          })
        : null,
      trial.rationale ?? null,
    ].filter((entry): entry is string => Boolean(entry));

    lines.push(
      formatTemplate(copy.trialLineTemplate, {
        title: trial.title,
        nctId: trial.nctId,
        details: summaryParts.join(" "),
      }),
    );
  }

  lines.push("", copy.footer);

  return lines.join("\n");
}

export type TrialShareSummaryCopy = {
  titleTemplate: string;
  trialLineTemplate: string;
  scoreTemplate: string;
  statusTemplate: string;
  locationTemplate: string;
  sponsorTemplate: string;
  matchedTemplate: string;
  missingTemplate: string;
  footer: string;
};

const DEFAULT_TRIAL_SHARE_SUMMARY_COPY: TrialShareSummaryCopy =
  en.dashboard.trials.shareSummary;

function formatTemplate(template: string, values: Record<string, string>) {
  return Object.entries(values).reduce(
    (result, [key, value]) => result.replaceAll(`{${key}}`, value),
    template,
  );
}

async function fetchDeepResearchTrials(patientId: string) {
  const requests = await db.query.deepResearchRequests.findMany({
    where: eq(deepResearchRequests.patientId, patientId),
  });
  if (requests.length === 0) {
    return [];
  }

  const requestIds = requests.map((req) => req.id);
  const trials = await db
    .select()
    .from(deepResearchTrials)
    .where(inArray(deepResearchTrials.requestId, requestIds))
    .orderBy(desc(deepResearchTrials.createdAt));

  const requestLookup = new Map<string, DeepResearchRequestRecord>();
  for (const request of requests) {
    requestLookup.set(request.id, request);
  }

  return trials
    .map((trial) => {
      const request = requestLookup.get(trial.requestId);
      if (!request) return null;
      return { trial, request };
    })
    .filter(
      (
        entry,
      ): entry is {
        trial: DeepResearchTrialRecord;
        request: DeepResearchRequestRecord;
      } => entry !== null,
    );
}

function normalizeMatch(trial: ClinicalTrialMatchRecord): TrialMatch {
  const matchedCriteriaRaw = parseJsonArray(trial.matchedCriteria);
  const { originHint, filtered } = extractOriginHint(matchedCriteriaRaw);
  const missingInformation = parseJsonArray(trial.missingInformation);
  const needsAssessment = resolveNeedsAssessment({
    rationale: trial.rationale,
    missingInformation,
  });
  return {
    id: trial.id,
    nctId: trial.nctId,
    title: trial.trialTitle,
    phase: trial.phase,
    status: trial.trialStatus,
    sponsor: trial.sponsor,
    location: trial.location,
    decision: trial.decision,
    rankingScore: sanitizeScore(trial.rankingScore),
    rationale: trial.rationale,
    matchedCriteria: filtered,
    missingInformation,
    needsAssessment,
    contextHash: trial.contextHash,
    matchedAt: toIsoString(trial.matchedAt),
    source: "match",
    isRecruiting: isRecruitingStatus(trial.trialStatus),
    originHint,
  };
}

function normalizeResearchTrial(
  trial: DeepResearchTrialRecord,
  request: DeepResearchRequestRecord,
): TrialMatch {
  const inferredScore = trial.matchLevel
    ? (MATCH_LEVEL_TO_SCORE[trial.matchLevel] ?? 68)
    : 68;

  const matchCriteria = trial.rationale
    ? extractCriteriaFromText(trial.rationale)
    : [];
  const { originHint, filtered } = extractOriginHint(matchCriteria);

  return {
    id: trial.id,
    nctId: trial.nctId,
    title: trial.title,
    phase: trial.phase,
    status: trial.status,
    sponsor: trial.sponsor,
    location: trial.location,
    decision: DEEP_RESEARCH_DECISION,
    rankingScore: inferredScore,
    rationale: trial.rationale ?? request.topic ?? null,
    matchedCriteria: filtered,
    missingInformation: [],
    needsAssessment: false,
    contextHash: request.traceId ?? null,
    matchedAt: toIsoString(request.completedAt ?? request.updatedAt),
    source: "deep_research",
    matchLevel: trial.matchLevel ?? null,
    isRecruiting: isRecruitingStatus(trial.status),
    originHint: originHint ?? "Deep research request",
  };
}

function resolveNeedsAssessment(input: {
  rationale: string | null | undefined;
  missingInformation: string[];
}): boolean {
  const rationale = input.rationale?.trim();
  if (!rationale) {
    return true;
  }
  const normalizedRationale = rationale.toLowerCase();
  if (normalizedRationale.startsWith("manual review required")) {
    return true;
  }
  if (normalizedRationale === "unable to assess eligibility automatically") {
    return true;
  }
  return input.missingInformation.some(
    (entry) => entry.trim().toLowerCase() === "manual review required",
  );
}

const RECRUITING_STATUS_LABELS = new Set(
  [
    "recruiting",
    "enrolling by invitation",
    "not yet recruiting",
    "available",
  ].map((label) => label.toLowerCase()),
);

function isRecruitingStatus(status: string | null | undefined): boolean {
  if (!status) {
    return false;
  }
  return RECRUITING_STATUS_LABELS.has(status.trim().toLowerCase());
}

function extractOriginHint(criteria: string[]): {
  originHint: string | null;
  filtered: string[];
} {
  let originHint: string | null = null;
  const filtered: string[] = [];

  for (const entry of criteria) {
    if (
      originHint === null &&
      entry.toLowerCase().startsWith("search origin:")
    ) {
      originHint = entry.replace(/search origin:/i, "").trim() || null;
    } else {
      filtered.push(entry);
    }
  }

  return { originHint, filtered };
}

function dedupeTrialsByNctId(trials: TrialMatch[]) {
  const byNctId = new Map<string, TrialMatch>();

  for (const trial of trials) {
    const normalizedId =
      trial.nctId?.trim().toUpperCase() || `internal-${trial.id}`;
    const existing = byNctId.get(normalizedId);

    if (!existing) {
      byNctId.set(normalizedId, trial);
      continue;
    }

    if (existing.source === "match" && trial.source !== "match") {
      continue;
    }

    if (trial.source === "match" && existing.source !== "match") {
      byNctId.set(normalizedId, trial);
      continue;
    }

    if ((trial.rankingScore ?? 0) > (existing.rankingScore ?? 0)) {
      byNctId.set(normalizedId, trial);
    }
  }

  return Array.from(byNctId.values());
}

function parseJsonArray(value: string | null | undefined) {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map((entry) => String(entry)) : [];
  } catch {
    return [];
  }
}

function toIsoString(value: number | Date | null | undefined) {
  if (value == null) return null;
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "number") {
    const millis = value < 1_000_000_000_000 ? value * 1000 : value;
    return new Date(millis).toISOString();
  }
  return null;
}

function sanitizeScore(value: number | null | undefined) {
  if (typeof value !== "number" || Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function extractCriteriaFromText(input: string) {
  if (!input) return [];
  const delimiter = /[,.;]/;
  return input
    .split(delimiter)
    .map((fragment) => fragment.trim())
    .filter((fragment) => fragment.length > 0);
}
