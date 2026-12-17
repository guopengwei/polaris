import { clinicalSummaryGenerationKey } from "@workers/lib/genai/text-generation-contract";
import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import { and, eq, inArray, sql } from "drizzle-orm";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  aiTasks,
  llmJobs,
  patientContextSnapshots,
} from "~/lib/database/schema";
import { patientSnapshotHeads } from "~/lib/database/snapshot-head-schema";
import {
  buildClinicalSummaryIdempotencyKey,
  CLINICAL_SUMMARY_PROMPT_VERSION,
  CLINICAL_SUMMARY_TASK_TYPE,
  extractClinicalSummaryFromSnapshotMetadata,
} from "./clinical-summary.server";

/** Terminal attempts stay immutable; only the active request identity is reused. */
export async function requestClinicalSummary(input: {
  env: Env;
  patientId: string;
  snapshot: { id: string; inputHash: string };
  language: string;
  forceRegenerate?: boolean;
}) {
  const queue = input.env.AI_QUEUE;
  if (!queue) throw new Error("AI_QUEUE binding is not configured");
  const generationKey = clinicalSummaryGenerationKey(input.env);
  const key = buildClinicalSummaryIdempotencyKey({
    patientId: input.patientId,
    generationKey,
    snapshotHash: input.snapshot.inputHash,
    promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
    language: input.language,
  });
  const findActive = () =>
    db.query.aiTasks.findFirst({
      where: and(
        eq(aiTasks.idempotencyKey, key),
        inArray(aiTasks.status, ["queued", "processing"]),
      ),
    });
  let active = await findActive();
  let canonicalOwned = true;
  if (active) {
    const canonical = await db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, active.id),
    });
    canonicalOwned = Boolean(canonical);
    if (
      canonical &&
      ["completed", "failed", "canceled"].includes(canonical.status)
    ) {
      // Repair owners reopened by the former regeneration path. Never reopen
      // their immutable canonical attempt or reuse its terminal intent.
      await db
        .update(aiTasks)
        .set({
          status: "failed",
          lastError: "terminal_attempt_replaced",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(aiTasks.id, active.id),
            inArray(aiTasks.status, ["queued", "processing"]),
          ),
        );
      active = undefined;
    }
  }
  if (!active && !input.forceRegenerate) {
    const failed = await db.query.aiTasks.findFirst({
      where: and(eq(aiTasks.idempotencyKey, key), eq(aiTasks.status, "failed")),
    });
    // Loader polling must not create an unbounded stream of new attempts.
    // Explicit regeneration or new snapshot/language inputs can replace failure.
    if (failed)
      return {
        taskId: failed.id,
        status: failed.status,
        dispatchPending: false,
      };
  }
  if (!active) {
    const now = new Date();
    const id = crypto.randomUUID();
    const traceId = crypto.randomUUID();
    const payload = {
      snapshotId: input.snapshot.id,
      snapshotHash: input.snapshot.inputHash,
      promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
      generationKey,
      forceRegenerate: input.forceRegenerate ?? false,
      runtimeV2: true,
      language: input.language,
    };
    const retire = db
      .update(aiTasks)
      .set({
        idempotencyKey: sql`${aiTasks.idempotencyKey} || ':terminal:' || ${aiTasks.id}`,
      })
      .where(
        and(
          eq(aiTasks.idempotencyKey, key),
          inArray(aiTasks.status, ["completed", "failed"]),
        ),
      );
    const owner = db.insert(aiTasks).values({
      id,
      patientId: input.patientId,
      taskType: CLINICAL_SUMMARY_TASK_TYPE,
      status: "queued",
      priority: "interactive",
      idempotencyKey: key,
      payload: JSON.stringify(payload),
      traceId,
      queuedAt: now,
      updatedAt: now,
    });
    try {
      await retire;
      // The clinical-summary outbox trigger creates the canonical job atomically.
      await owner;
    } catch (error) {
      if (!(await findActive())) throw error;
    }
    active = await findActive();
    if (!active) throw new Error("clinical_summary_request_not_persisted");
    // The unique key may have been won by another producer during rollout.
    canonicalOwned =
      active.id === id ||
      Boolean(
        await db.query.llmJobs.findFirst({
          columns: { id: true },
          where: eq(llmJobs.id, active.id),
        }),
      );
  }
  let dispatchPending = false;
  if (canonicalOwned && active.status === "queued") {
    const dispatch = await dispatchLlmJob(db, queue, {
      jobId: active.id,
      worker: "ai",
    });
    if (dispatch.disposition === "not_dispatchable")
      throw new Error("clinical_summary_not_dispatchable");
    dispatchPending = dispatch.disposition === "pending_recovery";
  }
  return { taskId: active.id, status: active.status, dispatchPending };
}

export async function getActiveClinicalSummaryTask(input: {
  generationKey: string;
  patientId: string;
  snapshotHash: string;
  language: string;
}) {
  const key = buildClinicalSummaryIdempotencyKey({
    ...input,
    promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
  });
  const task = await db.query.aiTasks.findFirst({
    where: and(
      eq(aiTasks.idempotencyKey, key),
      inArray(aiTasks.status, ["queued", "processing"]),
    ),
  });
  return task ? { taskId: task.id, status: task.status } : null;
}

export function summaryObservationSignature(input: {
  patientId: string;
  language: string;
  snapshotHash: string | null;
  task: { taskId: string; status: string } | null;
  text: string | null;
  generatedAt: string | null;
}) {
  return sha256Hex(
    JSON.stringify([
      input.patientId,
      input.language,
      CLINICAL_SUMMARY_PROMPT_VERSION,
      input.snapshotHash,
      input.task?.taskId,
      input.task?.status,
      input.text,
      input.generatedAt,
    ]),
  );
}

export async function readSummaryObservation(
  patientId: string,
  language: string,
  canRequest: boolean,
  generationKey: string,
) {
  const [current] = await db
    .select({
      dirty: patientSnapshotHeads.dirty,
      hash: patientContextSnapshots.inputHash,
      metadata: patientContextSnapshots.metadata,
      hasSummary: sql<number>`length(${patientContextSnapshots.summary}) > 0`,
    })
    .from(patientSnapshotHeads)
    .leftJoin(
      patientContextSnapshots,
      and(
        eq(patientSnapshotHeads.snapshotId, patientContextSnapshots.id),
        eq(patientContextSnapshots.patientId, patientId),
      ),
    )
    .where(eq(patientSnapshotHeads.patientId, patientId))
    .limit(1);
  if (current?.dirty) return "snapshot-dirty";
  const snapshotHash = current?.hash ?? null;
  const cached = snapshotHash
    ? extractClinicalSummaryFromSnapshotMetadata({
        snapshotHash,
        snapshotMetadata: current?.metadata ?? null,
        language,
        generationKey,
        promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
      })
    : null;
  const key = snapshotHash
    ? buildClinicalSummaryIdempotencyKey({
        patientId,
        snapshotHash,
        language,
        generationKey,
        promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
      })
    : null;
  const owner =
    key &&
    (await db.query.aiTasks.findFirst({
      columns: { id: true, status: true },
      where: and(
        eq(aiTasks.patientId, patientId),
        eq(aiTasks.idempotencyKey, key),
      ),
    }));
  const visible =
    owner &&
    ((canRequest && current?.hasSummary && !cached) ||
      owner.status === "queued" ||
      owner.status === "processing");
  return summaryObservationSignature({
    patientId,
    language,
    snapshotHash,
    task: visible && owner ? { taskId: owner.id, status: owner.status } : null,
    text: cached?.text ?? null,
    generatedAt: cached?.generatedAt ?? null,
  });
}
