import { createAlertDispatcher } from "@workers/shared/alerts";
import type { Env } from "@workers/shared/bindings";
import type { WorkerLogger } from "@workers/shared/logger";
import { z } from "zod";
import type {
  ClinicalTrial,
  TrialAssessment,
  TrialAssessmentRequest,
  TrialSearchTerms,
} from "./engine";

const KV_PREFIX = "trial-checkpoint:";
const KV_TTL_SECONDS = 3600;
const CHECKPOINT_SCHEMA_VERSION = 1;
const MANIFEST_SCHEMA_VERSION = 1;
const CHECKPOINT_PREFIX = "trial-match-checkpoints/";
const ORPHAN_GRACE_MS = 60 * 60 * 1000;

const trialSearchTermsSchema = z.object({
  condition: z.string(),
  biomarkers: z.array(z.string()),
  location: z.string(),
  conditionKeywords: z.array(z.string()),
  keywords: z.array(z.string()),
  mutationKeywords: z.array(z.string()),
  cancerSubtype: z.string().optional(),
  negativeKeywords: z.array(z.string()),
  staging: z.string().optional(),
  treatmentStatus: z.string().optional(),
  demographics: z.object({
    sex: z.enum(["male", "female", "other"]).optional(),
    minAge: z.number().finite().optional(),
    maxAge: z.number().finite().optional(),
  }),
});

const clinicalTrialSchema = z.object({
  nct_id: z.string(),
  title: z.string(),
  status: z.string(),
  statusKey: z.string(),
  phase: z.string().optional(),
  sponsor: z.string().optional(),
  location: z.string(),
  eligibility_criteria: z.string(),
  conditions: z.array(z.string()).optional(),
  studyType: z.string().optional(),
  primaryPurpose: z.string().optional(),
  interventionTypes: z.array(z.string()).optional(),
  sex: z.enum(["male", "female", "all", "unknown"]).optional(),
  minAge: z.number().finite().nullable().optional(),
  maxAge: z.number().finite().nullable().optional(),
  fitScore: z.number().finite().optional(),
  matchSignals: z.array(z.string()).optional(),
  warningSignals: z.array(z.string()).optional(),
  diseaseMatchFactor: z.number().finite().optional(),
  originTag: z.string().optional(),
  registryUpdatedAt: z.string().optional(),
});

export const trialAssessmentSchema = z.object({
  decision: z.enum([
    "Likely Eligible",
    "Potential Fit",
    "More Information Needed",
    "Likely Ineligible",
    "Not Assessed",
    "Unknown",
    "Error",
  ]),
  rationale: z.string(),
  matched_criteria: z.array(z.string()),
  missing_information: z.array(z.string()),
  relevanceScore: z.number().finite().optional(),
  criteria_assessments: z
    .array(
      z.object({
        criterion: z.string(),
        criterion_kind: z.enum(["inclusion", "exclusion"]).optional(),
        result: z.enum(["met", "not_met", "unclear"]),
        patient_evidence_refs: z.array(z.string()),
        missing_information: z.array(z.string()),
      }),
    )
    .optional(),
  score_breakdown: z
    .array(
      z.object({
        factor: z.string(),
        score: z.number().finite(),
        evidence_refs: z.array(z.string()),
      }),
    )
    .optional(),
});

export const assessmentRequestSchema = z.object({
  trialKey: z.string(),
  trialTitle: z.string(),
  nctId: z.string(),
  eligibilityCriteria: z.string(),
  registryVersion: z.string().optional(),
});

export const checkpointSchema = z.object({
  searchTerms: trialSearchTermsSchema,
  trials: z.array(clinicalTrialSchema),
  pendingAssessments: z.array(
    z.object({
      index: z.number().int().nonnegative(),
      trialKey: z.string(),
    }),
  ),
  assessmentBatches: z.array(z.array(assessmentRequestSchema)),
  assessedResults: z.record(z.string(), trialAssessmentSchema),
  currentBatchIndex: z.number().int().nonnegative(),
  contextSummary: z.string(),
  contextHash: z.string(),
  language: z.string(),
  guidelineSeed: z.string().nullable().optional(),
  patientId: z.string(),
  searchOverrides: z.record(z.string(), z.unknown()).optional(),
  strictLocation: z.boolean().optional(),
  assessmentLimit: z.number().int().positive().optional(),
  preAssessmentReasons: z.record(z.string(), z.array(z.string())),
});

