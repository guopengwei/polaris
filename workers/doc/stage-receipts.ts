import type { Env } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import { and, eq } from "drizzle-orm";
import {
  documentProcessingJobs,
  documentStageCandidates,
  documentStageReceipts as receipts,
} from "~/lib/database/schema";
import { STRUCTURED_DOCUMENT_MODEL } from "~/lib/documents/structured-extraction";
import {
  type DocumentAttempt,
  documentAttemptFence,
  scopeDocumentAttempt,
} from "./attempt";
import { digestText, transcriptionContract } from "./date-transcription";
import { isPhiAiProcessingApproved } from "./phi-processing";

export type StageCheckpoint = <T>(
  stage: "transcription" | "structured" | "dates",
  chunk: number,
  input: string,
  compute: () => Promise<T>,
) => Promise<T>;

export function documentStages(
  env: Env,
  owner: DocumentAttempt,
  generation: number,
  deadline: number,
) {
  const db = getWorkerDb(env);
  const owned = scopeDocumentAttempt(db, owner, true, "processing");
  const prefix = `insights/${owner.patientId}/${owner.documentId}/stages/${owner.jobId}/${generation}/`;

  const assertCurrent = async () => {
    if (deadline - Date.now() < 1000 || !isPhiAiProcessingApproved(env))
      throw new Error("document_processing_unavailable");
    const [row] = await db
      .select({ id: documentProcessingJobs.id })
      .from(documentProcessingJobs)
      .where(
        and(
          eq(documentProcessingJobs.id, owner.jobId),
          eq(documentProcessingJobs.executionGeneration, generation),
          documentAttemptFence(owner, true, "processing"),
        ),
      )
      .limit(1);
    if (!row) throw new Error("document_revision_changed");
  };
  const checkpoint: StageCheckpoint = async (stage, chunk, input, compute) => {
    await assertCurrent();
    const contract =
      stage === "transcription"
        ? transcriptionContract()
        : "structured-v1/" + STRUCTURED_DOCUMENT_MODEL;
    const inputDigest = await digestText(JSON.stringify([contract, input]));
    const where = and(
      eq(receipts.jobId, owner.jobId),
      eq(receipts.generation, generation),
      eq(receipts.stage, stage),
      eq(receipts.chunkIndex, chunk),
    );
    const read = () => db.query.documentStageReceipts.findFirst({ where });
    let receipt = await read();
    if (!receipt) {
      const startedAt = Date.now();
      await owned
        .update(documentProcessingJobs)
        .set({
          currentStage:
            stage === "dates"
              ? "checking_dates"
              : stage === "structured"
                ? "structured_extraction"
                : "content_ingestion",
          updatedAt: new Date(startedAt),
        })
        .where(eq(documentProcessingJobs.id, owner.jobId));
      const value = await compute();
      await assertCurrent();
      const body = JSON.stringify(value);
      const outputKey = prefix + crypto.randomUUID() + ".json";
      const outputDigest = await digestText(body);
      const [candidate] = await owned
        .insert(documentStageCandidates)
        .values({
          outputKey,
          documentId: owner.documentId,
          patientId: owner.patientId,
          // Retain the candidate past this invocation's maximum extraction step.
          cleanupAfter: new Date(Date.now() + 13 * 60_000),
        })
        .returning({ outputKey: documentStageCandidates.outputKey });
      if (!candidate) throw new Error("document_revision_changed");
      await env.R2.put(outputKey, body);
      await assertCurrent();
      const [saved] = await owned
        .insert(receipts)
        .values({
          jobId: owner.jobId,
          generation,
          stage,
          chunkIndex: chunk,
          inputDigest,
          outputKey,
          outputDigest,
          contract,
          startedAt,
          completedAt: Date.now(),
        })
        .onConflictDoNothing()
        .returning({ id: receipts.jobId })
        .catch(async (error: unknown) => {
          const published = await read();
          if (
            published?.outputKey === outputKey &&
            published.outputDigest === outputDigest
          )
            return [{ id: owner.jobId }];
          throw error;
        });
      if (saved) return value;
      // A definite zero-row result means this candidate never became a pointer.
      await env.R2.delete(outputKey);
      receipt = await read();
    }
    if (
      !receipt ||
      receipt.inputDigest !== inputDigest ||
      !receipt.outputKey.startsWith(prefix)
    )
      throw new Error("document_checkpoint_mismatch");
    const object = await env.R2.get(receipt.outputKey);
    const body = await object?.text();
    if (!body || (await digestText(body)) !== receipt.outputDigest)
      throw new Error("document_checkpoint_corrupt");
    return JSON.parse(body);
  };
  return { checkpoint, assertCurrent, deadline };
}
