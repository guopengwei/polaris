import { getWorkerDb } from "@workers/shared/database";
import { finalizeJobPayment } from "@workers/shared/payment";
import { and, asc, eq } from "drizzle-orm";
import {
  documentInsights,
  documents,
  documentProcessingJobs as jobs,
} from "~/lib/database/schema";
import { parseInsightMetadata } from "~/lib/documents/metadata-contracts";
import { createLogger } from "~/lib/observability/logger";
import { scopeDocumentAttempt } from "./attempt";
import { createRecoveredDocumentQueueMessage } from "./execution-message";
import { enqueueAiFollowUp } from "./finalization";
import type { DocumentWorkerEnv } from "./index";
import { ensureDocumentReviewTask } from "./manual-review";
import { getLatestDocumentJobId } from "./status";

/** The terminal job transition creates this intent in the same D1 statement. */
export async function repairWorkflowPublications(env: DocumentWorkerEnv) {
  const db = getWorkerDb(env);
  const rows = await db
    .select({
      job: jobs,
      doc: documents,
      insight: documentInsights.insightMetadata,
    })
    .from(jobs)
    .innerJoin(documents, eq(documents.id, jobs.documentId))
    .leftJoin(documentInsights, eq(documentInsights.jobId, jobs.id))
    .where(eq(jobs.publicationPending, true))
    .orderBy(asc(jobs.updatedAt))
    .limit(25);
  const logger = createLogger("document.publication");
  for (const { job, doc, insight } of rows) {
    try {
      const accepted =
        (job.status === "completed" && job.currentStage !== "superseded") ||
        job.status === "needs_manual_review";
      await finalizeJobPayment(db, job.id, "document_ingestion", accepted);
      if (
        accepted &&
        doc.statusVersion === 2 &&
        job.id === (await getLatestDocumentJobId(db, doc.id))
      ) {
        const owner = {
          documentId: doc.id,
          patientId: doc.patientId,
          jobId: job.id,
          expectedAttempt: job.attempts,
          expectedDocumentRevision: 2,
          workflowGeneration: job.executionGeneration,
        };
        const owned = scopeDocumentAttempt(db, owner, true, job.status);
        if (
          doc.status === "manual_review" &&
          job.status === "needs_manual_review"
        ) {
          await ensureDocumentReviewTask(
            owned,
            owner,
            job.lastError ?? "document_review",
            new Date(),
          );
        } else if (doc.status === "ready" && job.status === "completed") {
          const chunks = parseInsightMetadata(insight)?.chunkManifest ?? [];
          const manifest = chunks.flatMap((c) =>
            c &&
            typeof c === "object" &&
            "id" in c &&
            typeof c.id === "string" &&
            "checksum" in c &&
            typeof c.checksum === "string" &&
            "tokenEstimate" in c &&
            typeof c.tokenEstimate === "number"
              ? [
                  {
                    id: c.id,
                    checksum: c.checksum,
                    tokenEstimate: c.tokenEstimate,
                  },
                ]
              : [],
          );
          if (manifest.length) {
            const message = createRecoveredDocumentQueueMessage({
              ...doc,
              jobId: job.id,
              documentId: doc.id,
              jobPriority: job.priority,
              traceId: job.traceId,
              payload: job.payload,
              documentMetadata: doc.metadata,
            });
            await enqueueAiFollowUp(env, message, owner, manifest, logger);
          }
        }
      }
      await db
        .update(jobs)
        .set({ publicationPending: false })
        .where(
          and(
            eq(jobs.id, job.id),
            eq(jobs.executionGeneration, job.executionGeneration),
            eq(jobs.status, job.status),
          ),
        );
    } catch {
      logger.warn("document_publication_repair_pending", { jobId: job.id });
    }
  }
}
