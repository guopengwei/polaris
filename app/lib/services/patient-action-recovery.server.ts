import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, eq } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { patientResolutionCommands } from "~/lib/database/schema";
import { isLanguageCode } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";
import { retryFailedCaseRefreshItem } from "./case-refresh-retry.server";
import { dispatchDocumentRetry } from "./document-retry-dispatch.server";
import {
  appendResolutionPhase,
  claimResolutionCommand,
  getResolutionPhase,
  reviewerAuthority,
} from "./patient-action-commands.server";
import { getPatientActionDetails } from "./patient-action-queries.server";
import { resolvePatientWorkspaceAccessForActor } from "./patient-workspace-access.server";

export async function retryPatientAction(
  input: Parameters<typeof executePatientRecovery>[0],
) {
  try {
    return await executePatientRecovery(input);
  } catch (error) {
    if (error instanceof Response && error.status < 500) throw error;
    const accepted = await db.query.patientResolutionCommands.findFirst({
      where: and(
        eq(patientResolutionCommands.patientId, input.patientId),
        eq(patientResolutionCommands.idempotencyKey, input.idempotencyKey),
        eq(patientResolutionCommands.actorId, input.actorId),
        eq(patientResolutionCommands.commandKind, "retry"),
      ),
    });
    if (!accepted) throw error;
    return { commandId: accepted.id, state: "saved_pending" as const };
  }
}

async function executePatientRecovery(input: {
  patientId: string;
  actorId: string;
  issueId: string;
  expectedRevision: number;
  sourceFingerprint: string;
  idempotencyKey: string;
  languageOverride?: LanguageCode;
}) {
  const access = await resolvePatientWorkspaceAccessForActor(
    input.actorId,
    input.patientId,
  );
  if (!access.capabilities["analysis.recover"])
    throw new Response(null, {
      status: access.effectiveAccess === "none" ? 404 : 403,
    });
  if (input.issueId.startsWith("pdf:")) {
    const { retryReportPdf } = await import("./patient-report-recovery.server");
    return retryReportPdf(input);
  }
  const existing = await db.query.patientResolutionCommands.findFirst({
    where: and(
      eq(patientResolutionCommands.patientId, input.patientId),
      eq(patientResolutionCommands.idempotencyKey, input.idempotencyKey),
    ),
  });
  if (existing) {
    if (
      existing.issueId !== input.issueId ||
      existing.sourceRevision !== input.expectedRevision ||
      existing.sourceFingerprint !== input.sourceFingerprint ||
      existing.actorId !== input.actorId ||
      existing.commandKind !== "retry"
    )
      throw new Response("idempotency_conflict", { status: 409 });
    if (input.issueId.startsWith("document:"))
      return resumeDocumentRecovery(existing);
    return retryFailedCaseRefreshItem({
      itemId: input.issueId.slice("failure:".length),
      actorId: input.actorId,
      expectedRevision: input.expectedRevision,
      reason: "patient_requested_free_recovery",
      idempotencyKey: input.idempotencyKey,
      acceptedCommandId: existing.id,
      sourceFingerprint: input.sourceFingerprint,
    });
  }
  const details = await getPatientActionDetails(
    input.patientId,
    input.actorId,
    input.issueId,
  );
  if (
    details.issue.revision !== input.expectedRevision ||
    details.issue.fingerprint !== input.sourceFingerprint
  )
    throw new Response("stale_evidence", { status: 409 });
  if (input.issueId.startsWith("document:")) {
    if (!details.issue.canRetry)
      throw new Response("item_not_retryable", { status: 409 });
    const command = await claimResolutionCommand({
      patientId: input.patientId,
      actorId: input.actorId,
      issueId: input.issueId,
      sourceRevision: input.expectedRevision,
      sourceFingerprint: input.sourceFingerprint,
      idempotencyKey: input.idempotencyKey,
      commandKind: "retry",
      reviewerAuthority: reviewerAuthority(access),
      decision: JSON.stringify({
        type: "retry_document",
        reason: "patient_requested_free_recovery",
        languageOverride: input.languageOverride,
      }),
      evidenceReferences: "[]",
    });
    return resumeDocumentRecovery(command);
  }
  if (!details.issue.itemId)
    throw new Response("item_not_retryable", { status: 409 });
  return retryFailedCaseRefreshItem({
    itemId: details.issue.itemId,
    actorId: input.actorId,
    expectedRevision: input.expectedRevision,
    reason: "patient_requested_free_recovery",
    idempotencyKey: input.idempotencyKey,
    sourceFingerprint: input.sourceFingerprint,
  });
}
export async function resumeDocumentRecovery(
  command: typeof patientResolutionCommands.$inferSelect,
) {
  if (await getResolutionPhase(command.id, "complete"))
    return {
      commandId: command.id,
      jobId: `document-recovery:${command.id}`,
      state: "resuming" as const,
    };
  const decision = JSON.parse(command.decision) as {
    languageOverride?: unknown;
  };
  await dispatchDocumentRetry({
    patientId: command.patientId,
    actorId: command.actorId,
    documentId: command.issueId.slice(9),
    env: getRuntimeEnv(),
    recoveryJobId: `document-recovery:${command.id}`,
    expectedRevision: command.sourceRevision,
    languageOverride: isLanguageCode(decision.languageOverride)
      ? decision.languageOverride
      : undefined,
  });
  await appendResolutionPhase(command.id, "work_resumed");
  await appendResolutionPhase(command.id, "complete");
  return {
    commandId: command.id,
    jobId: `document-recovery:${command.id}`,
    state: "resuming" as const,
  };
}
