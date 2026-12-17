import { getWorkerDb } from "@workers/shared/database";
import type { ReportEmailQueueMessage } from "@workers/shared/queues";
import { sql } from "drizzle-orm";
import {
  deepSearchReports,
  guidelineAnalysisRuns,
  llmJobs,
  molecularTumorBoardReports,
  secondOpinionReports,
} from "~/lib/database/schema";
import {
  type PatientWorkspaceAccess,
  resolvePatientWorkspaceAccessForActor,
} from "~/lib/services/patient-workspace-access.server";
import {
  getAnalysisReportDistributionBlock,
  type ReportPdfRecord,
  resolveReportPdfRecord,
} from "~/lib/services/report-pdf.server";

export type ReportAuthority = {
  record: ReportPdfRecord;
  access: PatientWorkspaceAccess;
};

export function reportRevision({ record, access }: ReportAuthority) {
  return JSON.stringify([
    record.reportType,
    record.reportId,
    record.patientId,
    record.pdfKey,
    record.updatedAt,
    record.promptVersion,
    record.schemaVersion,
    access.actor.id,
    access.actor.role,
    access.actor.mode,
    access.relationship?.id,
    access.relationship?.manageConfirmedAt,
    ...(record.reportType === "patient-education"
      ? [record.educationSourceRef]
      : []),
  ]);
}

export async function currentReportAuthority(
  env: Env,
  message: ReportEmailQueueMessage,
) {
  const db = getWorkerDb(env);
  try {
    const [record, access] = await Promise.all([
      resolveReportPdfRecord(message, db, env),
      resolvePatientWorkspaceAccessForActor(
        message.requestedBy,
        message.patientId,
        db,
      ),
    ]);
    if (
      !record ||
      record.patientId !== message.patientId ||
      !record.updatedAt ||
      record.state !== "ready" ||
      record.pdfKey !== message.pdfR2Key ||
      getAnalysisReportDistributionBlock(record, env) ||
      !access.capabilities["document.write"]
    )
      return null;
    return { record, access };
  } catch (error) {
    if (error instanceof Response && error.status === 404) return null;
    throw error;
  }
}

const tables = {
  "deep-search": deepSearchReports,
  "second-opinion": secondOpinionReports,
  guideline: guidelineAnalysisRuns,
  mtb: molecularTumorBoardReports,
  "patient-education": llmJobs,
};

// The policy resolver makes the decision. Fence its inputs again in the actual
// lease -> submitting UPDATE, after R2 IO, so a stale decision cannot commit.
export function reportSubmissionFence({
  record: r,
  access: a,
}: ReportAuthority) {
  const updated = Date.parse(r.updatedAt ?? "") / 1000;
  const revision =
    r.reportType === "trial-search"
      ? sql`EXISTS(SELECT 1 FROM trial_matching_jobs j JOIN trial_search_pdfs p
        ON p.id=j.id AND p.patient_id=j.patient_id AND p.context_hash=j.context_hash
        AND p.prompt_version=j.prompt_version AND p.schema_version=j.schema_version
        WHERE j.id=${r.reportId} AND j.patient_id=${r.patientId} AND j.status='completed'
        AND p.created_at=${updated} AND p.pdf_key=${r.pdfKey}
        AND j.prompt_version=${r.promptVersion} AND j.schema_version=${r.schemaVersion})`
      : sql`EXISTS(SELECT 1 FROM ${tables[r.reportType]} r
        WHERE r.id=${r.reportId} AND r.patient_id=${r.patientId}
        AND r.pdf_key=${r.pdfKey} AND r.updated_at=${updated} AND r.status='completed'
        AND ${
          r.reportType === "patient-education"
            ? sql`r.worker='pro-reports' AND r.job_type='patient_education' AND r.prompt_version=${r.promptVersion} AND r.schema_version=${r.schemaVersion} AND r.result_ref=${r.educationSourceRef ?? null}`
            : sql`r.prompt_version=${r.promptVersion} AND r.schema_version=${r.schemaVersion}`
        })`;
  const actor = a.actor;
  const grant = a.relationship;
  const scope =
    actor.mode === "caregiver"
      ? sql`EXISTS(SELECT 1 FROM patient_caregivers g
        WHERE g.id=${grant?.id ?? null} AND g.patient_id=p.id AND g.caregiver_id=a.id
        AND g.status='accepted' AND g.role='manage' AND g.deleted_at IS NULL
        AND g.revoked_at IS NULL AND g.manage_confirmed_by=p.id
        AND g.manage_confirmed_at=${grant?.manageConfirmedAt ? Date.parse(grant.manageConfirmedAt) / 1000 : null})`
      : actor.mode === "proxy-owner"
        ? sql`p.is_proxy=1 AND p.proxy_owner_id=a.id`
        : actor.mode === "patient"
          ? sql`p.is_proxy=0 AND a.id=p.id`
          : sql`1`;
  return sql`${revision} AND EXISTS(SELECT 1 FROM user a JOIN user p ON p.id=${r.patientId}
      WHERE a.id=${actor.id} AND a.role=${actor.role} AND a.banned=0 AND a.emailVerified=1
      AND p.banned=0 AND p.role='patient' AND (${scope}))`;
}
