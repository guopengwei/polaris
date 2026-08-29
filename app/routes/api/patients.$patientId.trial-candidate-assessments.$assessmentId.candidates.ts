import { data } from "react-router";

import { assertPatientCapability } from "~/lib/services/patient-access.server";
import { loadTrialCandidateAssessmentCandidatePage } from "~/lib/services/trial-candidate-assessment-read.server";
import type {
  AssessmentLifecycle,
  CandidateFilters,
  CandidatePresentationPage,
  FindingState,
  ReviewTier,
  ScreeningOutlookState,
  TrialCandidate,
} from "~/lib/trial-candidate-assessment";
import { TrialCandidateAssessmentStoreError } from "~/lib/trial-candidate-assessment";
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
const SCREENING_OUTLOOKS = new Set<ScreeningOutlookState>([
  "strong-apparent-fit",
  "possible-fit-confirmation-needed",
  "known-conflict",
]);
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

function validatedValues<T extends string>(
  values: string[],
  allowed: Set<T>,
): T[] {
  if (values.some((value) => !allowed.has(value as T))) {
    throw new Response("unsupported-candidate-filter", { status: 400 });
  }
  return allowedValues(values, allowed);
}

export async function loader({ params, request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const patientId = params.patientId;
  const assessmentId = params.assessmentId;
  if (!patientId || !assessmentId) {
    return data({ error: "assessment_identifier_required" }, { status: 400 });
  }
  await assertPatientCapability(
    user.id,
    patientId,
    "clinical-report.read",
    "Forbidden",
  );
  const search = new URL(request.url).searchParams;
  const maximumDistanceKm = Number(search.get("maximumDistanceKm"));
  if (
    search.has("maximumDistanceKm") &&
    (!Number.isFinite(maximumDistanceKm) || maximumDistanceKm < 0)
  ) {
    return data({ error: "invalid_maximum_distance" }, { status: 400 });
  }
  const query = search.get("query")?.trim() ?? "";
  if (query.length > 200) {
    return data({ error: "candidate_query_too_long" }, { status: 400 });
  }
  const filters: CandidateFilters = {
    ...(query ? { query } : {}),
    tiers: validatedValues(search.getAll("tier"), REVIEW_TIERS),
    screeningOutlooks: validatedValues(
      search.getAll("screeningOutlook"),
      SCREENING_OUTLOOKS,
    ),
    states: validatedValues(search.getAll("state"), ACCOUNTING_STATES),
    criterionStates: validatedValues(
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
    preferenceFit: validatedValues(
      search.getAll("preferenceFit"),
      PREFERENCE_FITS,
    ),
    lifecycles: validatedValues(search.getAll("lifecycle"), LIFECYCLES),
  };
  const requestedPageSize = Number(search.get("pageSize") ?? 10);
  if (
    !Number.isInteger(requestedPageSize) ||
    requestedPageSize < 1 ||
    requestedPageSize > 100
  ) {
    return data({ error: "invalid_candidate_page_size" }, { status: 400 });
  }
  const cursor = search.get("cursor");
  if (cursor && cursor.length > 300) {
    return data({ error: "invalid_candidate_cursor" }, { status: 400 });
  }
  let page: CandidatePresentationPage | null;
  try {
    page = await loadTrialCandidateAssessmentCandidatePage({
      assessmentId,
      patientId,
      actorRole: user.role,
      browse: {
        filters,
        pageSize: requestedPageSize,
        cursor,
      },
    });
  } catch (error) {
    if (
      (error instanceof TrialCandidateAssessmentStoreError &&
        error.code === "trial-assessment-store-invalid-cursor") ||
      (error instanceof Error && error.message === "invalid-candidate-cursor")
    ) {
      return data({ error: "invalid_candidate_cursor" }, { status: 400 });
    }
    throw error;
  }
  if (!page) throw new Response(null, { status: 404 });
  return data(page, {
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
