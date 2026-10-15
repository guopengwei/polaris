import { getQueueBinding, getRuntimeEnv } from "@workers/shared/bindings";
import {
  createReportPdfQueueMessage,
  enqueueReportPdfMessage,
} from "@workers/shared/queues";
import { and, eq } from "drizzle-orm";
import type { ReportPdfType } from "~/lib/constants/report-pdf";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import { patientResolutionCommands } from "~/lib/database/schema";
import type { PatientAction } from "~/lib/patient-actions";
import { isCurrentPdfPresentation } from "~/lib/report-pdf/presentation";
import {
  appendResolutionPhase,
  claimResolutionCommand,
  getNextPatientRetryTime,
  getResolutionPhase,
  type ResolutionCommand,
  reviewerAuthority,
} from "./patient-action-commands.server";
import { resolvePatientWorkspaceAccessForActor } from "./patient-workspace-access.server";
import { getReportIndex, type ReportFamily } from "./report-index.server";
import {
  getAnalysisReportDistributionBlock,
  parseReportPdfType,
  type ReportPdfRecord,
  resolveReportPdfRecord,
} from "./report-pdf.server";

const types = {
  guideline: "guideline",
  "trial-candidate": "trial-search",
  "second-opinion": "second-opinion",
  "deep-search": "deep-search",
  "molecular-tumor-board": "mtb",
} satisfies Record<ReportFamily, ReportPdfType>;
export function reportPdfIssueId(record: ReportPdfRecord) {
  return `pdf:${record.reportType}:${record.reportId}`;
}
export async function reportPdfFingerprint(record: ReportPdfRecord) {
  return sha256Hex(
    JSON.stringify([
      record.reportType,
      record.reportId,
      record.updatedAt,
      record.state,
    ]),
  );
}
export async function getPatientPdfActions(
  patientId: string,
  canRetry: boolean,
): Promise<PatientAction[]> {
  const index = await getReportIndex({
    patientIds: [patientId],
    scope: "patient",
    pageSize: 30,
  });
  const issues: PatientAction[] = [];
  const now = new Date();
  for (const artifact of index.artifacts) {
    if (artifact.pdfAvailable) continue;
    const record = await resolveReportPdfRecord({
      reportType: types[artifact.family],
      reportId: artifact.artifactId,
    });
    if (
      !record ||
      record.state === "ready" ||
      record.state === "not_requested" ||
      !record.updatedAt ||
      getAnalysisReportDistributionBlock(record, getRuntimeEnv())
    )
      continue;
    // Normal PDF preparation is not an error. Surface a durable failure, or
    // preparation with no progress for at least five minutes.
    if (
      record.state !== "failed" &&
      now.getTime() - Date.parse(record.updatedAt) < 300_000
    )
      continue;
    const id = reportPdfIssueId(record);
    const next = await getNextPatientRetryTime(patientId, id, now);
    issues.push({
      id,
      kind: "failure",
      reasonCode: "report_pdf_failed",
      group: "service",
      revision: Math.floor(Date.parse(record.updatedAt) / 1000),
      fingerprint: await reportPdfFingerprint(record),
      affectedWork: [],
      sourceDocumentIds: [],
      canResolve: false,
      canRetry,
      canExclude: false,
      nextRetryAt: next > now ? next.toISOString() : null,
      cost: 0,
      taskId: null,
      itemId: null,
      refreshId: null,
    });
  }
  return issues;
}
export async function retryReportPdf(input: {
  patientId: string;
  actorId: string;
  issueId: string;
  expectedRevision: number;
  sourceFingerprint: string;
  idempotencyKey: string;
}) {
  const access = await resolvePatientWorkspaceAccessForActor(
    input.actorId,
    input.patientId,
  );
  if (!access.capabilities["analysis.recover"])
    throw new Response(null, {
      status: access.effectiveAccess === "none" ? 404 : 403,
    });
  const accepted = await db.query.patientResolutionCommands.findFirst({
    where: and(
      eq(patientResolutionCommands.patientId, input.patientId),
      eq(patientResolutionCommands.idempotencyKey, input.idempotencyKey),
    ),
  });
  if (accepted) {
    if (
      accepted.commandKind !== "retry" ||
      accepted.issueId !== input.issueId ||
      accepted.actorId !== input.actorId ||
      accepted.sourceRevision !== input.expectedRevision ||
      accepted.sourceFingerprint !== input.sourceFingerprint
    )
      throw new Response("idempotency_conflict", { status: 409 });
    return resumeReportPdfRecovery(accepted);
  }
  const [, type, ...id] = input.issueId.split(":");
  const reportType = parseReportPdfType(type);
  const record = reportType
    ? await resolveReportPdfRecord({ reportType, reportId: id.join(":") })
    : null;
  if (!record || record.patientId !== input.patientId)
    throw new Response(null, { status: 404 });
  if (record.state === "ready" && isCurrentPdfPresentation(record.pdfKey))
    return { state: "ready" as const };
  if (getAnalysisReportDistributionBlock(record, getRuntimeEnv()))
    throw new Response("report_upgrade_required", { status: 409 });
  if (
    input.sourceFingerprint !== (await reportPdfFingerprint(record)) ||
    input.expectedRevision !==
      Math.floor(Date.parse(record.updatedAt ?? "") / 1000)
  )
    throw new Response("stale_evidence", { status: 409 });
  const command = await claimResolutionCommand({
    patientId: input.patientId,
    actorId: input.actorId,
    issueId: input.issueId,
    sourceRevision: input.expectedRevision,
    sourceFingerprint: input.sourceFingerprint,
    idempotencyKey: input.idempotencyKey,
    reviewerAuthority: reviewerAuthority(access),
    commandKind: "retry",
    decision: JSON.stringify({
      type: "retry_pdf",
      reportType: record.reportType,
      reportId: record.reportId,
    }),
    evidenceReferences: "[]",
  });

  return resumeReportPdfRecovery(command);
}
export async function resumeReportPdfRecovery(command: ResolutionCommand) {
  if (await getResolutionPhase(command.id, "complete"))
    return { commandId: command.id, state: "resuming" as const };
  const { reportType, reportId } = JSON.parse(command.decision) as {
    reportType: ReportPdfType;
    reportId: string;
  };
  const queue = getQueueBinding(getRuntimeEnv(), "pdf");
  if (!queue) throw new Error("pdf_queue_unavailable");
  await enqueueReportPdfMessage(
    queue,
    createReportPdfQueueMessage({
      reportType,
      reportId,
      patientId: command.patientId,
      metadata: {
        source: "patient-free-recovery",
        resolutionCommandId: command.id,
      },
    }),
  );
  await appendResolutionPhase(command.id, "work_resumed");
  await appendResolutionPhase(command.id, "complete");
  return { commandId: command.id, state: "resuming" as const };
}
