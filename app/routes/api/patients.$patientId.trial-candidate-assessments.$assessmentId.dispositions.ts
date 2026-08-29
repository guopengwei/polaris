import { getR2Binding } from "@workers/shared/bindings";
import { data } from "react-router";

import { db } from "~/lib/database/db.server";
import { trialAssessmentApiError } from "~/lib/i18n/api-errors.server";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import {
  appendReviewDisposition,
  createTrialCandidateAssessmentStore,
  listReviewDispositions,
  resolveAssessmentPresentationPermissions,
} from "~/lib/trial-candidate-assessment";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.trial-candidate-assessments.$assessmentId.dispositions";

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const patientId = params.patientId;
  const assessmentId = params.assessmentId;
  if (!patientId || !assessmentId) {
    return trialAssessmentApiError(
      request,
      "assessment_identifier_required",
      400,
    );
  }
  await assertPatientCapability(
    user.id,
    patientId,
    "clinical-report.read",
    "Forbidden",
  );
  const events = await listReviewDispositions(db, patientId, assessmentId);
  return data(events, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function action({ request, params }: Route.ActionArgs) {
  const { user } = await requireUser(request);
  const patientId = params.patientId;
  const assessmentId = params.assessmentId;
  if (!patientId || !assessmentId) {
    return trialAssessmentApiError(
      request,
      "assessment_identifier_required",
      400,
    );
  }
  await assertPatientCapability(
    user.id,
    patientId,
    "document.review",
    "Forbidden",
  );
  if (
    !resolveAssessmentPresentationPermissions({ role: user.role, patientId })
      .canAppendDisposition
  ) {
    return trialAssessmentApiError(
      request,
      "clinician_authorization_required",
      403,
    );
  }
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return trialAssessmentApiError(request, "application_json_required", 415);
  }
  const body = (await request.json()) as Record<string, unknown>;
  const disposition =
    typeof body.disposition === "string" ? body.disposition.trim() : "";
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  const idempotencyKey =
    request.headers.get("Idempotency-Key")?.trim() ||
    (typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : "");
  if (!disposition || !reason || !idempotencyKey) {
    return trialAssessmentApiError(
      request,
      "disposition_reason_idempotency_required",
      400,
    );
  }
  const candidateId =
    typeof body.candidateId === "string" ? body.candidateId : null;
  const priorEventId =
    typeof body.priorEventId === "string" ? body.priorEventId : null;
  const eventType =
    body.eventType === "evidence-correction"
      ? ("evidence-correction" as const)
      : ("disposition" as const);
  const rawCorrection =
    body.correction && typeof body.correction === "object"
      ? (body.correction as Record<string, unknown>)
      : null;
  const correction =
    eventType === "evidence-correction" &&
    rawCorrection &&
    typeof rawCorrection.evidenceId === "string" &&
    typeof rawCorrection.proposedValue === "string" &&
    ["verified", "patient-reported", "unverified"].includes(
      String(rawCorrection.proposedVerification),
    )
      ? {
          evidenceId: rawCorrection.evidenceId,
          proposedValue: rawCorrection.proposedValue,
          proposedVerification: rawCorrection.proposedVerification as
            | "verified"
            | "patient-reported"
            | "unverified",
        }
      : null;
  if (eventType === "evidence-correction" && !correction) {
    return trialAssessmentApiError(
      request,
      "valid_correction_payload_required",
      400,
    );
  }
  const assessment = await createTrialCandidateAssessmentStore({
    db,
    artifacts: getR2Binding(),
  }).loadFull({ assessmentId, patientId, enabled: true });
  if (!assessment) {
    return trialAssessmentApiError(
      request,
      "assessment_identifier_required",
      404,
    );
  }
  const event = await appendReviewDisposition(
    db,
    {
      id: crypto.randomUUID(),
      idempotencyKey,
      assessmentId,
      patientId,
      actorId: user.id,
      actorRole: "clinician",
      candidateId,
      eventType,
      disposition,
      reason,
      correction,
      priorEventId,
      createdAt: new Date().toISOString(),
    },
    { assessment },
  );
  return data(event, {
    status: 201,
    headers: { "Cache-Control": "private, no-store" },
  });
}