export type TrialMatchCheckpoint = {
  searchTerms: TrialSearchTerms;
  trials: ClinicalTrial[];
  pendingAssessments: { index: number; trialKey: string }[];
  assessmentBatches: TrialAssessmentRequest[][];
  assessedResults: Record<string, TrialAssessment>;
  currentBatchIndex: number;
  contextSummary: string;
  contextHash: string;
  language: string;
  guidelineSeed?: string | null;
  patientId: string;
  searchOverrides?: Record<string, unknown>;
  strictLocation?: boolean;
  assessmentLimit?: number;
  preAssessmentReasons: Record<number, string[]>;
};

export type TrialMatchCheckpointPosition = {
  phase: "search" | "assess" | "finalize";
  cursor: number;
};

export interface TrialMatchCheckpointStore {
  load(jobId: string): Promise<TrialMatchCheckpoint | null>;
  save(
    jobId: string,
    checkpoint: TrialMatchCheckpoint,
    position: TrialMatchCheckpointPosition,
  ): Promise<void>;
  delete(jobId: string): Promise<void>;
}

export class TrialMatchCheckpointArtifactError extends Error {
  constructor(
    readonly kind: "missing" | "corrupt",
    readonly jobId: string,
  ) {
    super(`trial-match-checkpoint-${kind}:${jobId}`);
    this.name = "TrialMatchCheckpointArtifactError";
  }
}

type CheckpointRow = {
  jobId: string;
  phase: TrialMatchCheckpointPosition["phase"];
  cursor: number;
  schemaVersion: number;
  artifactKey: string;
  sha256: string;
  sizeBytes: number;
  status: string;
};

type ManifestRow = {
  jobId: string;
  schemaVersion: number;
  searchArtifactKey: string;
  searchSha256: string;
  searchSizeBytes: number;
  currentBatchIndex: number;
  totalBatches: number;
  status: string;
};

type AssessmentBatchRow = {
  id: string;
  jobId: string;
  batchIndex: number;
  inputArtifactKey: string;
  inputSha256: string;
  inputSizeBytes: number;
  resultArtifactKey: string | null;
  resultSha256: string | null;
  resultSizeBytes: number | null;
  status: string;
};

type SearchArtifact = Omit<
  TrialMatchCheckpoint,
  "assessmentBatches" | "assessedResults" | "currentBatchIndex"
>;

export type DurableStoreOptions = {
  db: D1Database;
  r2: Pick<R2Bucket, "delete" | "get" | "put">;
  legacyKv?: KVNamespace;
  notify?: (input: {
    kind: "missing" | "corrupt";
    jobId: string;
    artifactKey: string;
  }) => Promise<void> | void;
};

