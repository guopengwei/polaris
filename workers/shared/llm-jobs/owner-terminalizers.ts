import {
  completedTrialPublication,
  loadTrialPublicationRows,
} from "@workers/shared/trial-publication";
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
import { releasedAssessmentFilter } from "~/lib/trial-candidate-assessment/persistence.server";
import type {
  LlmJobOwnerTerminalizer,
  LlmJobOwnerTerminalizerResult,
} from "./terminalizer";
import type { LlmJobWorker } from "./types";
import { safeParseObject } from "./utils";

type Database = DrizzleD1Database<typeof schema>;
type Job = Parameters<LlmJobOwnerTerminalizer["fail"]>[0];

export type AnalysisOwnerDefinition = {
  complete(db: Database, job: Job): Promise<LlmJobOwnerTerminalizerResult>;
  fail(
    db: Database,
    job: Job,
    code: string,
  ): Promise<LlmJobOwnerTerminalizerResult>;
};

function ownerId(job: Parameters<LlmJobOwnerTerminalizer["fail"]>[0]) {
  return job.legacyJobId ?? job.id;
}

function assertCompleted<T extends { status: string }>(
  owner: T | undefined,
  jobId: string,
): asserts owner is T {
  if (!owner) throw new Error(`llm_job_owner_not_found:${jobId}`);
  if (owner.status !== "completed") {
    throw new Error(`llm_job_owner_not_completed:${jobId}:${owner.status}`);
  }
}

function standardDefinition<T extends { status: string }>(input: {
  read(db: Database, id: string): Promise<T | undefined>;
  refundOnCompletion?(owner: T, job: Job): boolean;
  markFailed(db: Database, id: string, code: string): Promise<boolean>;
}): AnalysisOwnerDefinition {
  return {
    async complete(db, job) {
      const owner = await input.read(db, ownerId(job));
      assertCompleted(owner, job.id);
      return input.refundOnCompletion?.(owner, job)
        ? { refundOnCompletion: true }
        : { repaired: false };
    },
    async fail(db, job, code) {
      const id = ownerId(job);
      const repaired = await input.markFailed(db, id, code);
      const owner = await input.read(db, id);
      if (!owner) throw new Error(`llm_job_owner_not_found:${id}`);
      if (owner.status !== "failed") {
        throw new Error(`llm_job_owner_failure_conflict:${id}:${owner.status}`);
      }
      return { repaired };
    },
  };
}

const aiDefinition = standardDefinition({
  read: (db, id) =>
    db.query.aiTasks.findFirst({
      columns: { status: true },
      where: eq(aiTasks.id, id),
    }),
  async markFailed(db, id, code) {
    const now = new Date();
    return (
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
      ).length > 0
    );
  },
});

const guidelineDefinition = standardDefinition({
  read: (db, id) =>
    db.query.guidelineJobs.findFirst({
      columns: { status: true, type: true, result: true },
      where: eq(guidelineJobs.id, id),
    }),
  refundOnCompletion(owner, job) {
    if (job.jobType !== "recommendation" || owner.type !== "recommendation")
      return false;
    const result = safeParseObject(owner.result);
    return (
      Array.isArray(result?.recommendations) &&
      result.recommendations.length === 0
    );
  },
  async markFailed(db, id, code) {
    const now = new Date();
    return (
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
      ).length > 0
    );
  },
});

const secondOpinionDefinition = standardDefinition({
  read: (db, id) =>
    db.query.guidelineJobs.findFirst({
      columns: { status: true },
      where: and(
        eq(guidelineJobs.id, id),
        eq(guidelineJobs.type, "second-opinion"),
      ),
    }),
  async markFailed(db, id, code) {
    const now = new Date();
    return (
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
      ).length > 0
    );
  },
});

const deepSearchDefinition = standardDefinition({
  read: (db, id) =>
    db.query.deepSearchReports.findFirst({
      columns: { status: true },
      where: eq(deepSearchReports.id, id),
    }),
  async markFailed(db, id) {
    const now = new Date();
    return (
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
      ).length > 0
    );
  },
});

const trialDefinitionBase = standardDefinition({
  read: (db, id) =>
    db.query.trialMatchingJobs.findFirst({
      columns: { status: true },
      where: eq(trialMatchingJobs.id, id),
    }),
  async markFailed(db, id, code) {
    const now = new Date();
    return (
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
      ).length > 0
    );
  },
});

