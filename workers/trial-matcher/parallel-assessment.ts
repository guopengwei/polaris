import { z } from "zod";
import { providerDiagnostics } from "~/lib/gemini/provider-diagnostics";
import {
  assessmentRequestSchema,
  checkpointSchema,
  D1R2TrialMatchCheckpointStore,
  trialAssessmentSchema,
} from "./checkpoint";
import { SEARCH_MODEL } from "./constants";
import type { TrialAssessment, TrialAssessmentRequest } from "./types";

export type AssessmentOwner = { attempt: number; traceId: string };
type BatchClaim = {
  jobId: string;
  batchIndex: number;
  leaseToken: string;
  leaseExpiresAt: number;
  attempts: number;
  inputArtifactKey: string;
  inputSha256: string;
  inputSizeBytes: number;
};
export type AssessmentProgress = {
  total: number;
  completed: number;
  assessed: number;
  failed: number;
  retrying: number;
};
const LEASE_MS = 12 * 60_000;
const MAX_ATTEMPTS = 3;
// A continuation can run immediately only if a batch can pass the same atomic admission checks as a claim.
const readyBatchSql = `SELECT id FROM trial_match_assessment_batches WHERE job_id = ?
        AND attempts < ? AND next_retry_at <= ?
        AND (status = 'pending' OR (status = 'processing' AND lease_expires_at <= ?))

      AND (SELECT COUNT(*) FROM trial_match_assessment_batches
        WHERE status = 'processing' AND lease_expires_at > ?) < ?
      AND NOT EXISTS (SELECT 1 FROM external_api_rate_limits WHERE name = 'trial-assessment:provider-backoff' AND next_available_at > ?)
      ORDER BY batch_index LIMIT 1`;
function readyBatchBindings(
  jobId: string,
  globalConcurrency: number,
  now: number,
) {
  return [jobId, MAX_ATTEMPTS, now, now, now, globalConcurrency, now];
}
const searchSchema = checkpointSchema.omit({
  assessmentBatches: true,
  assessedResults: true,
  currentBatchIndex: true,
});
const resultsSchema = z.record(z.string(), trialAssessmentSchema);

// Batches have independent durable leases; the existing canonical parent retains
// cancellation, scheduling and billing ownership. No child creates a payment.
export class ParallelTrialAssessmentStore extends D1R2TrialMatchCheckpointStore {
  async enable(jobId: string): Promise<void> {
    await this.options.db
      .prepare(`UPDATE trial_match_manifests SET schema_version = 2
      WHERE job_id = ? AND current_batch_index = 0 AND schema_version = 1`)
      .bind(jobId)
      .run();
  }

  async isParallel(jobId: string): Promise<boolean> {
    return (await this.readManifest(jobId))?.schemaVersion === 2;
  }

  async search(jobId: string) {
    const m = await this.readManifest(jobId);
    if (m?.status !== "ready" || m.schemaVersion !== 2)
      throw new Error("trial-parallel-manifest-unavailable");
    return searchSchema.parse(
      await this.readArtifact(jobId, {
        key: m.searchArtifactKey,
        sha256: m.searchSha256,
        sizeBytes: m.searchSizeBytes,
      }),
    );
  }

  async preview(jobId: string) {
    const rows = (await this.readBatchRows(jobId))
      .filter((row) => row.status === "completed")
      .slice(0, 3);
    const candidates = await Promise.all(
      rows.map(async (row) => {
        if (
          !row.resultArtifactKey ||
          !row.resultSha256 ||
          row.resultSizeBytes === null
        )
          throw new Error("trial-preview-missing-result");
        const [batch, results] = await Promise.all([
          this.readArtifact(jobId, {
            key: row.inputArtifactKey,
            sha256: row.inputSha256,
            sizeBytes: row.inputSizeBytes,
          }),
          this.readArtifact(jobId, {
            key: row.resultArtifactKey,
            sha256: row.resultSha256,
            sizeBytes: row.resultSizeBytes,
          }),
        ]);
        const parsed = resultsSchema.parse(results);
        return z
          .array(assessmentRequestSchema)
          .parse(batch)
          .map((trial) => {
            const finding = parsed[trial.trialKey];
            if (!finding) throw new Error("trial-preview-incomplete-result");
            return {
              nctId: trial.nctId,
              title: trial.trialTitle,
              rationale: finding.rationale,
              missingInformation: finding.missing_information,
            };
          });
      }),
    );
    return candidates.flat();
  }