export class D1R2TrialMatchCheckpointStore
  implements TrialMatchCheckpointStore
{
  constructor(protected readonly options: DurableStoreOptions) {}

  async save(
    jobId: string,
    checkpoint: TrialMatchCheckpoint,
    position: TrialMatchCheckpointPosition,
  ): Promise<void> {
    const manifest = await this.readManifest(jobId);
    if (!manifest) {
      await this.publishInitialManifest(jobId, checkpoint, position);
      return;
    }
    if (position.cursor <= manifest.currentBatchIndex) return;
    await this.publishAssessmentResults(jobId, checkpoint, position, manifest);
  }

  async load(jobId: string): Promise<TrialMatchCheckpoint | null> {
    const manifest = await this.readManifest(jobId);
    if (manifest) return this.loadManifestCheckpoint(manifest);
    return this.loadLegacyMonolith(jobId);
  }

  private async loadLegacyMonolith(
    jobId: string,
  ): Promise<TrialMatchCheckpoint | null> {
    const row = await this.options.db
      .prepare(
        `SELECT job_id AS jobId, phase, cursor,
                schema_version AS schemaVersion, artifact_key AS artifactKey,
                sha256, size_bytes AS sizeBytes, status
         FROM trial_match_checkpoints WHERE job_id = ?`,
      )
      .bind(jobId)
      .first<CheckpointRow>();
    if (!row) return this.promoteLegacyCheckpoint(jobId);
    if (
      row.status !== "ready" ||
      row.schemaVersion !== CHECKPOINT_SCHEMA_VERSION ||
      !row.artifactKey.startsWith(`trial-match-checkpoints/${jobId}/v1/`)
    ) {
      return this.failRead("corrupt", row);
    }

    const object = await this.options.r2.get(row.artifactKey);
    if (!object) return this.failRead("missing", row);
    const bytes = new Uint8Array(await object.arrayBuffer());
    if (
      bytes.byteLength !== row.sizeBytes ||
      (await sha256(bytes)) !== row.sha256
    ) {
      return this.failRead("corrupt", row);
    }
    try {
      return decodeCheckpointEnvelope(
        JSON.parse(new TextDecoder().decode(bytes)) as unknown,
      );
    } catch {
      return this.failRead("corrupt", row);
    }
  }

  async delete(jobId: string): Promise<void> {
    const manifest = await this.readManifest(jobId);
    if (manifest) {
      const batches = await this.readBatchRows(jobId);
      await this.options.r2.delete(manifest.searchArtifactKey);
      for (const batch of batches) {
        await this.options.r2.delete(batch.inputArtifactKey);
        if (batch.resultArtifactKey) {
          await this.options.r2.delete(batch.resultArtifactKey);
        }
      }
      await this.options.db
        .prepare("DELETE FROM trial_match_manifests WHERE job_id = ?")
        .bind(jobId)
        .run();
    }
    const row = await this.options.db
      .prepare(
        "SELECT artifact_key AS artifactKey FROM trial_match_checkpoints WHERE job_id = ?",
      )
      .bind(jobId)
      .first<{ artifactKey: string }>();
    if (row) await this.options.r2.delete(row.artifactKey);
    await this.options.db
      .prepare("DELETE FROM trial_match_checkpoints WHERE job_id = ?")
      .bind(jobId)
      .run();
    await this.options.legacyKv?.delete(kvKey(jobId));
  }

  protected async readManifest(jobId: string): Promise<ManifestRow | null> {
    return this.options.db
      .prepare(
        `SELECT job_id AS jobId, schema_version AS schemaVersion,
                search_artifact_key AS searchArtifactKey,
                search_sha256 AS searchSha256,
                search_size_bytes AS searchSizeBytes,
                current_batch_index AS currentBatchIndex,
                total_batches AS totalBatches, status
         FROM trial_match_manifests WHERE job_id = ?`,
      )
      .bind(jobId)
      .first<ManifestRow>();
  }

  protected async readBatchRows(jobId: string): Promise<AssessmentBatchRow[]> {
    const result = await this.options.db
      .prepare(
        `SELECT id, job_id AS jobId, batch_index AS batchIndex,
                input_artifact_key AS inputArtifactKey,
                input_sha256 AS inputSha256,
                input_size_bytes AS inputSizeBytes,
                result_artifact_key AS resultArtifactKey,
                result_sha256 AS resultSha256,
                result_size_bytes AS resultSizeBytes, status
         FROM trial_match_assessment_batches
         WHERE job_id = ? ORDER BY batch_index`,
      )
      .bind(jobId)
      .all<AssessmentBatchRow>();
    return result.results;
  }

  protected async writeArtifact(
    key: string,
    value: unknown,
  ): Promise<{ key: string; sha256: string; sizeBytes: number }> {
    const bytes = new TextEncoder().encode(
      JSON.stringify({ schemaVersion: MANIFEST_SCHEMA_VERSION, value }),
    );
    const digest = await sha256(bytes);
    const artifactKey = `${key}-${digest}.json`;
    await this.options.r2.put(artifactKey, bytes, {
      httpMetadata: { contentType: "application/json" },
      customMetadata: {
        sha256: digest,
        schemaVersion: String(MANIFEST_SCHEMA_VERSION),
      },
    });
    return { key: artifactKey, sha256: digest, sizeBytes: bytes.byteLength };
  }

  protected async readArtifact(
    jobId: string,
    metadata: { key: string; sha256: string; sizeBytes: number },
  ): Promise<unknown> {
    const object = await this.options.r2.get(metadata.key);
    if (!object) {
      return this.failManifestRead("missing", jobId, metadata.key);
    }
    const bytes = new Uint8Array(await object.arrayBuffer());
    if (
      bytes.byteLength !== metadata.sizeBytes ||
      (await sha256(bytes)) !== metadata.sha256
    ) {
      await this.failManifestRead("corrupt", jobId, metadata.key);
    }
    try {
      const envelope = JSON.parse(new TextDecoder().decode(bytes)) as unknown;
      if (
        !isRecord(envelope) ||
        envelope.schemaVersion !== MANIFEST_SCHEMA_VERSION ||
        !("value" in envelope)
      ) {
        return this.failManifestRead("corrupt", jobId, metadata.key);
      }
      return envelope.value;
    } catch {
      await this.failManifestRead("corrupt", jobId, metadata.key);
    }
  }

  private async publishInitialManifest(
    jobId: string,
    checkpoint: TrialMatchCheckpoint,
    position: TrialMatchCheckpointPosition,
  ): Promise<void> {
    const {
      assessmentBatches,
      assessedResults,
      currentBatchIndex: _currentBatchIndex,
      ...search
    } = checkpoint;
    const written: string[] = [];
    try {
      const searchArtifact = await this.writeArtifact(
        `${CHECKPOINT_PREFIX}${jobId}/v2/search`,
        search satisfies SearchArtifact,
      );
      written.push(searchArtifact.key);
      const batchArtifacts = [];
      for (let index = 0; index < assessmentBatches.length; index += 1) {
        const batch = assessmentBatches[index] ?? [];
        const inputArtifact = await this.writeArtifact(
          `${CHECKPOINT_PREFIX}${jobId}/v2/input-${index}`,
          batch,
        );
        written.push(inputArtifact.key);
        const resultValues = Object.fromEntries(
          batch
            .map(
              ({ trialKey }) => [trialKey, assessedResults[trialKey]] as const,
            )
            .filter((entry): entry is [string, TrialAssessment] =>
              Boolean(entry[1]),
            ),
        );
        const resultArtifact =
          index < position.cursor
            ? await this.writeArtifact(
                `${CHECKPOINT_PREFIX}${jobId}/v2/result-${index}`,
                resultValues,
              )
            : null;
        if (resultArtifact) written.push(resultArtifact.key);
        batchArtifacts.push({ inputArtifact, resultArtifact, index });
      }
      const now = Date.now();
      await this.options.db
        .prepare(
          `INSERT INTO trial_match_manifests
           (job_id, schema_version, search_artifact_key, search_sha256,
            search_size_bytes, current_batch_index, total_batches, status,
            created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'ready', ?, ?)
           ON CONFLICT(job_id) DO NOTHING`,
        )
        .bind(
          jobId,
          MANIFEST_SCHEMA_VERSION,
          searchArtifact.key,
          searchArtifact.sha256,
          searchArtifact.sizeBytes,
          position.cursor,
          assessmentBatches.length,
          now,
          now,
        )
        .run();
      for (const batch of batchArtifacts) {
        await this.options.db
          .prepare(
            `INSERT INTO trial_match_assessment_batches
             (id, job_id, batch_index, input_artifact_key, input_sha256,
              input_size_bytes, result_artifact_key, result_sha256,
              result_size_bytes, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(job_id, batch_index) DO NOTHING`,
          )
          .bind(
            crypto.randomUUID(),
            jobId,
            batch.index,
            batch.inputArtifact.key,
            batch.inputArtifact.sha256,
            batch.inputArtifact.sizeBytes,
            batch.resultArtifact?.key ?? null,
            batch.resultArtifact?.sha256 ?? null,
            batch.resultArtifact?.sizeBytes ?? null,
            batch.resultArtifact ? "completed" : "pending",
            now,
            now,
          )
          .run();
      }
    } catch (error) {
      const manifest = await this.readManifest(jobId);
      if (!manifest) {
        for (const key of written) await this.options.r2.delete(key);
      }
      throw error;
    }
  }

  private async publishAssessmentResults(
    jobId: string,
    checkpoint: TrialMatchCheckpoint,
    position: TrialMatchCheckpointPosition,
    manifest: ManifestRow,
  ): Promise<void> {
    const batchIndex = position.cursor - 1;
    const batch = checkpoint.assessmentBatches[batchIndex] ?? [];
    const resultValues = Object.fromEntries(
      batch
        .map(
          ({ trialKey }) =>
            [trialKey, checkpoint.assessedResults[trialKey]] as const,
        )
        .filter((entry): entry is [string, TrialAssessment] =>
          Boolean(entry[1]),
        ),
    );
    const resultArtifact = await this.writeArtifact(
      `${CHECKPOINT_PREFIX}${jobId}/v2/result-${batchIndex}`,
      resultValues,
    );
    try {
      await this.options.db
        .prepare(
          `UPDATE trial_match_assessment_batches
           SET result_artifact_key = ?, result_sha256 = ?,
               result_size_bytes = ?, status = 'completed', updated_at = ?
           WHERE job_id = ? AND batch_index = ? AND status = 'pending'`,
        )
        .bind(
          resultArtifact.key,
          resultArtifact.sha256,
          resultArtifact.sizeBytes,
          Date.now(),
          jobId,
          batchIndex,
        )
        .run();
      await this.options.db
        .prepare(
          `UPDATE trial_match_manifests
           SET current_batch_index = ?, updated_at = ?
           WHERE job_id = ? AND status = 'ready' AND current_batch_index = ?`,
        )
        .bind(position.cursor, Date.now(), jobId, manifest.currentBatchIndex)
        .run();
    } catch (error) {
      await this.options.r2.delete(resultArtifact.key);
      throw error;
    }
  }

  private async loadManifestCheckpoint(
    manifest: ManifestRow,
  ): Promise<TrialMatchCheckpoint> {
    if (
      manifest.status !== "ready" ||
      ![MANIFEST_SCHEMA_VERSION, 2].includes(manifest.schemaVersion)
    ) {
      return this.failManifestRead(
        "corrupt",
        manifest.jobId,
        manifest.searchArtifactKey,
      );
    }
    const search = await this.readArtifact(manifest.jobId, {
      key: manifest.searchArtifactKey,
      sha256: manifest.searchSha256,
      sizeBytes: manifest.searchSizeBytes,
    });
    if (!isRecord(search)) {
      return this.failManifestRead(
        "corrupt",
        manifest.jobId,
        manifest.searchArtifactKey,
      );
    }
    const rows = await this.readBatchRows(manifest.jobId);
    if (rows.length !== manifest.totalBatches) {
      return this.failManifestRead(
        "missing",
        manifest.jobId,
        manifest.searchArtifactKey,
      );
    }
    const assessmentBatches: TrialAssessmentRequest[][] = [];
    const assessedResults: Record<string, TrialAssessment> = {};
    for (const row of rows) {
      const batch = await this.readArtifact(manifest.jobId, {
        key: row.inputArtifactKey,
        sha256: row.inputSha256,
        sizeBytes: row.inputSizeBytes,
      });
      if (!Array.isArray(batch)) {
        return this.failManifestRead(
          "corrupt",
          manifest.jobId,
          row.inputArtifactKey,
        );
      }
      assessmentBatches[row.batchIndex] = batch as TrialAssessmentRequest[];
      if (row.status === "completed") {
        if (
          !row.resultArtifactKey ||
          !row.resultSha256 ||
          row.resultSizeBytes === null
        ) {
          return this.failManifestRead(
            "missing",
            manifest.jobId,
            row.inputArtifactKey,
          );
        }
        const result = await this.readArtifact(manifest.jobId, {
          key: row.resultArtifactKey,
          sha256: row.resultSha256,
          sizeBytes: row.resultSizeBytes,
        });
        if (!isRecord(result)) {
          return this.failManifestRead(
            "corrupt",
            manifest.jobId,
            row.resultArtifactKey,
          );
        }
        Object.assign(assessedResults, result);
      }
    }
    try {
      return decodeCheckpoint({
        ...search,
        assessmentBatches,
        assessedResults,
        currentBatchIndex: manifest.currentBatchIndex,
      });
    } catch {
      return this.failManifestRead(
        "corrupt",
        manifest.jobId,
        manifest.searchArtifactKey,
      );
    }
  }

  private async failManifestRead(
    kind: "missing" | "corrupt",
    jobId: string,
    artifactKey: string,
  ): Promise<never> {
    await this.options.db
      .prepare(
        "UPDATE trial_match_manifests SET status = ?, updated_at = ? WHERE job_id = ? AND status = 'ready'",
      )
      .bind(kind, Date.now(), jobId)
      .run();
    await this.options.notify?.({ kind, jobId, artifactKey });
    throw new TrialMatchCheckpointArtifactError(kind, jobId);
  }

  private async promoteLegacyCheckpoint(
    jobId: string,
  ): Promise<TrialMatchCheckpoint | null> {
    const raw = await this.options.legacyKv?.get(kvKey(jobId));
    if (!raw) return null;
    const checkpoint = decodeCheckpoint(JSON.parse(raw) as unknown);
    await this.save(jobId, checkpoint, {
      phase: checkpoint.currentBatchIndex > 0 ? "assess" : "search",
      cursor: checkpoint.currentBatchIndex,
    });
    await this.options.legacyKv?.delete(kvKey(jobId));
    return checkpoint;
  }

  private async failRead(
    kind: "missing" | "corrupt",
    row: CheckpointRow,
  ): Promise<never> {
    await this.options.db
      .prepare(
        "UPDATE trial_match_checkpoints SET status = ?, updated_at = ? WHERE job_id = ? AND status = 'ready'",
      )
      .bind(kind, Date.now(), row.jobId)
      .run();
    await this.options.notify?.({
      kind,
      jobId: row.jobId,
      artifactKey: row.artifactKey,
    });
    throw new TrialMatchCheckpointArtifactError(kind, row.jobId);
  }
}

