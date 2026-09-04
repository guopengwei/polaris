import { and, eq, inArray } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  aiTasks,
  deepSearchReports,
  guidelineJobs,
  molecularTumorBoardReports,
  trialCandidateAssessments,
  trialMatchingJobs,
} from "~/lib/database/schema";

import type {
  LlmJobOwnerTerminalizer,
  LlmJobOwnerTerminalizerResult,
} from "./terminalizer";
import type { LlmJobWorker } from "./types";

type Database = DrizzleD1Database<typeof schema>;
type OwnerStatus = { status: string } | undefined;

function ownerId(job: Parameters<LlmJobOwnerTerminalizer["fail"]>[0]) {
  return job.legacyJobId ?? job.id;
}

function assertCompleted(owner: OwnerStatus, jobId: string): void {
  if (!owner) throw new Error(`llm_job_owner_not_found:${jobId}`);
  if (owner.status !== "completed") {
    throw new Error(`llm_job_owner_not_completed:${jobId}:${owner.status}`);
  }
}

async function readOwnerStatus(
  db: Database,
  worker: LlmJobWorker,
  id: string,
): Promise<OwnerStatus> {
  switch (worker) {
    case "ai":
      return db.query.aiTasks.findFirst({
        columns: { status: true },
        where: eq(aiTasks.id, id),
      });
    case "guideline":
      return db.query.guidelineJobs.findFirst({
        columns: { status: true },
        where: eq(guidelineJobs.id, id),
      });
    case "second-opinion":
      return db.query.guidelineJobs.findFirst({
        columns: { status: true },
        where: and(
          eq(guidelineJobs.id, id),
          eq(guidelineJobs.type, "second-opinion"),
        ),
      });
    case "deep-search":
      return db.query.deepSearchReports.findFirst({
        columns: { status: true },
        where: eq(deepSearchReports.id, id),
      });
    case "trial-matcher":
      return db.query.trialMatchingJobs.findFirst({
        columns: { status: true },
        where: eq(trialMatchingJobs.id, id),
      });
    case "molecular-tumor-board":
      return db.query.molecularTumorBoardReports.findFirst({
        columns: { status: true },
        where: eq(molecularTumorBoardReports.id, id),
      });
    case "document":
    case "pro-reports":
      return undefined;
  }
}

async function failOwner(
  db: Database,
  worker: LlmJobWorker,
  id: string,
  code: string,
): Promise<LlmJobOwnerTerminalizerResult> {
  const now = new Date();
  let repaired = false;
  switch (worker) {
    case "ai":
      repaired =
        (
          await db
            .update(aiTasks)
            .set({
              status: "failed",
              lastError: code,
              completedAt: now,
              updatedAt: now,
            })
            .where(
              and(
                eq(aiTasks.id, id),
                inArray(aiTasks.status, ["queued", "processing"]),
              ),
            )
            .returning({ id: aiTasks.id })
        ).length > 0;
      break;
    case "guideline":
      repaired =
        (
          await db
            .update(guidelineJobs)
            .set({
              status: "failed",
              lastError: code,
              completedAt: now,
              updatedAt: now,
            })
            .where(
              and(
                eq(guidelineJobs.id, id),
                inArray(guidelineJobs.status, ["queued", "processing"]),
              ),
            )
            .returning({ id: guidelineJobs.id })
        ).length > 0;
      break;
    case "second-opinion":
      repaired =
        (
          await db
            .update(guidelineJobs)
            .set({
              status: "failed",
              lastError: code,
              completedAt: now,
              updatedAt: now,
            })
            .where(
              and(
                eq(guidelineJobs.id, id),
                eq(guidelineJobs.type, "second-opinion"),
                inArray(guidelineJobs.status, ["queued", "processing"]),
              ),
            )
            .returning({ id: guidelineJobs.id })
        ).length > 0;
      break;
    case "deep-search":
      repaired =
        (
          await db
            .update(deepSearchReports)
            .set({ status: "failed", completedAt: now, updatedAt: now })
            .where(
              and(
                eq(deepSearchReports.id, id),
                inArray(deepSearchReports.status, ["queued", "processing"]),
              ),
            )
            .returning({ id: deepSearchReports.id })
        ).length > 0;
      break;
    case "trial-matcher":
      repaired =
        (
          await db
            .update(trialMatchingJobs)
            .set({
              status: "failed",
              lastError: code,
              completedAt: now,
              updatedAt: now,
            })
            .where(
              and(
                eq(trialMatchingJobs.id, id),
                inArray(trialMatchingJobs.status, [
                  "pending",
                  "queued",
                  "processing",
                ]),
              ),
            )
            .returning({ id: trialMatchingJobs.id })
        ).length > 0;
      break;
    case "molecular-tumor-board": {
      const reports = await db
        .update(molecularTumorBoardReports)
        .set({
          status: "failed",
          lastError: code,
          completedAt: now,
          updatedAt: now,
        })
        .where(
          and(
            eq(molecularTumorBoardReports.id, id),
            inArray(molecularTumorBoardReports.status, [
              "queued",
              "processing",
            ]),
          ),
        )
        .returning({ id: molecularTumorBoardReports.id });
      const tasks = await db
        .update(aiTasks)
        .set({
          status: "failed",
          lastError: code,
          completedAt: now,
          updatedAt: now,
        })
        .where(
          and(
            eq(aiTasks.id, id),
            inArray(aiTasks.status, ["queued", "processing"]),
          ),
        )
        .returning({ id: aiTasks.id });
      repaired = reports.length > 0 || tasks.length > 0;
      break;
    }
    case "document":
    case "pro-reports":
      return { repaired: false };
  }

  const owner = await readOwnerStatus(db, worker, id);
  if (!owner) throw new Error(`llm_job_owner_not_found:${id}`);
  if (owner.status !== "failed") {
    throw new Error(`llm_job_owner_failure_conflict:${id}:${owner.status}`);
  }
  return { repaired };
}

export function createAnalysisOwnerTerminalizer(
  db: Database,
  worker: LlmJobWorker,
): LlmJobOwnerTerminalizer {
  return {
    async complete(job) {
      if (
        worker === "trial-matcher" &&
        job.jobType === "trial-candidate-assessment"
      ) {
        const assessment = await db.query.trialCandidateAssessments.findFirst({
          columns: { id: true },
          where: and(
            eq(trialCandidateAssessments.id, job.id),
            eq(trialCandidateAssessments.patientId, job.patientId),
          ),
        });
        if (!assessment) {
          throw new Error(`llm_job_owner_not_completed:${job.id}`);
        }
        return { repaired: false };
      }
      if (worker === "pro-reports" || worker === "document") {
        return { repaired: false };
      }
      assertCompleted(await readOwnerStatus(db, worker, ownerId(job)), job.id);
      return { repaired: false };
    },
    async fail(job, code) {
      if (
        worker === "trial-matcher" &&
        job.jobType === "trial-candidate-assessment"
      ) {
        return { repaired: false };
      }
      return failOwner(db, worker, ownerId(job), code);
    },
  };
}

export function createDurableArtifactOwnerTerminalizer(
  bucket: R2Bucket,
): LlmJobOwnerTerminalizer {
  return {
    async complete(job, result) {
      const resultRef =
        typeof result === "string"
          ? result
          : result && typeof result === "object" && "resultRef" in result
            ? String(result.resultRef)
            : job.resultRef;
      if (!resultRef || !(await bucket.head(resultRef))) {
        throw new Error(`llm_job_owner_artifact_missing:${job.id}`);
      }
      return { repaired: false };
    },
    async fail() {
      return { repaired: false };
    },
  };
}
