import type { LineagePin } from "@workers/shared/analysis-lineage";
import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import { createNewLlmJob } from "@workers/shared/llm-jobs/runtime";
import { and, eq, sql } from "drizzle-orm";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import { llmJobs, trialMatchingJobs } from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";

const logger = createLogger("trial-matching-admission");
type CanonicalTrialMatchingOwner = Pick<
  typeof trialMatchingJobs.$inferSelect,
  | "id"
  | "patientId"
  | "requestedBy"
  | "snapshotId"
  | "contextHash"
  | "promptVersion"
  | "schemaVersion"
  | "generationKey"
>;

/** The versioned D1 trigger writes the owner and canonical runnable receipt in
 * the same statement. A trigger failure leaves neither row. */
export function admitCanonicalTrialMatchingJob(input: {
  owner: CanonicalTrialMatchingOwner & {
    traceId: string;
    language: string;
    assessmentLimit: number;
  };
  analysisLineage?: LineagePin;
  snapshotGeneratedAt: Date;
  searchOverrides?: unknown;
  strictLocation?: boolean;
  paymentMode: "charge" | "reserved";
  now: Date;
}) {
  const { owner } = input;
  return createNewLlmJob(db, {
    id: owner.id,
    worker: "trial-matcher",
    jobType: "trial-matching",
    patientId: owner.patientId,
    requestedBy: owner.requestedBy,
    priority: "interactive",
    promptVersion: owner.promptVersion,
    schemaVersion: owner.schemaVersion,
    payload: {
      trialMatchingAdmission: {
        contract: "trial-matching-owner/1",
        generationKey: owner.generationKey,
        traceId: owner.traceId,
        paymentMode: input.paymentMode,
      },
      analysisLineage: input.analysisLineage,
      patientId: owner.patientId,
      requestedBy: owner.requestedBy,
      snapshotId: owner.snapshotId,
      contextHash: owner.contextHash,
      assessmentLimit: owner.assessmentLimit,
      language: owner.language,
      metadata: {
        phase: "search",
        assessmentLimit: owner.assessmentLimit,
        snapshotGeneratedAt: input.snapshotGeneratedAt,
        searchOverrides: input.searchOverrides,
        strictLocation: input.strictLocation,
      },
    },
    availableAt: input.now,
    queuedAt: input.now,
    legacyTable: "trial_matching_jobs",
    legacyJobId: owner.id,
  });
}

export async function hasCanonicalTrialMatchingReceipt(
  owner: CanonicalTrialMatchingOwner,
): Promise<boolean> {
  const [receipt] = await db
    .select({ id: llmJobs.id })
    .from(llmJobs)
    .innerJoin(trialMatchingJobs, eq(trialMatchingJobs.id, llmJobs.id))
    .where(
      and(
        eq(llmJobs.id, owner.id),
        eq(llmJobs.worker, "trial-matcher"),
        eq(llmJobs.jobType, "trial-matching"),
        eq(llmJobs.legacyTable, "trial_matching_jobs"),
        eq(llmJobs.legacyJobId, owner.id),
        eq(llmJobs.patientId, owner.patientId),
        eq(llmJobs.requestedBy, owner.requestedBy),
        eq(trialMatchingJobs.patientId, owner.patientId),
        eq(trialMatchingJobs.requestedBy, owner.requestedBy),
        sql`${trialMatchingJobs.snapshotId} IS ${owner.snapshotId}`,
        eq(trialMatchingJobs.contextHash, owner.contextHash),
        sql`${trialMatchingJobs.generationKey} IS ${owner.generationKey}`,
        eq(llmJobs.promptVersion, owner.promptVersion),
        eq(llmJobs.schemaVersion, owner.schemaVersion),
        eq(trialMatchingJobs.promptVersion, owner.promptVersion),
        eq(trialMatchingJobs.schemaVersion, owner.schemaVersion),
      ),
    )
    .limit(1);
  return Boolean(receipt);
}

export async function dispatchAcceptedTrialMatchingJob(
  queue: Queue,
  jobId: string,
) {
  try {
    await dispatchLlmJob(db, queue, { jobId, worker: "trial-matcher" });
  } catch {
    // The accepted receipt was created with a dispatch-pending timestamp.
    // The scheduled dispatcher can pick it up even if this read/write failed.
    logger.warn("Trial search dispatch pending recovery");
  }
}
export function digestTrialMatchingRequestDependencies(
  value: Record<string, unknown>,
) {
  return sha256Hex(stableJsonStringify(value));
}

function stableJsonStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableJsonStringify(item)).join(",")}]`;
  }
  if (value && typeof value === "object") {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(
        ([key, item]) => `${JSON.stringify(key)}:${stableJsonStringify(item)}`,
      )
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}
