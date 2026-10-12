import type {
  EncryptedLlmCache,
  LlmCacheWriteInput,
} from "@workers/shared/llm-cache";
import { assessWithCandidateCache } from "@workers/trial-matcher/assessment-cache";
import { describe, expect, it, vi } from "vitest";

const candidate = {
  trialKey: "first-0",
  nctId: "NCT00000001",
  trialTitle: "Synthetic",
  eligibilityCriteria: "Adults",
};
const finding = {
  decision: "More Information Needed" as const,
  rationale: "Age unknown",
  matched_criteria: [],
  missing_information: ["Age"],
  score_breakdown: [
    { factor: "age", score: 0, evidence_refs: ["patient:1", "trial:2"] },
  ],
};
function cache() {
  const values = new Map<string, string>();
  return {
    read: vi.fn(async (ns: string, key: string) =>
      values.has(ns + key)
        ? {
            response: values.get(ns + key)!,
            metadata: null,
            version: 1,
            cacheKey: key,
            expiresAt: null,
          }
        : null,
    ),
    write: vi.fn(async (input: LlmCacheWriteInput) => {
      values.set(input.namespace + input.fingerprint, input.response);
    }),
  } satisfies Pick<EncryptedLlmCache, "read" | "write">;
}
describe("validated candidate cache", () => {
  it("reuses findings after reordering and normalizes registry references", async () => {
    const store = cache();
    const assess = vi.fn(async () => new Map([[candidate.trialKey, finding]]));
    const input = {
      cache: store,
      scope: "patient:snapshot:schema2",
      batch: [candidate],
      context: ["evidence", "en", "prompt2"],
      assess,
    };
    await assessWithCandidateCache(input);
    const reused = await assessWithCandidateCache({
      ...input,
      batch: [{ ...candidate, trialKey: "reordered-7" }],
    });
    expect(assess).toHaveBeenCalledOnce();
    expect(reused["reordered-7"]?.score_breakdown?.[0]?.evidence_refs).toEqual([
      "patient:1",
      "trial:1",
    ]);
  });
  it("invalidates on patient, snapshot, criteria or language changes", async () => {
    const store = cache();
    const assess = vi.fn(async () => new Map([[candidate.trialKey, finding]]));
    const input = {
      cache: store,
      scope: "patient:snapshot",
      batch: [candidate],
      context: ["en"],
      assess,
    };
    await assessWithCandidateCache(input);
    await assessWithCandidateCache({ ...input, scope: "other:snapshot" });
    await assessWithCandidateCache({ ...input, scope: "patient:new-snapshot" });
    await assessWithCandidateCache({ ...input, context: ["zh"] });
    await assessWithCandidateCache({
      ...input,
      batch: [{ ...candidate, eligibilityCriteria: "Adults 21+" }],
    });
    expect(assess).toHaveBeenCalledTimes(5);
  });
  it("does not cache incomplete or failed assessments", async () => {
    const store = cache();
    await expect(
      assessWithCandidateCache({
        cache: store,
        scope: "p",
        batch: [candidate],
        context: [],
        assess: async () => new Map(),
      }),
    ).rejects.toThrow("incomplete");
    expect(store.write).not.toHaveBeenCalled();
  });
});

it("caches public registry pages separately from patient scoring", async () => {
  const { loadRegistryPage } = await import(
    "@workers/trial-matcher/registry-cache"
  );
  const store = cache();
  const fetchPage = vi.fn(async () => ({
    studies: [{ protocolSection: { id: "synthetic" } }],
  }));
  await loadRegistryPage(
    store,
    "https://clinicaltrials.gov/api/v2/studies?query.cond=test",
    fetchPage,
  );
  await loadRegistryPage(
    store,
    "https://clinicaltrials.gov/api/v2/studies?query.cond=test",
    fetchPage,
  );
  expect(fetchPage).toHaveBeenCalledOnce();
  expect(store.write.mock.calls[0]?.[0].ttlSeconds).toBe(900);
});

it("restores candidate references at the new batch position and invalidates registry versions", async () => {
  const store = cache();
  const assess = vi.fn(
    async (batch: (typeof candidate)[]) =>
      new Map(batch.map((trial) => [trial.trialKey, finding])),
  );
  const input = {
    cache: store,
    scope: "patient:snapshot",
    batch: [candidate],
    context: ["en"],
    assess,
  };
  await assessWithCandidateCache(input);
  const another = { ...candidate, nctId: "NCT00000002", trialKey: "another" };
  const reused = await assessWithCandidateCache({
    ...input,
    batch: [another, candidate],
  });
  expect(assess.mock.calls[1]?.[0]).toEqual([another]);
  expect(
    reused[candidate.trialKey]?.score_breakdown?.[0]?.evidence_refs,
  ).toEqual(["patient:1", "trial:2"]);
  await assessWithCandidateCache({
    ...input,
    batch: [{ ...candidate, registryVersion: "2026-10-11" }],
  });
  expect(assess).toHaveBeenCalledTimes(3);
});

it("remembers timed-out partitions without sharing them across evidence scopes", async () => {
  const { assessmentPartition } = await import(
    "@workers/trial-matcher/assessment-partitions"
  );
  const store = cache();
  const partition = await assessmentPartition(
    store,
    "patient:snapshot",
    "batch",
  );
  expect(await partition.wasSplit()).toBe(false);
  await partition.remember({ status: 524 });
  expect(await partition.wasSplit()).toBe(true);
  expect(
    await (
      await assessmentPartition(store, "patient:new-snapshot", "batch")
    ).wasSplit(),
  ).toBe(false);
  const other = await assessmentPartition(store, "patient:snapshot", "other");
  await other.remember({ status: 400 });
  expect(await other.wasSplit()).toBe(false);
});
