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

const trialAssessmentSchema = z.object({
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

const assessmentRequestSchema = z.object({
  trialKey: z.string(),
  trialTitle: z.string(),
  nctId: z.string(),
  eligibilityCriteria: z.string(),
});

const checkpointSchema = z.object({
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

type DurableStoreOptions = {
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
  constructor(private readonly options: DurableStoreOptions) {}

  async save(
    jobId: string,
    checkpoint: TrialMatchCheckpoint,
    position: TrialMatchCheckpointPosition,
  ): Promise<void> {
    const body = JSON.stringify({
      schemaVersion: CHECKPOINT_SCHEMA_VERSION,
      checkpoint,
    });
    const bytes = new TextEncoder().encode(body);
    const digest = await sha256(bytes);
    const artifactKey = checkpointArtifactKey(jobId, position, digest);
    const previous = await this.options.db
      .prepare(
        "SELECT artifact_key AS artifactKey FROM trial_match_checkpoints WHERE job_id = ?",
      )
      .bind(jobId)
      .first<{ artifactKey: string }>();
    await this.options.r2.put(artifactKey, bytes, {
      httpMetadata: { contentType: "application/json" },
      customMetadata: { sha256: digest, schemaVersion: "1" },
    });

    const now = Date.now();
    let published: { artifactKey: string } | null;
    try {
      published = await this.options.db
        .prepare(
          `INSERT INTO trial_match_checkpoints
          (job_id, phase, cursor, schema_version, artifact_key, sha256,
           size_bytes, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'ready', ?, ?)
         ON CONFLICT(job_id) DO UPDATE SET
           phase = excluded.phase,
           cursor = excluded.cursor,
           schema_version = excluded.schema_version,
           artifact_key = excluded.artifact_key,
           sha256 = excluded.sha256,
           size_bytes = excluded.size_bytes,
           status = 'ready',
           updated_at = excluded.updated_at
         WHERE trial_match_checkpoints.status != 'complete'
           AND (trial_match_checkpoints.cursor < excluded.cursor
             OR trial_match_checkpoints.artifact_key = excluded.artifact_key)
         RETURNING artifact_key AS artifactKey`,
        )
        .bind(
          jobId,
          position.phase,
          position.cursor,
          CHECKPOINT_SCHEMA_VERSION,
          artifactKey,
          digest,
          bytes.byteLength,
          now,
          now,
        )
        .first<{ artifactKey: string }>();
    } catch (error) {
      await this.options.r2.delete(artifactKey);
      throw error;
    }
    if (!published) {
      await this.options.r2.delete(artifactKey);
      return;
    }
    if (previous?.artifactKey && previous.artifactKey !== artifactKey) {
      await this.options.r2.delete(previous.artifactKey);
    }
  }

  async load(jobId: string): Promise<TrialMatchCheckpoint | null> {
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

function checkpointArtifactKey(
  jobId: string,
  position: TrialMatchCheckpointPosition,
  digest: string,
): string {
  return `${CHECKPOINT_PREFIX}${jobId}/v${CHECKPOINT_SCHEMA_VERSION}/${position.phase}-${position.cursor}-${digest}.json`;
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
          "SELECT job_id FROM trial_match_checkpoints WHERE artifact_key = ?",
        )
        .bind(object.key)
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
