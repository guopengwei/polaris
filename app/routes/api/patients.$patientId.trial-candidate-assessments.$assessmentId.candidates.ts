import { data } from "react-router";

import { assertPatientAccess } from "~/lib/services/patient-access.server";
import { loadTrialCandidateAssessmentCandidatePage } from "~/lib/services/trial-candidate-assessment-read.server";
import type {
  AssessmentLifecycle,
  CandidateFilters,
  FindingState,
  ReviewTier,
  TrialCandidate,
} from "~/lib/trial-candidate-assessment";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.trial-candidate-assessments.$assessmentId.candidates";

const REVIEW_TIERS = new Set<ReviewTier>([
  "review-first",
  "possible-with-questions",
  "lower-priority-or-conflicts",
]);
const ACCOUNTING_STATES = new Set<TrialCandidate["accountingState"]>([
  "featured",
  "retained",
  "deferred",
  "unresolved",
  "excluded",
]);
const FINDING_STATES = new Set<FindingState>(["met", "not_met", "unknown"]);
const LIFECYCLES = new Set<AssessmentLifecycle>([
  "current",
  "stale",
  "reassessing",
  "superseded",
  "failed",
  "legacy",
]);
const PREFERENCE_FITS = new Set<
  "aligned" | "partial" | "not-aligned" | "unknown"
>(["aligned", "partial", "not-aligned", "unknown"]);

function allowedValues<T extends string>(
  values: string[],
  allowed: Set<T>,
): T[] {
  return values.filter((value): value is T => allowed.has(value as T));
}

export async function loader({ params, request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const patientId = params.patientId;
  const assessmentId = params.assessmentId;
  if (!patientId || !assessmentId) {
    return data({ error: "assessment identifier required" }, { status: 400 });
  }
  await assertPatientAccess(user.id, user.role, patientId, "Forbidden");
  const search = new URL(request.url).searchParams;
  const maximumDistanceKm = Number(search.get("maximumDistanceKm"));
  const filters: CandidateFilters = {
    tiers: allowedValues(search.getAll("tier"), REVIEW_TIERS),
    states: allowedValues(search.getAll("state"), ACCOUNTING_STATES),
    criterionStates: allowedValues(
      search.getAll("criterionState"),
      FINDING_STATES,
    ),
    phases: search.getAll("phase"),
    sources: search.getAll("source"),
    freshness: search.getAll("freshness"),
    countries: search.getAll("country"),
    siteIds: search.getAll("siteId"),
    ...(search.has("maximumDistanceKm") &&
    Number.isFinite(maximumDistanceKm) &&
    maximumDistanceKm >= 0
      ? { maximumDistanceKm }
      : {}),
    interventionNames: search.getAll("intervention"),
    modalities: search.getAll("modality"),
    mechanisms: search.getAll("mechanism"),
    recruitmentStatuses: search.getAll("recruitmentStatus"),
    preferenceFit: allowedValues(
      search.getAll("preferenceFit"),
      PREFERENCE_FITS,
    ),
    lifecycles: allowedValues(search.getAll("lifecycle"), LIFECYCLES),
  };
  const requestedPageSize = Number(search.get("pageSize") ?? 10);
  const page = await loadTrialCandidateAssessmentCandidatePage({
    assessmentId,
    patientId,
    actorRole: user.role,
    browse: {
      filters,
      pageSize: Number.isFinite(requestedPageSize) ? requestedPageSize : 10,
      cursor: search.get("cursor"),
    },
  });
  if (!page) throw new Response(null, { status: 404 });
  return data(page, {
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
