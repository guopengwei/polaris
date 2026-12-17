import {
  cleanupOrphanedTrialMatchCheckpointArtifacts,
  D1R2TrialMatchCheckpointStore,
  saveCheckpoint,
  type TrialMatchCheckpoint,
  TrialMatchCheckpointArtifactError,
} from "@workers/trial-matcher/checkpoint";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loseAcknowledgement } from "./utils/lost-d1-ack";
import { createTestContext } from "./utils/test-env";

function checkpoint(): TrialMatchCheckpoint {
  return {
    searchTerms: {
      condition: "lung cancer",
      biomarkers: [],
      location: "",
      conditionKeywords: [],
      keywords: [],
      mutationKeywords: [],
      negativeKeywords: [],
      demographics: {},
    },
    trials: [],
    pendingAssessments: [],
    assessmentBatches: [],
    assessedResults: {},
    currentBatchIndex: 0,
    contextSummary: "summary",
    contextHash: "hash",
    language: "en",
    patientId: "patient-1",
    preAssessmentReasons: {},
  };
}

describe("D1/R2 trial match checkpoint store", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeEach(async () => {
    context = await createTestContext({ seed: false });
  });

  afterEach(() => context.dispose());

  async function artifactKey(jobId: string): Promise<string> {
    const row = await context.env.DB.prepare(
      "SELECT search_artifact_key AS artifactKey FROM trial_match_manifests WHERE job_id = ?",
    )
      .bind(jobId)
      .first<{ artifactKey: string }>();
    if (!row) throw new Error("checkpoint pointer missing");
    return row.artifactKey;
  }

  it("survives beyond the former KV TTL and replays deterministically", async () => {
    const store = new D1R2TrialMatchCheckpointStore({
      db: context.env.DB,
      r2: context.env.R2,
      legacyKv: context.env.APP_KV,
    });
    await store.save("job-1", checkpoint(), { phase: "search", cursor: 0 });
    expect(await store.load("job-1")).toEqual(checkpoint());
    expect(await store.load("job-1")).toEqual(checkpoint());
  });

  it("rejects a stale cursor replay without corrupting the published object", async () => {
    const store = new D1R2TrialMatchCheckpointStore({
      db: context.env.DB,
      r2: context.env.R2,
    });
    const current = {
      ...checkpoint(),
      assessmentBatches: [[], []],
      currentBatchIndex: 2,
    };
    await store.save("job-ordered", current, { phase: "assess", cursor: 2 });
    await store.save(
      "job-ordered",
      { ...current, currentBatchIndex: 1, contextSummary: "stale" },
      { phase: "assess", cursor: 1 },
    );
    expect(await store.load("job-ordered")).toEqual(current);
  });

  it("does not publish a D1 pointer when the R2 write is interrupted", async () => {
    const store = new D1R2TrialMatchCheckpointStore({
      db: context.env.DB,
      r2: {
        get: context.env.R2.get.bind(context.env.R2),
        delete: context.env.R2.delete.bind(context.env.R2),
        put: vi.fn().mockRejectedValue(new Error("r2 unavailable")),
      },
    });
    await expect(
      store.save("job-interrupted", checkpoint(), {
        phase: "search",
        cursor: 0,
      }),
    ).rejects.toThrow("r2 unavailable");
    const row = await context.env.DB.prepare(
      "SELECT job_id FROM trial_match_manifests WHERE job_id = ?",
    )
      .bind("job-interrupted")
      .first();
    expect(row).toBeNull();
  });

  it("retains the R2 artifact for deferred cleanup when D1 publication is uncertain", async () => {
    const deleteObject = vi.fn();
    const db = {
      prepare: (sql: string) => ({
        bind: () => ({
          first: () =>
            sql.startsWith("SELECT")
              ? Promise.resolve(null)
              : Promise.reject(new Error("D1 publication interrupted")),
          run: () => Promise.reject(new Error("D1 publication interrupted")),
        }),
      }),
    } as unknown as D1Database;
    const store = new D1R2TrialMatchCheckpointStore({
      db,
      r2: {
        put: vi.fn(),
        get: vi.fn(),
        delete: deleteObject,
      },
    });
    await expect(
      store.save("job-d1-interrupted", checkpoint(), {
        phase: "search",
        cursor: 0,
      }),
    ).rejects.toThrow("D1 publication interrupted");
    expect(deleteObject).not.toHaveBeenCalled();
  });

  it("detects digest mismatch and missing R2 objects", async () => {
    const notify = vi.fn();
    const store = new D1R2TrialMatchCheckpointStore({
      db: context.env.DB,
      r2: context.env.R2,
      notify,
    });
    await store.save("job-corrupt", checkpoint(), {
      phase: "search",
      cursor: 0,
    });
    await context.env.R2.put(await artifactKey("job-corrupt"), "tampered");
    await expect(store.load("job-corrupt")).rejects.toMatchObject({
      kind: "corrupt",
    });

    await store.save("job-missing", checkpoint(), {
      phase: "search",
      cursor: 0,
    });
    await context.env.R2.delete(await artifactKey("job-missing"));
    await expect(store.load("job-missing")).rejects.toBeInstanceOf(
      TrialMatchCheckpointArtifactError,
    );
    expect(notify).toHaveBeenCalledTimes(2);
  });

  it("rejects digest-valid artifacts with an invalid nested schema", async () => {
    const store = new D1R2TrialMatchCheckpointStore({
      db: context.env.DB,
      r2: context.env.R2,
    });
    await store.save(
      "job-schema-invalid",
      {
        ...checkpoint(),
        searchTerms: {
          ...checkpoint().searchTerms,
          condition: undefined as unknown as string,
        },
      },
      { phase: "search", cursor: 0 },
    );
    await expect(store.load("job-schema-invalid")).rejects.toMatchObject({
      kind: "corrupt",
    });
  });

  it("rolls back the manifest and earlier descriptors if a later descriptor fails", async () => {
    const { DB: db, R2: r2 } = context.env;
    const store = new D1R2TrialMatchCheckpointStore({ db, r2 });
    await db.exec(
      "CREATE TRIGGER fail_input BEFORE INSERT ON trial_match_assessment_batches WHEN NEW.batch_index=1 BEGIN SELECT RAISE(ABORT,'descriptor fault'); END;",
    );
    const initial = { ...checkpoint(), assessmentBatches: [[], []] };
    await expect(
      store.save("atomic", initial, { phase: "search", cursor: 0 }),
    ).rejects.toThrow("descriptor fault");
    expect(await store.load("atomic")).toBeNull();
    expect(
      await db.prepare("SELECT 1 FROM trial_match_assessment_batches").first(),
    ).toBeNull();
    await db.exec("DROP TRIGGER fail_input;");
    const ack = loseAcknowledgement(
      db,
      /INSERT INTO publish_trial_checkpoint/u,
    );
    try {
      await store.save("atomic", initial, { phase: "search", cursor: 0 });
      expect(ack.lost).toHaveBeenCalledOnce();
      expect(await store.load("atomic")).toEqual(initial);
    } finally {
      ack.restore();
    }
  });

  it("rolls back a result with a failed cursor and re-reads a committed result on a lost reply", async () => {
    const { DB: db, R2: r2 } = context.env;
    const store = new D1R2TrialMatchCheckpointStore({ db, r2 });
    const initial = { ...checkpoint(), assessmentBatches: [[], []] };
    await store.save("advance", initial, { phase: "search", cursor: 0 });
    await db.exec(
      "CREATE TRIGGER fail_cursor BEFORE UPDATE OF current_batch_index ON trial_match_manifests BEGIN SELECT RAISE(ABORT,'cursor fault'); END;",
    );
    const next = { ...initial, currentBatchIndex: 1 };
    await expect(
      store.save("advance", next, { phase: "assess", cursor: 1 }),
    ).rejects.toThrow("cursor fault");
    expect(await store.load("advance")).toEqual(initial);
    expect(
      await db
        .prepare(
          "SELECT status FROM trial_match_assessment_batches WHERE batch_index=0",
        )
        .first("status"),
    ).toBe("pending");
    await db.exec("DROP TRIGGER fail_cursor;");
    const ack = loseAcknowledgement(
      db,
      /UPDATE trial_match_assessment_batches/u,
    );
    try {
      await store.save("advance", next, { phase: "assess", cursor: 1 });
      expect(ack.lost).toHaveBeenCalledOnce();
      expect(await store.load("advance")).toEqual(next);
    } finally {
      ack.restore();
    }
    await expect(
      store.save(
        "advance",
        { ...initial, currentBatchIndex: 3 },
        { phase: "assess", cursor: 3 },
      ),
    ).rejects.toThrow("invalid-cursor");
    await db.exec(
      "UPDATE trial_match_assessment_batches SET batch_index=4 WHERE batch_index=1",
    );
    await expect(store.load("advance")).rejects.toBeInstanceOf(
      TrialMatchCheckpointArtifactError,
    );
  });

  it("persists immutable assessment inputs and independently resumable results", async () => {
    const store = new D1R2TrialMatchCheckpointStore({
      db: context.env.DB,
      r2: context.env.R2,
    });
    const request = {
      trialKey: "trial-1",
      trialTitle: "Trial 1",
      nctId: "NCT00000001",
      eligibilityCriteria: "Adults",
    };
    const initial = {
      ...checkpoint(),
      assessmentBatches: [[request]],
    };
    await store.save("job-batches", initial, { phase: "search", cursor: 0 });
    const completed = {
      ...initial,
      currentBatchIndex: 1,
      assessedResults: {
        "trial-1": {
          decision: "Potential Fit" as const,
          rationale: "Evidence requires clinician review.",
          matched_criteria: [],
          missing_information: ["confirmation"],
        },
      },
    };
    await store.save("job-batches", completed, { phase: "assess", cursor: 1 });
    const pointer = await context.env.DB.prepare(
      `SELECT input_artifact_key AS inputKey,
              result_artifact_key AS resultKey
       FROM trial_match_assessment_batches
       WHERE job_id = ? AND batch_index = 0`,
    )
      .bind("job-batches")
      .first<{ inputKey: string; resultKey: string }>();
    expect(pointer?.inputKey).toContain("/v2/input-0-");
    expect(pointer?.resultKey).toContain("/v2/result-0-");
    await store.save(
      "job-batches",
      {
        ...completed,
        assessedResults: {
          ...completed.assessedResults,
          "trial-1": {
            ...completed.assessedResults["trial-1"],
            rationale: "late duplicate",
          },
        },
      },
      { phase: "assess", cursor: 1 },
    );
    expect(await store.load("job-batches")).toEqual(completed);
    const after = await context.env.DB.prepare(
      `SELECT input_artifact_key AS inputKey,
              result_artifact_key AS resultKey
       FROM trial_match_assessment_batches
       WHERE job_id = ? AND batch_index = 0`,
    )
      .bind("job-batches")
      .first<{ inputKey: string; resultKey: string }>();
    expect(after).toEqual(pointer);
  });

  it("promotes a surviving KV checkpoint and cleans terminal state", async () => {
    await saveCheckpoint(context.env.APP_KV, "job-legacy", checkpoint());
    const store = new D1R2TrialMatchCheckpointStore({
      db: context.env.DB,
      r2: context.env.R2,
      legacyKv: context.env.APP_KV,
    });
    expect(await store.load("job-legacy")).toEqual(checkpoint());
    expect(
      await context.env.APP_KV.get("trial-checkpoint:job-legacy"),
    ).toBeNull();
    await store.delete("job-legacy");
    expect(await store.load("job-legacy")).toBeNull();
  });

  it("bounds D1 and R2 calls and resumes scanning an oversized old prefix", async () => {
    const db = context.env.DB;
    const r2 = context.env.R2;
    const kv = context.env.APP_KV;
    const now = new Date(Date.now() + 48 * 60 * 60_000);
    for (let i = 0; i < 2105; i++)
      await r2.put(
        `trial-match-checkpoints/${String(i).padStart(5, "0")}/v2/blob`,
        "orphan",
      );
    const reads = vi.spyOn(db, "prepare");
    const deletes = vi.spyOn(r2, "delete");
    expect(
      await cleanupOrphanedTrialMatchCheckpointArtifacts({ db, r2, kv, now }),
    ).toBe(2000);
    expect(reads).toHaveBeenCalledTimes(4);
    expect(deletes).toHaveBeenCalledTimes(4);
    expect(await kv.get("cleanup:v1:checkpoint")).toBeTruthy();
    expect(
      await cleanupOrphanedTrialMatchCheckpointArtifacts({ db, r2, kv, now }),
    ).toBe(105);
    expect(await kv.get("cleanup:v1:checkpoint")).toBeNull();
    expect(reads).toHaveBeenCalledTimes(5);
  });

  it("sweeps aged pointerless R2 artifacts without deleting live pointers", async () => {
    const store = new D1R2TrialMatchCheckpointStore({
      db: context.env.DB,
      r2: context.env.R2,
    });
    await store.save("job-live", checkpoint(), { phase: "search", cursor: 0 });
    const liveKey = await artifactKey("job-live");
    const orphanKey =
      "trial-match-checkpoints/orphan/v1/assess-1-deadbeef.json";
    const deleteObject = vi.fn();
    const uploaded = new Date("2029-01-01T00:00:00.000Z");

    expect(
      await cleanupOrphanedTrialMatchCheckpointArtifacts({
        db: context.env.DB,
        r2: {
          delete: deleteObject,
          list: vi.fn().mockResolvedValue({
            objects: [
              { key: liveKey, uploaded },
              { key: orphanKey, uploaded },
            ],
            truncated: false,
            delimitedPrefixes: [],
          }),
        },
        now: new Date("2030-01-01T00:00:00.000Z"),
      }),
    ).toBe(1);
    expect(deleteObject).toHaveBeenCalledExactlyOnceWith(orphanKey);
  });
});
