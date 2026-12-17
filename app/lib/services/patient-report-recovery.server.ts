import { getQueueBinding, getRuntimeEnv } from "@workers/shared/bindings";
import {
  createReportPdfQueueMessage,
  enqueueReportPdfMessage,
} from "@workers/shared/queues";
import { and, eq } from "drizzle-orm";
import type { ReportPdfType } from "~/lib/constants/report-pdf";
import { db } from "~/lib/database/db.server";
import { patientResolutionCommands } from "~/lib/database/schema";
import { isCurrentPdfPresentation } from "~/lib/report-pdf/presentation";
import {
  appendResolutionPhase,
  claimResolutionCommand,
  getResolutionPhase,
  type ResolutionCommand,
  reviewerAuthority,
} from "./patient-action-commands.server";
import { reportPdfFingerprint } from "./patient-report-actions-read.server";
import { resolvePatientWorkspaceAccessForActor } from "./patient-workspace-access.server";
import {
  getAnalysisReportDistributionBlock,
  parseReportPdfType,
  resolveReportPdfRecord,
} from "./report-pdf.server";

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
  if (
    record.state === "ready" &&
    isCurrentPdfPresentation(record.pdfKey, record.reportType)
  )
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
      updatedAtMillis: Date.parse(record.updatedAt ?? ""),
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
