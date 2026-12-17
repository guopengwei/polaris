import { getR2Binding } from "@workers/shared/bindings";
import { and, desc, eq, isNotNull } from "drizzle-orm";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import { guidelineJobs, llmJobs } from "~/lib/database/schema";
import {
  educationPdfKey,
  readEducationSource,
} from "~/lib/pro-reports/artifacts";
import { getLatestPatientSnapshot } from "./patient-snapshot-read.server";

export type ProfessionalReportArtifact = {
  id: string;
  pdfKey: string | null;
  sourceRevision?: string;
  completedAt: Date | string | null;
  snapshotId: string | null;
  guidelineJobId: string | null;
  guidelineCompletedAt: Date | string | null;
  stale: boolean;
};

/** Keep the last published artifact readable while a replacement executes. */
export async function getProfessionalReportArtifact(
  patientId: string,
  jobType: "his_export" | "patient_education",
) {
  const published = await db.query.llmJobs.findFirst({
    where: and(
      eq(llmJobs.patientId, patientId),
      eq(llmJobs.worker, "pro-reports"),
      eq(llmJobs.jobType, jobType),
      eq(llmJobs.status, "completed"),
      isNotNull(llmJobs.resultRef),
    ),
    orderBy: [
      desc(llmJobs.completedAt),
      desc(llmJobs.createdAt),
      desc(llmJobs.id),
    ],
  });
  if (!published) return null;
  let pdfKey = published.pdfKey;
  if (jobType === "patient_education") {
    const bucket = getR2Binding();
    if (!(await readEducationSource(bucket, published))) return null;
    pdfKey = await educationPdfKey(bucket, published);
  }
  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(published.payload ?? "{}");
  } catch {
    /* Legacy artifact with unknown provenance. */
  }
  const snapshotId =
    typeof payload.snapshotId === "string" ? payload.snapshotId : null;
  const guidelineJobId =
    typeof payload.guidelineJobId === "string" ? payload.guidelineJobId : null;
  const [head, guideline, latestGuideline] = await Promise.all([
    getLatestPatientSnapshot(db, patientId),
    guidelineJobId
      ? db.query.guidelineJobs.findFirst({
          where: and(
            eq(guidelineJobs.id, guidelineJobId),
            eq(guidelineJobs.patientId, patientId),
          ),
        })
      : null,
    guidelineJobId
      ? db.query.guidelineJobs.findFirst({
          where: and(
            eq(guidelineJobs.patientId, patientId),
            eq(guidelineJobs.type, "analysis"),
            eq(
              guidelineJobs.audience,
              payload.audience === "caregiver" ? "caregiver" : "patient",
            ),
            eq(guidelineJobs.status, "completed"),
          ),
          orderBy: [
            desc(guidelineJobs.completedAt),
            desc(guidelineJobs.createdAt),
          ],
        })
      : null,
  ]);
  const artifact: ProfessionalReportArtifact = {
    id: published.id,
    sourceRevision: published.resultRef
      ? await sha256Hex(published.resultRef)
      : undefined,
    pdfKey,
    completedAt: published.completedAt,
    snapshotId,
    guidelineJobId,
    guidelineCompletedAt: guideline?.completedAt ?? null,
    stale:
      !snapshotId ||
      snapshotId !== head?.id ||
      Boolean(guidelineJobId && guidelineJobId !== latestGuideline?.id),
  };
  return { resultRef: published.resultRef, artifact };
}
