import type { Env } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import { and, desc, eq, sql } from "drizzle-orm";
import {
  documentInsights,
  documentProcessingJobs as jobs,
  documentStageReceipts as receipts,
} from "~/lib/database/schema";
import { computeSha256Hex } from "~/lib/documents/chunking";
import { parseInsightMetadata } from "~/lib/documents/metadata-contracts";
import { type GeminiMarkdownResult, GOOGLE_MODEL_NAME } from "./gemini";

export const transcriptionContract = () => `visual-v1/${GOOGLE_MODEL_NAME}`;
export const digestText = (value: string) =>
  computeSha256Hex(new TextEncoder().encode(value));

/** Called only for a validated date-only command, after verifying the source bytes. */
export async function reuseDateTranscription(
  env: Env,
  message: { patientId: string; documentId: string; jobId: string },
  input: string,
): Promise<Omit<GeminiMarkdownResult, "rawResponse"> | null> {
  const db = getWorkerDb(env);
  const [prior] = await db
    .select({
      jobId: jobs.id,
      generation: jobs.executionGeneration,
      insight: documentInsights.insightMetadata,
    })
    .from(jobs)
    .leftJoin(documentInsights, eq(documentInsights.jobId, jobs.id))
    .where(
      and(
        eq(jobs.documentId, message.documentId),
        eq(jobs.patientId, message.patientId),
        sql`${jobs.id} <> ${message.jobId}`,
      ),
    )
    .orderBy(desc(jobs.queuedAt), sql`document_processing_jobs.rowid DESC`)
    .limit(1);
  if (
    !prior ||
    parseInsightMetadata(prior.insight)?.manualReviewReason !==
      "missing_clinical_dates"
  )
    return null;
  const receipt = await db.query.documentStageReceipts.findFirst({
    where: and(
      eq(receipts.jobId, prior.jobId),
      eq(receipts.generation, prior.generation),
      eq(receipts.stage, "transcription"),
      eq(receipts.chunkIndex, 0),
      eq(receipts.contract, transcriptionContract()),
    ),
  });
  if (
    !receipt ||
    receipt.inputDigest !==
      (await digestText(JSON.stringify([transcriptionContract(), input])))
  )
    return null;
  const prefix = `insights/${message.patientId}/${message.documentId}/stages/${prior.jobId}/${prior.generation}/`;
  if (!receipt.outputKey.startsWith(prefix)) return null;
  const object = await env.R2.get(receipt.outputKey);
  const body = await object?.text();
  if (!body || (await digestText(body)) !== receipt.outputDigest) return null;
  return JSON.parse(body);
}
