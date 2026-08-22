import { and, desc, eq, isNull } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import type * as schema from "~/lib/database/schema";
import {
  trialCandidateAssessments,
  trialCandidateShadowRuns,
  trialRegistrySourceAdmissions,
} from "~/lib/database/schema";
import { parsePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import {
  type PatientSnapshot,
  TRIAL_CANDIDATE_ASSESSMENT_CONTRACT,
} from "~/lib/trial-candidate-assessment";

import { ensureLatestSnapshot } from "./patient-context.server";
import {
  isCurrentAssessmentOwnerActivationApproved,
  resolveCurrentAssessmentGenerationAccess,
} from "./trial-candidate-assessment-access.server";
import { createAndSaveActiveTrialCandidateAssessment } from "./trial-candidate-assessment-generation.server";

const CURRENT_POLICY_VERSIONS = {
  conflict: "conflict/1",
  ranking: "ranking/1",
  portfolio: "portfolio/1",
  terminology: "source-unmapped/1",
} as const;

async function findCurrentAssessmentSourceAdmission(
  db: DrizzleD1Database<typeof schema>,
) {
  return db.query.trialRegistrySourceAdmissions.findFirst({
    where: and(
      eq(trialRegistrySourceAdmissions.source, "ClinicalTrials.gov"),
      eq(trialRegistrySourceAdmissions.enabled, true),
    ),
    orderBy: [desc(trialRegistrySourceAdmissions.updatedAt)],
  });
}

function toAssessmentSnapshot(
  snapshot: Awaited<ReturnType<typeof ensureLatestSnapshot>>,
): PatientSnapshot {
  if (!snapshot) throw new Error("current-trial-assessment-snapshot-required");
  const condition = parsePatientSnapshotMetadata(snapshot.metadata)?.condition;
  if (!condition?.label.trim()) {
    throw new Error("current-trial-assessment-condition-required");
  }
  const createdAt = snapshot.generatedAt.toISOString();
  const provenance =
    condition.source === "diagnosis_entity"
      ? `document:${condition.sourceDocumentId ?? "unknown"}/job:${condition.sourceJobId ?? "unknown"}`
      : "patient-profile:primary-diagnosis";
  return {
    id: snapshot.id,
    patientId: snapshot.patientId,
    createdAt,
    evidence: [
      {
        id: `patient-condition:${snapshot.id}`,
        kind: "disease",
        value: condition.label.trim(),
        verification: "unverified",
        observedAt: createdAt,
        precision: "unknown",
        provenance,
        contradiction: "none",
        permittedUse: "trial-screening",
      },
    ],
  };
}

export function canRequestCurrentTrialCandidateAssessment(
  actorRole: string,
): boolean {
  return (
    resolveCurrentAssessmentGenerationAccess(actorRole) &&
    isCurrentAssessmentOwnerActivationApproved()
  );
}

export async function requestCurrentTrialCandidateAssessment(
  db: DrizzleD1Database<typeof schema>,
  input: { patientId: string; actorRole: string },
) {
  if (!canRequestCurrentTrialCandidateAssessment(input.actorRole)) {
    throw new Error("current-trial-assessment-generation-denied");
  }
  const admission = await findCurrentAssessmentSourceAdmission(db);
  if (!admission) {
    throw new Error("current-trial-assessment-source-admission-required");
  }
  const snapshot = toAssessmentSnapshot(
    await ensureLatestSnapshot(db, input.patientId),
  );
  const [released] = await db
    .select({ id: trialCandidateAssessments.id })
    .from(trialCandidateAssessments)
    .leftJoin(
      trialCandidateShadowRuns,
      eq(trialCandidateShadowRuns.assessmentId, trialCandidateAssessments.id),
    )
    .where(
      and(
        eq(trialCandidateAssessments.patientId, input.patientId),
        eq(trialCandidateAssessments.lifecycle, "current"),
        isNull(trialCandidateShadowRuns.id),
      ),
    )
    .orderBy(desc(trialCandidateAssessments.createdAt))
    .limit(1);
  const createdAt = new Date().toISOString();
  return createAndSaveActiveTrialCandidateAssessment(
    db,
    {
      assessmentId: crypto.randomUUID(),
      releasedAssessmentId: released?.id ?? "",
      createdAt,
      contractVersion: TRIAL_CANDIDATE_ASSESSMENT_CONTRACT,
      policyVersions: CURRENT_POLICY_VERSIONS,
      snapshot,
      sources: [
        {
          source: "ClinicalTrials.gov",
          admissionId: admission.id,
          discoveryPlan: {
            diseaseTerms: [snapshot.evidence[0]?.value ?? ""],
            subtypeTerms: [],
            maxPagesPerLane: 3,
            pageSize: 25,
            maxRetries: 2,
          },
        },
      ],
    },
    undefined,
  );
}
