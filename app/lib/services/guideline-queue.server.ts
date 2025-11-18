import { createGuidelineQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { guidelineJobs } from "~/lib/database/schema";

type EnqueueBase = {
  patientId: string;
  contextHash: string;
  maxAttempts?: number;
};

type EnqueueRecommendation = EnqueueBase & {
  type: "recommendation";
  limit?: number;
};

type EnqueueAnalysis = EnqueueBase & {
  type: "analysis";
  guidelineId: string;
  force?: boolean;
};

type EnqueueSecondOpinion = EnqueueBase & {
  type: "second-opinion";
  guidelineId: string;
  questionHash: string;
  questions: string[];
  force?: boolean;
};

type EnqueueInput =
  | EnqueueRecommendation
  | EnqueueAnalysis
  | EnqueueSecondOpinion;

type EnvWithGuidelineQueue = Env & { GUIDELINE_QUEUE?: Queue };
type GuidelineJobRecord = typeof guidelineJobs.$inferSelect;

const DEFAULT_JOB_TIMEOUT_MS = 120_000;
const DEFAULT_POLL_INTERVAL_MS = 1_500;

export async function enqueueGuidelineJob(
  env: EnvWithGuidelineQueue,
  input: EnqueueInput,
): Promise<{ jobId: string }> {
  const queue = env.GUIDELINE_QUEUE;
  if (!queue) {
    throw new Error("GUIDELINE_QUEUE binding is not configured");
  }

  const jobId = crypto.randomUUID();
  const now = new Date();

  await db.insert(guidelineJobs).values({
    id: jobId,
    type: input.type,
    patientId: input.patientId,
    guidelineId: "guidelineId" in input ? input.guidelineId : null,
    contextHash: input.contextHash,
    questionHash: "questionHash" in input ? input.questionHash : null,
    status: "queued",
    attempts: 0,
    maxAttempts: input.maxAttempts ?? 5,
    payload: JSON.stringify({
      force: "force" in input ? (input.force ?? false) : undefined,
      questions: "questions" in input ? input.questions : undefined,
      limit: input.type === "recommendation" ? input.limit : undefined,
    }),
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });

  const message = createGuidelineQueueMessage({
    jobId,
    type: input.type,
    patientId: input.patientId,
    guidelineId: "guidelineId" in input ? input.guidelineId : undefined,
    contextHash: input.contextHash,
    questions: "questions" in input ? input.questions : undefined,
    questionHash: "questionHash" in input ? input.questionHash : undefined,
    limit: input.type === "recommendation" ? input.limit : undefined,
    force: "force" in input ? input.force : undefined,
  });

  await queue.send(message);

  return { jobId };
}

export async function waitForGuidelineJob<T = unknown>(
  jobId: string,
  options?: { timeoutMs?: number; pollIntervalMs?: number },
): Promise<null | (GuidelineJobRecord & { parsedResult: T | null })> {
  const timeout = options?.timeoutMs ?? DEFAULT_JOB_TIMEOUT_MS;
  const pollInterval = options?.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;
  const start = Date.now();

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const records = await db
      .select()
      .from(guidelineJobs)
      .where(eq(guidelineJobs.id, jobId))
      .limit(1);
    const job = records[0];
    if (!job) return null;

    if (job.status === "completed" || job.status === "failed") {
      let parsedResult: T | null = null;
      if (job.result) {
        try {
          parsedResult = JSON.parse(job.result) as T;
        } catch {
          parsedResult = null;
        }
      }
      return Object.assign(job, { parsedResult });
    }

    if (Date.now() - start >= timeout) {
      return null;
    }
    await new Promise((resolve) => setTimeout(resolve, pollInterval));
  }
}
