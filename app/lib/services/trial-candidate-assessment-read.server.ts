import { createAlertDispatcher } from "@workers/shared/alerts";
import {
  type Env,
  getR2Binding,
  getRuntimeEnv,
} from "@workers/shared/bindings";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  clinicalTrialMatches,
  trialCandidateAssessments,
} from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";
import {
  type AssessmentAudience,
  type AssessmentPresentation,
  adaptLegacyTrialMatch,
  type BrowseCandidateInput,
  browseCandidatePresentations,
  buildPresentation,
  type CandidatePresentationPage,
  concealCandidateClinicalReview,
  createTrialCandidateAssessmentStore,
  listReviewDispositions,
  presentCandidate,
  resolveAssessmentPresentationPermissions,
  resolveTrialCandidateAssessmentStagingVersion,
  type TrialCandidateAssessment,
} from "~/lib/trial-candidate-assessment";
import { releasedAssessmentFilter } from "~/lib/trial-candidate-assessment/persistence.server";
import { resolveCurrentAssessmentBoundaryAccess } from "./trial-candidate-assessment-access.server";
import { recordShadowConsumptionAttempt } from "./trial-candidate-assessment-generation.server";

export async function getLatestAccessibleTrialCandidateAssessmentId(input: {
  patientId: string;
  actorRole: string;
}): Promise<string | null> {
  if (
    !(await resolveCurrentAssessmentBoundaryAccess({
      actorRole: input.actorRole,
    }))
  ) {
    return null;
  }
  const assessments = await db.query.trialCandidateAssessments.findMany({
    columns: { id: true, contractVersion: true },
    where: and(
      releasedAssessmentFilter(),
      eq(trialCandidateAssessments.lifecycle, "current"),
      eq(trialCandidateAssessments.patientId, input.patientId),
    ),
    orderBy: [desc(trialCandidateAssessments.createdAt), sql`rowid DESC`],
  });
  return (
    assessments.find((assessment) =>
      contractPresentationEnabled(assessment.contractVersion),
    )?.id ?? null
  );
}

function contractPresentationEnabled(contractVersion: string): boolean {
  if (contractVersion !== "trial-candidate-assessment/5") return true;
  const runtime = getRuntimeEnv() as Env & Record<string, string | undefined>;
  try {
    return (
      runtime.ENVIRONMENT === "staging" &&
      resolveTrialCandidateAssessmentStagingVersion({
        environment: runtime.ENVIRONMENT,
        v2Flag: runtime.TRIAL_CANDIDATE_ASSESSMENT_V2_STAGING,
        v3Flag: runtime.TRIAL_CANDIDATE_ASSESSMENT_V3_STAGING,
        v4Flag: runtime.TRIAL_CANDIDATE_ASSESSMENT_V4_STAGING,
        v5Flag: runtime.TRIAL_CANDIDATE_ASSESSMENT_V5_STAGING,
      }) === 5
    );
  } catch {
    return false;
  }
}

export async function loadLatestTrialCandidateAssessmentPresentation(input: {
  patientId: string;
  actorRole: string;
  audience: AssessmentAudience;
  canViewSensitiveEvidence: boolean;
  canAppendDisposition: boolean;
  patientInLimitedCohort?: boolean;
}): Promise<AssessmentPresentation | null> {
  const assessmentId = await getLatestAccessibleTrialCandidateAssessmentId({
    patientId: input.patientId,
    actorRole: input.actorRole,
  });
  if (!assessmentId) return null;
  return loadTrialCandidateAssessmentPresentation({
    ...input,
    assessmentId,
  });
}

function assessmentStore() {
  return createTrialCandidateAssessmentStore({
    db,
    artifacts: getR2Binding(),
  });
}

async function passesShadowGuard(input: {
  assessmentId: string;
  enabled: boolean;
}): Promise<boolean> {
  if (
    input.enabled &&
    (await recordShadowConsumptionAttempt(db, input.assessmentId))
  ) {
    const logger = createLogger("trial-candidate-assessment-shadow", {
      assessmentId: input.assessmentId,
    });
    logger.error("Blocked attempted shadow assessment consumption");
    await createAlertDispatcher(
      getRuntimeEnv(),
      logger,
      "trial-candidate-assessment-shadow",
    ).notify({
      worker: "trial-candidate-assessment-shadow",
      severity: "critical",
      kind: "trial-shadow-consumption-attempt",
      message: "Blocked attempted shadow assessment consumption",
      context: { assessmentId: input.assessmentId },
    });
    return false;
  }
  return input.enabled;
}

