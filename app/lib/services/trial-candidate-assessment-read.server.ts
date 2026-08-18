import { createAlertDispatcher } from "@workers/shared/alerts";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { createLogger } from "@workers/shared/logger";
import { and, desc, eq } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import {
  clinicalTrialMatches,
  trialCandidateAssessments,
} from "~/lib/database/schema";
import {
  type AssessmentAudience,
  type AssessmentPresentation,
  adaptLegacyTrialMatch,
  type BrowseCandidateInput,
  browseCandidatePresentations,
  buildPresentation,
  type CandidatePresentationPage,
  getTrialCandidateAssessment,
  listReviewDispositions,
  type TrialCandidateAssessment,
} from "~/lib/trial-candidate-assessment";
import {
  isCurrentAssessmentOwnerActivationApproved,
  resolveCurrentAssessmentBoundaryAccess,
} from "./trial-candidate-assessment-access.server";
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
  const assessment = await db.query.trialCandidateAssessments.findFirst({
    columns: { id: true },
    where: eq(trialCandidateAssessments.patientId, input.patientId),
    orderBy: [desc(trialCandidateAssessments.createdAt)],
  });
  return assessment?.id ?? null;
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

async function loadAssessment(input: {
  assessmentId: string;
  patientId: string;
  enabled: boolean;
}): Promise<TrialCandidateAssessment | null> {
  if (
    input.enabled &&
    !isCurrentAssessmentOwnerActivationApproved() &&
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
    return null;
  }
  const assessment = await getTrialCandidateAssessment(db, input);
  if (
    assessment ||
    !input.enabled ||
    !input.assessmentId.startsWith("legacy:")
  ) {
    return assessment;
  }
  const legacyId = input.assessmentId.slice("legacy:".length);
  const legacy = await db.query.clinicalTrialMatches.findFirst({
    where: and(
      eq(clinicalTrialMatches.id, legacyId),
      eq(clinicalTrialMatches.patientId, input.patientId),
    ),
  });
  return legacy ? adaptLegacyTrialMatch(legacy) : null;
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
  const assessment = await loadAssessment({
    assessmentId: input.assessmentId,
    patientId: input.patientId,
    enabled,
  });
  if (!assessment) return null;
  const presentation = buildPresentation(assessment, {
    audience: input.audience,
    patientId: input.patientId,
    canViewSensitiveEvidence: input.canViewSensitiveEvidence,
    canAppendDisposition: input.canAppendDisposition,
  });
  const dispositions = await listReviewDispositions(
    db,
    input.patientId,
    input.assessmentId,
  );
  return {
    ...presentation,
    reviewHistory: dispositions.map((event) => ({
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
  const assessment = await loadAssessment({
    assessmentId: input.assessmentId,
    patientId: input.patientId,
    enabled,
  });
  return assessment
    ? browseCandidatePresentations(assessment, input.browse)
    : null;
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