  private ownerPredicate(owner?: AssessmentOwner): {
    sql: string;
    args: (string | number)[];
  } {
    return owner
      ? {
          sql: `AND EXISTS (SELECT 1 FROM llm_jobs j WHERE j.id = trial_match_assessment_batches.job_id
      AND j.status = 'processing' AND j.attempt = ? AND j.trace_id = ? AND j.lease_expires_at > ?)`,
          args: [owner.attempt, owner.traceId, Math.floor(Date.now() / 1000)],
        }
      : { sql: "", args: [] };
  }

  async hasReadyBatch(
    jobId: string,
    globalConcurrency: number,
  ): Promise<boolean> {
    const id = await this.options.db
      .prepare(readyBatchSql)
      .bind(...readyBatchBindings(jobId, globalConcurrency, Date.now()))
      .first<string>("id");
    return id !== null;
  }

  async claim(
    jobId: string,
    globalConcurrency: number,
    owner?: AssessmentOwner,
  ): Promise<BatchClaim | null> {
    const now = Date.now();
    const guard = this.ownerPredicate(owner);
    const token = crypto.randomUUID();
    // Atomic capacity check and claim. Expired claims can be recovered by a new
    // parent attempt, while stale owners cannot commit their late responses.
    return this.options.db
      .prepare(`UPDATE trial_match_assessment_batches
      SET status = 'processing', attempts = attempts + 1, lease_token = ?, lease_expires_at = ?, updated_at = ?
      WHERE id = (${readyBatchSql})
      ${guard.sql}
      RETURNING job_id AS jobId, batch_index AS batchIndex, lease_token AS leaseToken, lease_expires_at AS leaseExpiresAt, attempts,
        input_artifact_key AS inputArtifactKey, input_sha256 AS inputSha256, input_size_bytes AS inputSizeBytes`)
      .bind(
        token,
        now + LEASE_MS,
        now,
        ...readyBatchBindings(jobId, globalConcurrency, now),
        ...guard.args,
      )
      .first<BatchClaim>();
  }

  async input(claim: BatchClaim): Promise<TrialAssessmentRequest[]> {
    return z.array(assessmentRequestSchema).parse(
      await this.readArtifact(claim.jobId, {
        key: claim.inputArtifactKey,
        sha256: claim.inputSha256,
        sizeBytes: claim.inputSizeBytes,
      }),
    );
  }

  async complete(
    claim: BatchClaim,
    results: Record<string, TrialAssessment>,
    owner?: AssessmentOwner,
    durationMs = 0,
  ): Promise<boolean> {
    const parsed = resultsSchema.parse(results);
    const artifact = await this.writeArtifact(
      `trial-match-checkpoints/${claim.jobId}/v2/result-${claim.batchIndex}`,
      parsed,
    );
    const guard = this.ownerPredicate(owner);
    const write = await this.options.db
      .prepare(`UPDATE trial_match_assessment_batches
      SET result_artifact_key = ?, result_sha256 = ?, result_size_bytes = ?, result_count = ?,
        status = 'completed', failure_code = NULL, duration_ms = ?, updated_at = ?
      WHERE job_id = ? AND batch_index = ? AND status = 'processing' AND lease_token = ? AND lease_expires_at > ? ${guard.sql}`)
      .bind(
        artifact.key,
        artifact.sha256,
        artifact.sizeBytes,
        Object.keys(parsed).length,
        durationMs,
        Date.now(),
        claim.jobId,
        claim.batchIndex,
        claim.leaseToken,
        Date.now(),
        ...guard.args,
      )
      .run();
    // Never delete on ambiguous publication: a committed pointer may already
    // reference the content-addressed object. Orphan cleanup handles unreferenced writes.
    return Number(write.meta.changes) === 1;
  }

