import { getR2Binding } from "@workers/shared/bindings";
import { and, desc, eq } from "drizzle-orm";
import { data } from "react-router";
import { db } from "~/lib/database/db.server";
import { patientEvidenceReviewEvents } from "~/lib/database/schema";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import { reviewerAuthority } from "~/lib/services/patient-action-commands.server";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import { scheduleCurrentTrialCandidateAssessment } from "~/lib/services/trial-candidate-assessment-request.server";
import {
  constructPatientEvidenceManifest,
  createTrialCandidateAssessmentStore,
} from "~/lib/trial-candidate-assessment";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.trial-candidate-assessments.$assessmentId.evidence-reviews";

interface ReviewInput {
  idempotencyKey: string;
  evidenceId: string;
  sourceDigest: string;
  decision: "verify" | "reject" | "correct";
  reason: string;
  priorEventId?: string;
  replacementKind?: string;
  replacementValue?: string;
}

function parseInput(value: unknown): ReviewInput | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  const decision = input.decision;
  if (
    typeof input.idempotencyKey !== "string" ||
    !input.idempotencyKey.trim() ||
    typeof input.evidenceId !== "string" ||
    typeof input.sourceDigest !== "string" ||
    !/^sha256:[a-f0-9]{64}$/iu.test(input.sourceDigest) ||
    (decision !== "verify" &&
      decision !== "reject" &&
      decision !== "correct") ||
    typeof input.reason !== "string" ||
    !input.reason.trim()
  ) {
    return null;
  }
  if (
    decision === "correct" &&
    (typeof input.replacementKind !== "string" ||
      !input.replacementKind.trim() ||
      typeof input.replacementValue !== "string" ||
      !input.replacementValue.trim())
  ) {
    return null;
  }
  return {
    idempotencyKey: input.idempotencyKey.trim(),
    evidenceId: input.evidenceId,
    sourceDigest: input.sourceDigest,
    decision,
    reason: input.reason.trim(),
    ...(typeof input.priorEventId === "string"
      ? { priorEventId: input.priorEventId }
      : {}),
    ...(typeof input.replacementKind === "string"
      ? { replacementKind: input.replacementKind.trim() }
      : {}),
    ...(typeof input.replacementValue === "string"
      ? { replacementValue: input.replacementValue.trim() }
      : {}),
  };
}

export async function action({ params, request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return data({ error: "method_not_allowed" }, { status: 405 });
  }
  const { user } = await requireUser(request);
  const patientId = params.patientId;
  const assessmentId = params.assessmentId;
  if (!patientId || !assessmentId) {
    return data({ error: "identifier_required" }, { status: 400 });
  }
  const access = await assertPatientCapability(
    user.id,
    patientId,
    "review.resolve",
    "Forbidden",
  );

  if (!request.headers.get("Content-Type")?.includes("application/json")) {
    return data({ error: "application_json_required" }, { status: 415 });
  }
  const input = parseInput(await request.json());
  if (!input)
    return data({ error: "invalid_evidence_review" }, { status: 400 });

  const existing = await db.query.patientEvidenceReviewEvents.findFirst({
    where: and(
      eq(patientEvidenceReviewEvents.patientId, patientId),
      eq(patientEvidenceReviewEvents.idempotencyKey, input.idempotencyKey),
    ),
  });
  if (existing) {
    const same =
      existing.assessmentId === assessmentId &&
      existing.evidenceId === input.evidenceId &&
      existing.sourceDigest === input.sourceDigest &&
      existing.decision === input.decision &&
      existing.reason === input.reason &&
      existing.priorEventId === (input.priorEventId ?? null) &&
      existing.replacementKind === (input.replacementKind ?? null) &&
      existing.replacementValue === (input.replacementValue ?? null);
    if (!same) return data({ error: "idempotency_conflict" }, { status: 409 });
    await scheduleCurrentTrialCandidateAssessment(db, {
      patientId,
      actorId: user.id,
      actorRole: user.role ?? "",
    });
    return data({ reviewEventId: existing.id }, { status: 200 });
  }
  const assessment = await createTrialCandidateAssessmentStore({
    db,
    artifacts: getR2Binding(),
  }).loadFull({ assessmentId, patientId, enabled: true });
  if (
    assessment?.contractVersion !== "trial-candidate-assessment/3" &&
    assessment?.contractVersion !== "trial-candidate-assessment/4" &&
    assessment?.contractVersion !== "trial-candidate-assessment/5"
  ) {
    return data({ error: "governed_assessment_required" }, { status: 409 });
  }
  const evidence = assessment.patientSnapshot.evidence.find(
    (fact) => fact.id === input.evidenceId,
  );
  if (
    !evidence?.sourceId ||
    evidence.sourceDigest !== input.sourceDigest ||
    evidence.contradiction !== "none"
  ) {
    return data({ error: "evidence_source_digest_mismatch" }, { status: 409 });
  }
  const currentContext = await ensureLatestSnapshot(db, patientId);
  if (!currentContext) {
    return data(
      { error: "current_patient_snapshot_required" },
      { status: 409 },
    );
  }
  const currentManifest = await constructPatientEvidenceManifest({
    db,
    contextSnapshot: currentContext,
  });
  const currentSource = currentManifest.snapshot.metadata?.sources.find(
    (source) => source.id === evidence.sourceId,
  );
  if (currentSource?.digest !== input.sourceDigest) {
    return data({ error: "evidence_source_digest_mismatch" }, { status: 409 });
  }
  const latest = await db.query.patientEvidenceReviewEvents.findFirst({
    where: and(
      eq(patientEvidenceReviewEvents.patientId, patientId),
      eq(patientEvidenceReviewEvents.sourceId, evidence.sourceId),
      eq(patientEvidenceReviewEvents.evidenceId, evidence.id),
    ),
    orderBy: [
      desc(patientEvidenceReviewEvents.createdAt),
      desc(patientEvidenceReviewEvents.id),
    ],
  });
  if ((latest?.id ?? undefined) !== input.priorEventId) {
    return data({ error: "evidence_review_lineage_conflict" }, { status: 409 });
  }
  const id = crypto.randomUUID();
  await db.insert(patientEvidenceReviewEvents).values({
    id,
    patientId,
    assessmentId,
    evidenceId: input.evidenceId,
    sourceId: evidence.sourceId,
    sourceDigest: input.sourceDigest,
    decision: input.decision,
    reason: input.reason,
    replacementKind: input.replacementKind ?? null,
    replacementValue: input.replacementValue ?? null,
    priorEventId: input.priorEventId ?? null,
    idempotencyKey: input.idempotencyKey,
    reviewedBy: user.id,
    reviewerAuthority: reviewerAuthority(access),
    createdAt: new Date(),
  });
  await scheduleCurrentTrialCandidateAssessment(db, {
    patientId,
    actorId: user.id,
    actorRole: user.role ?? "",
  });
  return data({ reviewEventId: id }, { status: 201 });
}