const trialDefinition: AnalysisOwnerDefinition = {
  async complete(db, job) {
    if (job.jobType === "single-trial-assessment") {
      const nctId = safeParseObject(job.payload)?.nctId;
      const publication = job.patientId
        ? await completedTrialPublication(db, job.patientId, ownerId(job))
        : undefined;
      const rows = publication
        ? await loadTrialPublicationRows(db, publication)
        : [];
      if (
        !publication ||
        rows.length !== publication.matchCount ||
        typeof nctId !== "string" ||
        !rows.some((row) => row.nctId === nctId)
      )
        throw new Error(`llm_job_owner_not_completed:${job.id}`);
      return { repaired: false };
    }
    if (job.jobType !== "trial-candidate-assessment") {
      return trialDefinitionBase.complete(db, job);
    }
    const assessment = await db.query.trialCandidateAssessments.findFirst({
      columns: { id: true },
      where: and(
        releasedAssessmentFilter(),
        eq(trialCandidateAssessments.id, job.id),
        eq(trialCandidateAssessments.patientId, job.patientId),
      ),
    });
    if (!assessment) throw new Error(`llm_job_owner_not_completed:${job.id}`);
    return { repaired: false };
  },
  fail(db, job, code) {
    return ["trial-candidate-assessment", "single-trial-assessment"].includes(
      job.jobType,
    )
      ? Promise.resolve({ repaired: false })
      : trialDefinitionBase.fail(db, job, code);
  },
};

const mtbDefinitionBase = standardDefinition({
  read: (db, id) =>
    db.query.molecularTumorBoardReports.findFirst({
      columns: { status: true },
      where: eq(molecularTumorBoardReports.id, id),
    }),
  async markFailed(db, id, code) {
    const now = new Date();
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
          inArray(molecularTumorBoardReports.status, ["queued", "processing"]),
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
    return reports.length > 0 || tasks.length > 0;
  },
});

const noOwnerDefinition: AnalysisOwnerDefinition = {
  complete: () => Promise.resolve({ repaired: false }),
  fail: () => Promise.resolve({ repaired: false }),
};

export const ANALYSIS_OWNER_DEFINITIONS = {
  ai: aiDefinition,
  document: noOwnerDefinition,
  "deep-search": deepSearchDefinition,
  "molecular-tumor-board": mtbDefinitionBase,
  guideline: guidelineDefinition,
  "second-opinion": secondOpinionDefinition,
  "trial-matcher": trialDefinition,
  "pro-reports": noOwnerDefinition,
} as const satisfies Record<LlmJobWorker, AnalysisOwnerDefinition>;

export function createAnalysisOwnerTerminalizer(
  db: Database,
  definition: AnalysisOwnerDefinition,
): LlmJobOwnerTerminalizer {
  return {
    complete: (job) => definition.complete(db, job),
    fail: (job, code) => definition.fail(db, job, code),
  };
}

function bindOwnerDefinition(definition: AnalysisOwnerDefinition) {
  return (db: Database) => createAnalysisOwnerTerminalizer(db, definition);
}

export const createAiOwnerTerminalizer = bindOwnerDefinition(aiDefinition);
export const createDeepSearchOwnerTerminalizer =
  bindOwnerDefinition(deepSearchDefinition);
export const createGuidelineOwnerTerminalizer =
  bindOwnerDefinition(guidelineDefinition);
export const createMtbOwnerTerminalizer =
  bindOwnerDefinition(mtbDefinitionBase);
export const createSecondOpinionOwnerTerminalizer = bindOwnerDefinition(
  secondOpinionDefinition,
);
export const createTrialMatcherOwnerTerminalizer =
  bindOwnerDefinition(trialDefinition);

export function createDurableArtifactOwnerTerminalizer(
  bucket: R2Bucket,
): LlmJobOwnerTerminalizer {
  return {
    async complete(job, result) {
      // Canonical deliveries persist resultRef in their winning terminal intent
      // before projecting it onto the completed job, including on crash recovery.
      const reservedRef = safeParseObject(job.terminalOutcome)?.resultRef;
      const resultRef =
        typeof reservedRef === "string"
          ? reservedRef
          : typeof result === "string"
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