  async fail(
    claim: BatchClaim,
    error: unknown,
    owner?: AssessmentOwner,
  ): Promise<void> {
    const diagnostic = providerDiagnostics(error, SEARCH_MODEL, "assess");
    const retryAt =
      Date.now() +
      Math.max(30_000 * claim.attempts, diagnostic.retryAfterMs ?? 0);
    if (diagnostic.httpStatus === 429) {
      await this.options.db
        .prepare(`INSERT INTO external_api_rate_limits(name, next_available_at, created_at, updated_at)
        VALUES ('trial-assessment:provider-backoff', ?, ?, ?) ON CONFLICT(name) DO UPDATE SET
        next_available_at = MAX(next_available_at, excluded.next_available_at), updated_at = excluded.updated_at`)
        .bind(retryAt, Date.now(), Date.now())
        .run();
    }
    const permanent =
      diagnostic.httpStatus !== null &&
      [400, 401, 403, 404].includes(diagnostic.httpStatus);
    const guard = this.ownerPredicate(owner);
    await this.options.db
      .prepare(`UPDATE trial_match_assessment_batches SET status = ?,
      next_retry_at = ?, failure_code = ?, lease_expires_at = 0, updated_at = ?
      WHERE job_id = ? AND batch_index = ? AND status = 'processing' AND lease_token = ? ${guard.sql}`)
      .bind(
        permanent || claim.attempts >= MAX_ATTEMPTS ? "failed" : "pending",
        retryAt,
        diagnostic.httpStatus
          ? `provider_${diagnostic.httpStatus}`
          : "assessment_failed",
        Date.now(),
        claim.jobId,
        claim.batchIndex,
        claim.leaseToken,
        ...guard.args,
      )
      .run();
  }

  async progress(jobId: string): Promise<AssessmentProgress> {
    // Recover abandoned final attempts into explicit failure rather than spin.
    await this.options.db
      .prepare(`UPDATE trial_match_assessment_batches SET status = 'failed', failure_code = 'lease_exhausted'
      WHERE job_id = ? AND status = 'processing' AND attempts >= ? AND lease_expires_at <= ?`)
      .bind(jobId, MAX_ATTEMPTS, Date.now())
      .run();
    const result = await this.options.db
      .prepare(`SELECT COUNT(*) AS total,
      COALESCE(SUM(status = 'completed'), 0) AS completed,
      COALESCE(SUM(CASE WHEN status = 'completed' THEN result_count ELSE 0 END), 0) AS assessed,
      COALESCE(SUM(status = 'failed'), 0) AS failed,
      COALESCE(SUM(status = 'pending' AND attempts > 0), 0) AS retrying
      FROM trial_match_assessment_batches WHERE job_id = ?`)
      .bind(jobId)
      .first<AssessmentProgress>();
    if (!result) throw new Error("trial-parallel-progress-unavailable");
    return result;
  }
}

export async function runParallelAssessments(input: {
  store: ParallelTrialAssessmentStore;
  jobId: string;
  concurrency: number;
  globalConcurrency: number;
  budgetMs: number;
  owner?: AssessmentOwner;
  assess: (
    batch: TrialAssessmentRequest[],
    search: Awaited<ReturnType<ParallelTrialAssessmentStore["search"]>>,
    deadlineAt: number,
  ) => Promise<Record<string, TrialAssessment>>;
  beforePersist?: () => Promise<void>;
  onProgress?: (progress: AssessmentProgress) => Promise<void>;
}): Promise<AssessmentProgress> {
  const started = Date.now();
  const publicationReserveMs = Math.min(5_000, Math.floor(input.budgetMs / 10));
  const deadlineAt = started + input.budgetMs - publicationReserveMs;
  const search = await input.store.search(input.jobId);
  const worker = async () => {
    while (Date.now() < deadlineAt) {
      const claim = await input.store.claim(
        input.jobId,
        input.globalConcurrency,
        input.owner,
      );
      if (!claim) return;
      const batchStarted = Date.now();
      try {
        const batch = await input.store.input(claim);
        const batchDeadlineAt = Math.min(
          deadlineAt,
          claim.leaseExpiresAt - publicationReserveMs,
        );
        if (Date.now() >= batchDeadlineAt) {
          throw new DOMException("Assessment window expired", "TimeoutError");
        }
        const results = await input.assess(batch, search, batchDeadlineAt);
        const expected = new Set(batch.map((item) => item.trialKey));
        if (
          Object.keys(results).length !== expected.size ||
          Object.keys(results).some((key) => !expected.has(key))
        ) {
          throw new Error("trial-assessment-incomplete");
        }
        await input.beforePersist?.();
        if (
          await input.store.complete(
            claim,
            results,
            input.owner,
            Date.now() - batchStarted,
          )
        ) {
          await input.onProgress?.(await input.store.progress(input.jobId));
        }
      } catch (error) {
        await input.store.fail(claim, error, input.owner);
      }
    }
  };
  const outcomes = await Promise.allSettled(
    Array.from({ length: Math.max(1, Math.min(5, input.concurrency)) }, worker),
  );
  const failed = outcomes.find((outcome) => outcome.status === "rejected");
  if (failed?.status === "rejected") throw failed.reason;
  return input.store.progress(input.jobId);
}
