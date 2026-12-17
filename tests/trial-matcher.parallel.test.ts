import { setTimeout as realDelay, setImmediate } from "node:timers/promises";
import {
  D1R2TrialMatchCheckpointStore,
  type TrialMatchCheckpoint,
} from "@workers/trial-matcher/checkpoint";
import {
  ParallelTrialAssessmentStore,
  runParallelAssessments,
} from "@workers/trial-matcher/parallel-assessment";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestContext } from "./utils/test-env";

function fixture(count = 25): TrialMatchCheckpoint {
  return {
    searchTerms: {
      condition: "test",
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
    assessedResults: {},
    currentBatchIndex: 0,
    contextSummary: "Synthetic evidence",
    contextHash: "synthetic",
    language: "en",
    patientId: "synthetic",
    preAssessmentReasons: {},
    assessmentBatches: Array.from({ length: count }, (_, i) => [
      {
        trialKey: `trial-${i}`,
        nctId: `NCT${String(i).padStart(8, "0")}`,
        trialTitle: "Synthetic trial",
        eligibilityCriteria: "Adults",
      },
    ]),
  };
}
const result = (key: string) => ({
  [key]: {
    decision: "More Information Needed" as const,
    rationale: "Age unknown",
    matched_criteria: [],
    missing_information: ["Age"],
  },
});

// WebCrypto settles on the real event loop. Advance only scheduled provider
// timers; empty clock ticks can exhaust the simulation before hashing schedules
// the next request, leaving a pending fake timer that can never finish.
async function finishSimulatedWork<T>(pending: Promise<T>): Promise<T> {
  let settled = false;
  const outcome = pending.then(
    (value) => {
      settled = true;
      return { ok: true as const, value };
    },
    (error: unknown) => {
      settled = true;
      return { ok: false as const, error };
    },
  );
  while (!settled) {
    await setImmediate();
    if (vi.getTimerCount()) await vi.advanceTimersToNextTimerAsync();
  }
  const result = await outcome;
  if (!result.ok) throw result.error;
  return result.value;
}

describe("durable parallel trial assessment", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  beforeEach(async () => {
    context = await createTestContext({ seed: false });
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    await context.dispose();
  });

  async function setup(count = 25) {
    const get = vi.fn(context.env.R2.get.bind(context.env.R2));
    const options = {
      db: context.env.DB,
      r2: {
        get,
        put: context.env.R2.put.bind(context.env.R2),
        delete: context.env.R2.delete.bind(context.env.R2),
      },
    };
    const checkpoints = new D1R2TrialMatchCheckpointStore(options);
    await checkpoints.save("run", fixture(count), {
      phase: "search",
      cursor: 0,
    });
    const store = new ParallelTrialAssessmentStore(options);
    await store.enable("run");
    return { store, checkpoints, get };
  }

  it("assesses 25 batches in nine latency rounds with three slots and scoped reads", async () => {
    const { store, get } = await setup();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    // Keep hashing on the real event loop, with CI-like scheduling delay.
    // Empty fake-clock ticks must not consume the provider latency budget.
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    vi.spyOn(crypto.subtle, "digest").mockImplementation(async (...args) => {
      await realDelay(2);
      return digest(...args);
    });
    const start = Date.now();
    let active = 0;
    let peak = 0;
    const assess = vi.fn(
      async (
        batch: ReturnType<typeof fixture>["assessmentBatches"][number],
      ) => {
        active++;
        peak = Math.max(peak, active);
        await new Promise((resolve) => setTimeout(resolve, 1000));
        active--;
        return result(batch[0]!.trialKey);
      },
    );
    let finishedAt = 0;
    const pending = runParallelAssessments({
      store,
      jobId: "run",
      concurrency: 3,
      globalConcurrency: 3,
      budgetMs: 30_000,
      assess,
    }).then((value) => {
      finishedAt = Date.now();
      return value;
    });
    // Hashing and persistence are real async work. Start each provider round
    // only when all available slots have reached the simulated provider.
    for (let round = 0; round < 9; round++) {
      const expectedActive = Math.min(3, 25 - round * 3);
      while (active < expectedActive) await realDelay(1);
      await vi.advanceTimersByTimeAsync(1000);
    }
    const progress = await pending;
    expect(progress.completed).toBe(25);
    expect(peak).toBe(3);
    expect(finishedAt - start).toBeLessThan(11_000);
    expect(assess).toHaveBeenCalledTimes(25);
    expect(get.mock.calls.length).toBeLessThanOrEqual(26);
  });

  it("retains successful batches across an interrupted request and retries only failed work", async () => {
    const { store } = await setup(3);
    const assess = vi.fn(
      async (
        batch: ReturnType<typeof fixture>["assessmentBatches"][number],
      ) => {
        if (batch[0]?.trialKey === "trial-1")
          throw new Error("provider timeout");
        return result(batch[0]!.trialKey);
      },
    );
    const first = await runParallelAssessments({
      store,
      jobId: "run",
      concurrency: 3,
      globalConcurrency: 3,
      budgetMs: 100,
      assess,
    });
    expect(first.completed).toBe(2);
    await context.env.DB.prepare(
      "UPDATE trial_match_assessment_batches SET next_retry_at = 0 WHERE job_id = 'run'",
    ).run();
    assess.mockImplementation(async (batch) => result(batch[0]!.trialKey));
    const next = await runParallelAssessments({
      store,
      jobId: "run",
      concurrency: 3,
      globalConcurrency: 3,
      budgetMs: 100,
      assess,
    });
    expect(next.completed).toBe(3);
    expect(
      assess.mock.calls.map(([batch]) => batch[0]?.trialKey).sort(),
    ).toEqual(["trial-0", "trial-1", "trial-1", "trial-2"]);
  });

  it("rejects incomplete results without counting or publishing them", async () => {
    const { store } = await setup(1);
    const p = await runParallelAssessments({
      store,
      jobId: "run",
      concurrency: 3,
      globalConcurrency: 3,
      budgetMs: 100,
      assess: async () => ({}),
    });
    expect(p.completed).toBe(0);
  });

  it("fences stale batch leases and never overwrites a completed result", async () => {
    const { store } = await setup(1);
    const old = await store.claim("run", 3);
    expect(old).not.toBeNull();
    await context.env.DB.prepare(
      "UPDATE trial_match_assessment_batches SET lease_expires_at = 0 WHERE job_id = 'run'",
    ).run();
    const current = await store.claim("run", 3);
    expect(current).not.toBeNull();
    expect(await store.complete(old!, result("trial-0"))).toBe(false);
    expect(await store.complete(current!, result("trial-0"))).toBe(true);
    expect(await store.complete(current!, result("trial-0"))).toBe(false);
  });
  it("shares the request cap across runs and honors provider Retry-After", async () => {
    const { store, checkpoints } = await setup(4);
    await checkpoints.save("other", fixture(2), { phase: "search", cursor: 0 });
    await store.enable("other");
    expect(await store.hasReadyBatch("run", 3)).toBe(true);
    const first = await store.claim("run", 3);
    const second = await store.claim("other", 3);
    const third = await store.claim("run", 3);
    expect(first && second && third).toBeTruthy();
    expect(await store.hasReadyBatch("other", 3)).toBe(false);
    expect(await store.claim("other", 3)).toBeNull();
    await store.fail(first!, {
      status: 429,
      headers: new Headers({ "retry-after": "120" }),
    });
    expect(await store.claim("other", 3)).toBeNull();
    expect(await store.hasReadyBatch("other", 3)).toBe(false);
    const next = await context.env.DB.prepare(
      "SELECT next_retry_at AS nextRetryAt FROM trial_match_assessment_batches WHERE job_id = 'run' AND batch_index = 0",
    ).first<{ nextRetryAt: number }>();
    expect(next!.nextRetryAt).toBeGreaterThan(Date.now() + 110_000);
  });

  it("waits when every remaining batch is delayed and immediately resumes once due", async () => {
    const { store } = await setup(1);
    const claim = await store.claim("run", 3);
    await store.fail(claim!, { status: 503 });
    expect(await store.hasReadyBatch("run", 3)).toBe(false);
    await context.env.DB.prepare(
      "UPDATE trial_match_assessment_batches SET next_retry_at = 0 WHERE job_id = 'run'",
    ).run();
    expect(await store.hasReadyBatch("run", 3)).toBe(true);
  });

  it("fences canceled parent jobs even while a batch lease is live", async () => {
    const { store } = await setup(1);
    const { user, llmJobs } = await import("~/lib/database/schema");
    await context.db.insert(user).values({
      id: "synthetic",
      name: "Synthetic",
      email: "synthetic@example.test",
      emailVerified: false,
      role: "patient",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await context.db.insert(llmJobs).values({
      id: "run",
      patientId: "synthetic",
      worker: "trial-matcher",
      jobType: "trial-matching",
      status: "processing",
      attempt: 1,
      traceId: "trace",
      leaseExpiresAt: new Date(Date.now() + 900_000),
      availableAt: new Date(),
      queuedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const owner = { attempt: 1, traceId: "trace" };
    const claim = await store.claim("run", 3, owner);
    expect(claim).not.toBeNull();
    await context.env.DB.prepare(
      "UPDATE llm_jobs SET status = 'canceled' WHERE id = 'run'",
    ).run();
    expect(await store.complete(claim!, result("trial-0"), owner)).toBe(false);
    expect(await store.claim("run", 3, owner)).toBeNull();
  });

  it.each(
    Array.from({ length: 30 }, (_, i) => ({
      seed: Math.floor(i / 3),
      concurrency: [1, 3, 5][i % 3]!,
    })),
  )(
    "benchmarks 100 candidates with $concurrency slots, seed $seed",
    async ({ seed, concurrency }) => {
      const options = { db: context.env.DB, r2: context.env.R2 };
      const store = new ParallelTrialAssessmentStore(options);
      const data = fixture(25);
      data.assessmentBatches = data.assessmentBatches.map((batch, index) =>
        Array.from({ length: 4 }, (_, offset) => ({
          ...batch[0]!,
          trialKey: `trial-${index * 4 + offset}`,
          nctId: `NCT${String(index * 4 + offset).padStart(8, "0")}`,
        })),
      );
      await store.save("benchmark", data, { phase: "search", cursor: 0 });
      await store.enable("benchmark");
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
      const start = Date.now();
      let finishedAt = 0;
      const pending = runParallelAssessments({
        store,
        jobId: "benchmark",
        concurrency,
        globalConcurrency: concurrency,
        budgetMs: 120_000,
        assess: async (batch) => {
          const index = Number(batch[0]!.trialKey.slice(6));
          await new Promise((resolve) =>
            setTimeout(resolve, 1000 + ((index + seed) % 4) * 300),
          );
          return Object.assign(
            {},
            ...batch.map((trial) => result(trial.trialKey)),
          );
        },
      }).then((value) => {
        finishedAt = Date.now();
        return value;
      });
      const progress = await finishSimulatedWork(pending);
      expect(progress.assessed).toBe(100);
      expect(progress.completed).toBe(25);
      const elapsed = finishedAt - start;
      expect(elapsed).toBeLessThan(80_000);
      console.info("trial-simulated-benchmark", {
        seed,
        concurrency,
        candidates: 100,
        elapsedMs: elapsed,
      });
    },
  );
});