async function loadLegacyAssessment(input: {
  assessmentId: string;
  patientId: string;
}): Promise<TrialCandidateAssessment | null> {
  if (!input.assessmentId.startsWith("legacy:")) return null;
  const legacyId = input.assessmentId.slice("legacy:".length);
  const legacy = await db.query.clinicalTrialMatches.findFirst({
    where: and(
      eq(clinicalTrialMatches.id, legacyId),
      isNull(clinicalTrialMatches.resultSetId),
      eq(clinicalTrialMatches.patientId, input.patientId),
    ),
  });
  return legacy ? adaptLegacyTrialMatch(legacy) : null;
}

async function loadAssessment(input: {
  assessmentId: string;
  patientId: string;
  enabled: boolean;
}): Promise<TrialCandidateAssessment | null> {
  if (!(await passesShadowGuard(input))) return null;
  const assessment = await assessmentStore().loadFull(input);
  if (assessment && !contractPresentationEnabled(assessment.contractVersion)) {
    return null;
  }
  if (
    assessment ||
    !input.enabled ||
    !input.assessmentId.startsWith("legacy:")
  ) {
    return assessment;
  }
  return loadLegacyAssessment(input);
}

export async function loadTrialCandidateAssessmentPresentation(input: {
  assessmentId: string;
  patientId: string;
  actorRole: string;
  audience: AssessmentAudience;
  canViewSensitiveEvidence: boolean;
  canAppendDisposition: boolean;
  patientInLimitedCohort?: boolean;
}): Promise<AssessmentPresentation | null> {
  const enabled = await resolveCurrentAssessmentBoundaryAccess({
    actorRole: input.actorRole,
    patientInLimitedCohort: input.patientInLimitedCohort ?? false,
  });
  const scope = {
    assessmentId: input.assessmentId,
    patientId: input.patientId,
    enabled,
  };
  const resolvedPermissions = resolveAssessmentPresentationPermissions({
    role: input.actorRole,
    patientId: input.patientId,
    canResolveReview: input.canAppendDisposition,
  });
  const canViewClinicalReview = input.canViewSensitiveEvidence;
  let candidatePage: CandidatePresentationPage | undefined;
  let sensitiveEvidence:
    | NonNullable<AssessmentPresentation["sensitiveEvidence"]>
    | undefined;
  let assessment: TrialCandidateAssessment | null;
  if (canViewClinicalReview) {
    if (await passesShadowGuard(scope)) {
      const store = assessmentStore();
      const overview = await store.loadOverview(scope, {
        filters: {},
        pageSize: 10,
        cursor: null,
      });
      const full = await store.loadFull(scope);
      assessment = overview?.assessment ?? full;
      if (
        assessment &&
        !contractPresentationEnabled(assessment.contractVersion)
      ) {
        assessment = null;
      }
      candidatePage = overview
        ? {
            items: overview.candidatePage.items.map((view) =>
              presentCandidate(view.candidate, [view.registryVersion]),
            ),
            total: overview.candidatePage.total,
            nextCursor: overview.candidatePage.nextCursor,
          }
        : undefined;
      sensitiveEvidence = full
        ? {
            patientEvidence: full.patientSnapshot.evidence,
            registryVersions: full.registryVersions,
            ...(full.patientSnapshot.metadata?.manifestDigest
              ? {
                  patientManifestDigest:
                    full.patientSnapshot.metadata.manifestDigest,
                }
              : {}),
          }
        : undefined;
      if (!assessment) assessment = await loadLegacyAssessment(scope);
    } else {
      assessment = null;
    }
  } else if (await passesShadowGuard(scope)) {
    const overview = await assessmentStore().loadOverview(scope, {
      filters: {},
      pageSize: 10,
      cursor: null,
    });
    assessment = overview?.assessment ?? (await loadLegacyAssessment(scope));
    if (
      assessment &&
      !contractPresentationEnabled(assessment.contractVersion)
    ) {
      assessment = null;
    }
    candidatePage = overview
      ? {
          items: overview.candidatePage.items.map((view) =>
            concealCandidateClinicalReview(
              presentCandidate(view.candidate, [view.registryVersion]),
              {
                summaryOnly:
                  overview.assessment.contractVersion ===
                  "trial-candidate-assessment/4",
              },
            ),
          ),
          total: overview.candidatePage.total,
          nextCursor: overview.candidatePage.nextCursor,
        }
      : undefined;
  } else {
    assessment = null;
  }
  if (!assessment) return null;
  const presentation = buildPresentation(assessment, {
    audience: input.audience,
    patientId: input.patientId,
    canViewSensitiveEvidence: canViewClinicalReview,
    canAppendDisposition: resolvedPermissions.canAppendDisposition,
    canViewDiscoveryAudit:
      input.actorRole === "caregiver_oncologist" || input.actorRole === "admin",
  });
  const dispositions = await listReviewDispositions(
    db,
    input.patientId,
    input.assessmentId,
  );
  return {
    ...presentation,
    candidatePage: candidatePage ?? presentation.candidatePage,
    ...(sensitiveEvidence ? { sensitiveEvidence } : {}),
    reviewHistory: (canViewClinicalReview ? dispositions : []).map((event) => ({
      id: event.id,
      candidateId: event.candidateId,
      eventType: event.eventType,
      disposition: event.disposition,
      reason: event.reason,
      correctionSummary: event.correction
        ? `Correction proposed for evidence ${event.correction.evidenceId}; the immutable machine finding was not changed.`
        : null,
      createdAt: event.createdAt,
    })),
  };
}

