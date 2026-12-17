import type { WorkerContext } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import type { TrialMatchingQueueMessage } from "@workers/shared/queues";
import { eq, sql } from "drizzle-orm";
import { trialMatchingJobs } from "~/lib/database/schema";
import type { TrialAssessmentBatcher } from "./assessment-batching";
import { createWorkerTrialMatchCheckpointStore } from "./checkpoint";
import type { TrialMatcherWorkerEnv } from "./index";
import {
  type AssessmentOwner,
  ParallelTrialAssessmentStore,
  runParallelAssessments,
} from "./parallel-assessment";
import { recordTrialPerformance } from "./performance";

const GLOBAL_TRIAL_BATCH_LIMIT = 3;

export async function processAssessmentPhase(input: {
  context: WorkerContext<TrialMatcherWorkerEnv>;
  message: TrialMatchingQueueMessage;
  continuation: { assessBatchIndex?: number; totalBatches?: number };
  assessment: TrialAssessmentBatcher;
  owner?: AssessmentOwner;
  assertOwned?: () => Promise<void>;
  queueNext: (
    phase: "assess" | "finalize",
    cursor: number,
    total: number,
    delayMs?: number,
  ) => Promise<void>;
}) {
  const { context, message, assessment } = input;
  const db = getWorkerDb(context.env);
  const parallel = new ParallelTrialAssessmentStore({
    db: context.env.DB,
    r2: context.env.R2,
  });
  const updateProgress = async (count: number) => {
    await input.assertOwned?.();
    await db
      .update(trialMatchingJobs)
      .set({
        matchCount: sql`MAX(${trialMatchingJobs.matchCount}, ${count})`,
        updatedAt: new Date(),
      })
      .where(eq(trialMatchingJobs.id, message.jobId));
  };
  if (input.owner && (await parallel.isParallel(message.jobId))) {
    const start = Date.now();
    // A canonical invocation owns several independently durable batches. Stop
    // provider work before the two-minute window ends, leaving time to publish.
    const progress = await runParallelAssessments({
      store: parallel,
      jobId: message.jobId,
      owner: input.owner,
      concurrency: Math.max(
        1,
        Math.min(
          GLOBAL_TRIAL_BATCH_LIMIT,
          Number(context.env.TRIAL_ASSESSMENT_PARALLELISM) || 1,
        ),
      ),
      globalConcurrency: GLOBAL_TRIAL_BATCH_LIMIT,
      budgetMs: 120_000,
      beforePersist: input.assertOwned,
      assess: (batch, search, deadlineAt) =>
        assessment.run({
          batch,
          contextSummary: search.contextSummary,
          searchTerms: search.searchTerms,
          language: search.language,
          guidelineSeed: search.guidelineSeed,
          promptVersion: message.promptVersion,
          deadlineAt,
        }),
      onProgress: (p) => updateProgress(p.assessed),
    });
    await updateProgress(progress.assessed);
    context.logger.info("trial_assessment_window", {
      jobId: message.jobId,
      durationMs: Date.now() - start,
      ...progress,
    });
    recordTrialPerformance(context, "assessment_window", {
      durationMs: Date.now() - start,
      ...progress,
    });
    if (progress.failed > 0)
      throw new Error("trial-assessment-batch-exhausted");
    const complete = progress.completed === progress.total;
    const ready =
      complete ||
      (await parallel.hasReadyBatch(message.jobId, GLOBAL_TRIAL_BATCH_LIMIT));
    await input.queueNext(
      complete ? "finalize" : "assess",
      progress.completed,
      progress.total,
      ready ? 0 : 15_000,
    );
    return;
  }

  // Existing manifest versions retain serial cursor semantics until drained.
  const store = createWorkerTrialMatchCheckpointStore(context);
  const checkpoint = await store.load(message.jobId);
  if (!checkpoint) throw new Error("Trial matching checkpoint not found.");
  const batchIndex =
    input.continuation.assessBatchIndex ?? checkpoint.currentBatchIndex;
  if (batchIndex < checkpoint.currentBatchIndex) return;
  if (batchIndex > checkpoint.currentBatchIndex)
    throw new Error(
      `Out-of-order assessment continuation: expected ${checkpoint.currentBatchIndex}, received ${batchIndex}`,
    );
  const batch = checkpoint.assessmentBatches[batchIndex];
  if (batch?.length) {
    Object.assign(
      checkpoint.assessedResults,
      await assessment.run({
        batch,
        contextSummary: checkpoint.contextSummary,
        searchTerms: checkpoint.searchTerms,
        language: checkpoint.language,
        guidelineSeed: checkpoint.guidelineSeed,
        promptVersion: message.promptVersion,
      }),
    );
  }
  await input.assertOwned?.();
  checkpoint.currentBatchIndex = batchIndex + 1;
  await store.save(message.jobId, checkpoint, {
    phase: "assess",
    cursor: checkpoint.currentBatchIndex,
  });
  await updateProgress(Object.keys(checkpoint.assessedResults).length);
  const total = checkpoint.assessmentBatches.length;
  await input.queueNext(
    checkpoint.currentBatchIndex < total ? "assess" : "finalize",
    checkpoint.currentBatchIndex,
    total,
  );
}