export function createWorkerTrialMatchCheckpointStore(context: {
  env: Env & { DB: D1Database; R2: R2Bucket; APP_KV: KVNamespace };
  logger: WorkerLogger;
}): D1R2TrialMatchCheckpointStore {
  const alerts = createAlertDispatcher(
    context.env,
    context.logger,
    "trial-matcher-worker",
  );
  return new D1R2TrialMatchCheckpointStore({
    db: context.env.DB,
    r2: context.env.R2,
    legacyKv: context.env.APP_KV,
    notify: async ({ kind, jobId, artifactKey }) => {
      context.logger.error("Trial matching checkpoint artifact unavailable", {
        kind,
        jobId,
        artifactKey,
      });
      await alerts.notify({
        worker: "trial-matcher-worker",
        severity: "critical",
        kind: `trial_match_checkpoint_${kind}`,
        message: "Trial matching checkpoint artifact is unavailable.",
        context: { jobId, artifactKey },
      });
    },
  });
}

export class InMemoryTrialMatchCheckpointStore
  implements TrialMatchCheckpointStore
{
  private readonly values = new Map<string, TrialMatchCheckpoint>();

  async load(jobId: string): Promise<TrialMatchCheckpoint | null> {
    return structuredClone(this.values.get(jobId) ?? null);
  }

  async save(
    jobId: string,
    checkpoint: TrialMatchCheckpoint,
    _position: TrialMatchCheckpointPosition,
  ): Promise<void> {
    this.values.set(jobId, structuredClone(checkpoint));
  }

  async delete(jobId: string): Promise<void> {
    this.values.delete(jobId);
  }
}

