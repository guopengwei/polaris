import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import { isLlmJobRuntimeV2AiEnabled } from "@workers/shared/llm-jobs/flags";
import { createAiQueueMessage, enqueueAiMessage } from "@workers/shared/queues";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { aiTasks, llmJobs } from "~/lib/database/schema";
import {
  buildClinicalSummaryIdempotencyKey,
  CLINICAL_SUMMARY_PROMPT_VERSION,
  CLINICAL_SUMMARY_TASK_TYPE,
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
  const runtimeV2 = isLlmJobRuntimeV2AiEnabled(input.env);
  const key = buildClinicalSummaryIdempotencyKey({
    patientId: input.patientId,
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
  if (active && runtimeV2) {
    const canonical = await db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, active.id),
    });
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
      forceRegenerate: input.forceRegenerate ?? false,
      runtimeV2,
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
    if (!runtimeV2 && active.id === id) {
      try {
        await enqueueAiMessage(
          queue,
          createAiQueueMessage({
            taskId: id,
            patientId: input.patientId,
            taskType: CLINICAL_SUMMARY_TASK_TYPE,
            priority: "interactive",
            traceId,
            documentIds: [],
            language: input.language,
            payload,
          }),
        );
      } catch (error) {
        await db
          .update(aiTasks)
          .set({
            status: "failed",
            lastError: "queue_send_failed",
            updatedAt: new Date(),
          })
          .where(eq(aiTasks.id, id));
        throw error;
      }
    }
  }
  let dispatchPending = false;
  if (runtimeV2 && active.status === "queued") {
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