export async function loadTrialCandidateAssessmentCandidatePage(input: {
  assessmentId: string;
  patientId: string;
  actorRole: string;
  patientInLimitedCohort?: boolean;
  browse: BrowseCandidateInput;
}): Promise<CandidatePresentationPage | null> {
  const enabled = await resolveCurrentAssessmentBoundaryAccess({
    actorRole: input.actorRole,
    patientInLimitedCohort: input.patientInLimitedCohort ?? false,
  });
  const scope = {
    assessmentId: input.assessmentId,
    patientId: input.patientId,
    enabled,
  };
  const permissions = resolveAssessmentPresentationPermissions({
    role: input.actorRole,
    patientId: input.patientId,
  });
  const browse = permissions.canViewSensitiveEvidence
    ? input.browse
    : {
        ...input.browse,
        filters: {
          ...input.browse.filters,
          tiers: [],
          criterionStates: [],
          states: [],
          preferenceFit: [],
        },
      };
  if (!(await passesShadowGuard(scope))) return null;
  const page = await assessmentStore().browse(scope, browse);
  if (page) {
    const contract = await db.query.trialCandidateAssessments.findFirst({
      columns: { contractVersion: true },
      where: and(
        eq(trialCandidateAssessments.id, input.assessmentId),
        eq(trialCandidateAssessments.patientId, input.patientId),
      ),
    });
    if (contract && !contractPresentationEnabled(contract.contractVersion)) {
      return null;
    }
    return {
      items: page.items.map((view) => {
        const candidate = presentCandidate(view.candidate, [
          view.registryVersion,
        ]);
        return permissions.canViewSensitiveEvidence
          ? candidate
          : concealCandidateClinicalReview(candidate, {
              summaryOnly:
                contract?.contractVersion === "trial-candidate-assessment/4",
            });
      }),
      total: page.total,
      nextCursor: page.nextCursor,
    };
  }
  const legacy = await loadLegacyAssessment(scope);
  return legacy ? browseCandidatePresentations(legacy, input.browse) : null;
}

export async function loadTrialCandidateAssessmentForExport(input: {
  assessmentId: string;
  patientId: string;
  actorRole: string;
  patientInLimitedCohort?: boolean;
}): Promise<{
  assessment: TrialCandidateAssessment;
  dispositions: Awaited<ReturnType<typeof listReviewDispositions>>;
} | null> {
  const enabled = await resolveCurrentAssessmentBoundaryAccess({
    actorRole: input.actorRole,
    patientInLimitedCohort: input.patientInLimitedCohort ?? false,
  });
  const assessment = await loadAssessment({
    assessmentId: input.assessmentId,
    patientId: input.patientId,
    enabled,
  });
  if (!assessment) return null;
  return {
    assessment,
    dispositions: await listReviewDispositions(
      db,
      input.patientId,
      input.assessmentId,
    ),
  };
}