export async function cleanupOrphanedTrialMatchCheckpointArtifacts(input: {
  db: D1Database;
  r2: Pick<R2Bucket, "delete" | "list">;
  now?: Date;
}): Promise<number> {
  const cutoff = (input.now ?? new Date()).getTime() - ORPHAN_GRACE_MS;
  let cursor: string | undefined;
  let deleted = 0;
  do {
    const page = await input.r2.list({
      prefix: CHECKPOINT_PREFIX,
      cursor,
      limit: 500,
    });
    for (const object of page.objects) {
      if (object.uploaded.getTime() > cutoff) continue;
      const pointer = await input.db
        .prepare(
          `SELECT job_id FROM trial_match_checkpoints WHERE artifact_key = ?
           UNION ALL
           SELECT job_id FROM trial_match_manifests
             WHERE search_artifact_key = ?
           UNION ALL
           SELECT job_id FROM trial_match_assessment_batches
             WHERE input_artifact_key = ? OR result_artifact_key = ?
           LIMIT 1`,
        )
        .bind(object.key, object.key, object.key, object.key)
        .first();
      if (pointer) continue;
      await input.r2.delete(object.key);
      deleted += 1;
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return deleted;
}

function kvKey(jobId: string): string {
  return `${KV_PREFIX}${jobId}`;
}

async function sha256(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new Uint8Array(bytes).buffer,
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function decodeCheckpointEnvelope(value: unknown): TrialMatchCheckpoint {
  if (!isRecord(value) || value.schemaVersion !== CHECKPOINT_SCHEMA_VERSION) {
    throw new Error("trial-match-checkpoint-schema-invalid");
  }
  return decodeCheckpoint(value.checkpoint);
}

function decodeCheckpoint(value: unknown): TrialMatchCheckpoint {
  const parsed = checkpointSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error("trial-match-checkpoint-payload-invalid");
  }
  return parsed.data;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Rollout-only compatibility helpers for surviving pre-deployment jobs.
export async function saveCheckpoint(
  kv: KVNamespace,
  jobId: string,
  data: TrialMatchCheckpoint,
): Promise<void> {
  await kv.put(kvKey(jobId), JSON.stringify(data), {
    expirationTtl: KV_TTL_SECONDS,
  });
}

export async function loadCheckpoint(
  kv: KVNamespace,
  jobId: string,
): Promise<TrialMatchCheckpoint | null> {
  const raw = await kv.get(kvKey(jobId));
  return raw ? decodeCheckpoint(JSON.parse(raw) as unknown) : null;
}

export async function deleteCheckpoint(
  kv: KVNamespace,
  jobId: string,
): Promise<void> {
  await kv.delete(kvKey(jobId));
}
