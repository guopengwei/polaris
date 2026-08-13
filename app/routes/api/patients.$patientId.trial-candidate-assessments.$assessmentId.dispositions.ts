import { data } from "react-router";

import { isAdminRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { assertPatientAccess } from "~/lib/services/patient-access.server";
import {
  appendReviewDisposition,
  listReviewDispositions,
} from "~/lib/trial-candidate-assessment";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.trial-candidate-assessments.$assessmentId.dispositions";

function isClinicianRole(role: unknown): boolean {
  return role === "caregiver_oncologist" || isAdminRole(role);
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const patientId = params.patientId;
  const assessmentId = params.assessmentId;
  if (!patientId || !assessmentId) {
    return data({ error: "assessment identifier required" }, { status: 400 });
  }
  await assertPatientAccess(user.id, user.role, patientId, "Forbidden");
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
    return data({ error: "assessment identifier required" }, { status: 400 });
  }
  await assertPatientAccess(user.id, user.role, patientId, "Forbidden");
  if (!isClinicianRole(user.role)) {
    return data({ error: "clinician authorization required" }, { status: 403 });
  }
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return data({ error: "application/json required" }, { status: 415 });
  }
  const body = (await request.json()) as Record<string, unknown>;
  const disposition =
    typeof body.disposition === "string" ? body.disposition.trim() : "";
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  const idempotencyKey =
    request.headers.get("Idempotency-Key")?.trim() ||
    (typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : "");
  if (!disposition || !reason || !idempotencyKey) {
    return data(
      { error: "disposition, reason, and idempotency key are required" },
      { status: 400 },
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
    return data(
      { error: "valid correction payload required" },
      { status: 400 },
    );
  }
  const event = await appendReviewDisposition(db, {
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
  });
  return data(event, {
    status: 201,
    headers: { "Cache-Control": "private, no-store" },
  });
}
