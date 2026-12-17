import { and, desc, eq, sql } from "drizzle-orm";
import type { LoaderFunctionArgs } from "react-router";
import { data } from "react-router";
import { db } from "~/lib/database/db.server";
import { documentProcessingJobs, documents } from "~/lib/database/schema";
import { isPendingPollingStatus } from "~/lib/services/llm-jobs.server";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import { requireUser } from "~/middlewares/auth-guard";

function toIsoString(value: Date | null) {
  return value ? value.toISOString() : null;
}

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const url = new URL(request.url);
  const documentId = url.searchParams.get("documentId");
  const patientIdParam = url.searchParams.get("patientId");

  if (!documentId) {
    return data(
      {
        error: "document_id_required",
        errorCode: "document_id_required",
      },
      { status: 400 },
    );
  }
  if (patientIdParam !== null && !patientIdParam.trim()) {
    return data(
      {
        error: "patient_id_required",
        errorCode: "patient_id_required",
      },
      { status: 400 },
    );
  }
  const expectedPatientId = patientIdParam?.trim() ?? null;

  const document = await db.query.documents.findFirst({
    where: eq(documents.id, documentId),
    columns: {
      id: true,
      patientId: true,
      status: true,
      updatedAt: true,
    },
  });

  if (
    !document ||
    (expectedPatientId && expectedPatientId !== document.patientId)
  ) {
    return data(
      {
        error: "document_not_found",
        errorCode: "document_not_found",
      },
      { status: 404 },
    );
  }

  await assertPatientCapability(user.id, document.patientId, "document.read");

  const jobs = await db
    .select({
      id: documentProcessingJobs.id,
      status: documentProcessingJobs.status,
      currentStage: documentProcessingJobs.currentStage,
      nextRetryAt: documentProcessingJobs.nextRetryAt,
      lastProgressAt: documentProcessingJobs.updatedAt,
      updatedAt: documentProcessingJobs.updatedAt,
      completedAt: documentProcessingJobs.completedAt,
      lastError: documentProcessingJobs.lastError,
    })
    .from(documentProcessingJobs)
    .where(
      and(
        eq(documentProcessingJobs.documentId, documentId),
        eq(documentProcessingJobs.patientId, document.patientId),
      ),
    )
    .orderBy(desc(documentProcessingJobs.queuedAt), sql`rowid DESC`)
    .limit(10);

  const signature = [
    document.status,
    toIsoString(document.updatedAt),
    ...jobs.map((job) =>
      [
        job.id,
        job.status,
        job.currentStage ?? "",
        toIsoString(job.nextRetryAt),
        toIsoString(job.updatedAt),
        toIsoString(job.completedAt),
        job.lastError ?? "",
      ].join("|"),
    ),
  ].join("~");

  return data({
    signature,
    documentStatus: document.status,
    hasPendingJobs: jobs.some((job) => isPendingPollingStatus(job.status)),
    jobs: jobs.map((job) => ({
      id: job.id,
      status: job.status,
      currentStage: job.currentStage,
      nextRetryAt: toIsoString(job.nextRetryAt),
      lastProgressAt: toIsoString(job.lastProgressAt),
      updatedAt: toIsoString(job.updatedAt),
      completedAt: toIsoString(job.completedAt),
      lastError: job.lastError,
    })),
  });
}
