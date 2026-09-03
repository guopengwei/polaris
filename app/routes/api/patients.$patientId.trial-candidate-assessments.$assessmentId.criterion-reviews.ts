import { getR2Binding } from "@workers/shared/bindings";
import { data } from "react-router";

import { db } from "~/lib/database/db.server";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import { scheduleCurrentTrialCandidateAssessment } from "~/lib/services/trial-candidate-assessment-request.server";
import {
  constructPatientEvidenceManifest,
  createTrialCandidateAssessmentStore,
  type FindingState,
  listPublishedCriterionReviewEvents,
  publishCriterionReviewBatch,
  resolveAssessmentPresentationPermissions,
} from "~/lib/trial-candidate-assessment";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.trial-candidate-assessments.$assessmentId.criterion-reviews";

function findingState(value: unknown): value is FindingState {
  return value === "met" || value === "not_met" || value === "unknown";
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const patientId = params.patientId;
  const assessmentId = params.assessmentId;
  if (!patientId || !assessmentId) {
    return data({ error: "identifier_required" }, { status: 400 });
  }
  await assertPatientCapability(
    user.id,
    patientId,
    "clinical-report.read",
    "Forbidden",
  );
  const permissions = resolveAssessmentPresentationPermissions({
    role: user.role,
    patientId,
  });
  if (!permissions.canAppendDisposition) {
    return data({ error: "clinician_authorization_required" }, { status: 403 });
  }
  return data(
    await listPublishedCriterionReviewEvents(db, {
      patientId,
      assessmentId,
    }),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function action({ request, params }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return data({ error: "method_not_allowed" }, { status: 405 });
  }
  const { user } = await requireUser(request);
  const patientId = params.patientId;
  const assessmentId = params.assessmentId;
  if (!patientId || !assessmentId) {
    return data({ error: "identifier_required" }, { status: 400 });
  }
  await assertPatientCapability(
    user.id,
    patientId,
    "document.review",
    "Forbidden",
  );
  const permissions = resolveAssessmentPresentationPermissions({
    role: user.role,
    patientId,
  });
  if (!permissions.canAppendDisposition) {
    return data({ error: "clinician_authorization_required" }, { status: 403 });
  }
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return data({ error: "application_json_required" }, { status: 415 });
  }
  const body = (await request.json()) as Record<string, unknown>;
  const candidateId =
    typeof body.candidateId === "string" ? body.candidateId : "";
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  const idempotencyKey =
    request.headers.get("Idempotency-Key")?.trim() ||
    (typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : "");
  const registryDigest =
    typeof body.registryDigest === "string" ? body.registryDigest : "";
  const patientManifestDigest =
    typeof body.patientManifestDigest === "string"
      ? body.patientManifestDigest
      : "";
  const rawExceptions = Array.isArray(body.exceptions) ? body.exceptions : [];
  const exceptions = rawExceptions.flatMap((value) => {
    if (!value || typeof value !== "object") return [];
    const item = value as Record<string, unknown>;
    if (
      typeof item.criterionId !== "string" ||
      (item.decision !== "reject" && item.decision !== "correct") ||
      typeof item.reason !== "string" ||
      !item.reason.trim() ||
      (item.decision === "correct" &&
        (!findingState(item.replacementState) ||
          typeof item.priorEventId !== "string"))
    ) {
      return [];
    }
    return [
      {
        criterionId: item.criterionId,
        decision: item.decision as "reject" | "correct",
        reason: item.reason.trim(),
        ...(findingState(item.replacementState)
          ? { replacementState: item.replacementState }
          : {}),
        ...(typeof item.priorEventId === "string"
          ? { priorEventId: item.priorEventId }
          : {}),
      },
    ];
  });
  if (
    !candidateId ||
    !reason ||
    !idempotencyKey ||
    exceptions.length !== rawExceptions.length
  ) {
    return data({ error: "invalid_criterion_review_batch" }, { status: 400 });
  }
  const assessment = await createTrialCandidateAssessmentStore({
    db,
    artifacts: getR2Binding(),
  }).loadFull({ assessmentId, patientId, enabled: true });
  const candidate = assessment?.candidates.find(
    (value) => value.id === candidateId,
  );
  const version = assessment?.registryVersions.find(
    (value) => value.id === candidate?.registryVersionId,
  );
  if (!assessment || !candidate || !version) {
    return data({ error: "assessment_not_found" }, { status: 404 });
  }
  if (
    version.payloadDigest !== registryDigest ||
    assessment.patientSnapshot.metadata?.manifestDigest !==
      patientManifestDigest
  ) {
    return data({ error: "review_source_digest_mismatch" }, { status: 409 });
  }
  const contextSnapshot = await ensureLatestSnapshot(db, patientId);
  if (!contextSnapshot) {
    return data(
      { error: "current_patient_snapshot_required" },
      { status: 409 },
    );
  }
  const currentManifest = await constructPatientEvidenceManifest({
    db,
    contextSnapshot,
    policyVersion: "patient-evidence-manifest/3",
  });
  if (
    currentManifest.snapshot.metadata?.manifestDigest !== patientManifestDigest
  ) {
    return data({ error: "review_source_digest_mismatch" }, { status: 409 });
  }
  const events = await publishCriterionReviewBatch({
    db,
    assessment,
    patientId,
    candidateId,
    reviewerId: user.id,
    idempotencyKey,
    reason,
    exceptions,
    enqueueReassessment: async () => {
      await scheduleCurrentTrialCandidateAssessment(db, {
        patientId,
        actorId: user.id,
        actorRole: user.role ?? "",
      });
    },
  });
  return data(events, {
    status: 201,
    headers: { "Cache-Control": "private, no-store" },
  });
}
