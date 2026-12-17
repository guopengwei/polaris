import type { Env } from "@workers/shared/bindings";
import { EncryptedLlmCache } from "@workers/shared/llm-cache";
import { eq } from "drizzle-orm";
import { afterEach, expect, it, vi } from "vitest";
import {
  guidelineAnalysisRuns,
  llmCacheEntries,
  secondOpinionReports,
  user,
} from "~/lib/database/schema";
import type { GuidelineAnalysisPayload } from "~/lib/guideline/contract";
import { createFallbackSecondOpinionReport } from "~/lib/second-opinion/report";
import {
  translateGuidelineAnalysisPayloadForSupportDisplay as guideline,
  translateSecondOpinionPayloadForSupportDisplay as second,
} from "~/lib/services/support-ai-report-translation.server";
import { seedLineageSnapshot } from "./utils/analysis-lineage-fixtures";
import { createTestContext } from "./utils/test-env";

const sdk = vi.hoisted(() => ({ generate: vi.fn() }));
vi.mock("@google/genai", () => ({
  ThinkingLevel: { HIGH: "HIGH" },
  GoogleGenAI: class {
    models = { generateContent: sdk.generate };
  },
}));
afterEach(() => {
  vi.restoreAllMocks();
  sdk.generate.mockReset();
});
function createGuidelineAnalysisPayload(): GuidelineAnalysisPayload {
  return {
    diagnosis: {
      oneLineSummary: "Guideline lineage diagnosis.",
      tnmStaging: null,
      molecularProfile: [],
      criticalDataGaps: [],
    },
    treatmentStrategy: {
      decisionTree: [],
      visualTimeline: [],
      clinicalTrialKeywords: [],
    },
    toxicityManagement: {
      sideEffectMatrix: [],
      prehabilitationPlan: [],
    },
    holisticCare: {
      nutritionalStrategy: {
        dietaryApproach: "No nutritional strategy was supplied.",
        specificRecommendations: [],
        supplementInteractions: [],
      },
      psychosocial: {
        heritableRiskAnalysis: "No heritable-risk analysis was supplied.",
        familialPattern: "likely_sporadic",
        caregiverGuidance: "Discuss support needs with the treating team.",
      },
    },
    questionsForDoctor: [],
    overallAssessment: "partially_compliant",
    complianceScore: 72,
    executiveSummary: "Guideline lineage summary.",
  };
}
it("isolates bindings and model identity and recovers from cache initialization failure for both reports", async () => {
  const a = {
    ENVIRONMENT: "staging",
    GEMINI_MODEL: "model-a",
    GEMINI_API_KEY: "fake",
  } as Env;
  const b = { ...a, GEMINI_MODEL: "model-b" } as Env;
  const stores = new Map<
    Env,
    Map<string, { response: string; metadata: Record<string, unknown> }>
  >();
  const writes: Array<{
    namespace: string;
    metadata: Record<string, unknown>;
  }> = [];
  const factory = vi
    .spyOn(EncryptedLlmCache, "fromEnv")
    .mockRejectedValueOnce(new Error("keyring unavailable"))
    .mockImplementation(async (env) => {
      const store = stores.get(env) ?? new Map();
      stores.set(env, store);
      return {
        read: async (namespace: string, fingerprint: string) =>
          store.get(namespace + fingerprint),
        write: async (value: {
          namespace: string;
          fingerprint: string;
          response: string;
          metadata: Record<string, unknown>;
        }) => {
          writes.push(value);
          store.set(value.namespace + value.fingerprint, value);
        },
      } as unknown as EncryptedLlmCache;
    });
  const g = createGuidelineAnalysisPayload();
  const so = createFallbackSecondOpinionReport({
    executiveSummary: "Review of available records.",
    diagnosticCertaintyExplanation: "Evidence is limited.",
    diagnosticQuality: "Records incomplete.",
    treatmentAssessment: "Review the current plan.",
    alignmentWithStandards: "Review guidelines.",
    candidAssessment: "More information is needed.",
  });
  const pair = { sourceLanguage: "es" as const, targetLanguage: "en" as const };
  const translate = (env: Env) =>
    guideline({ ...pair, env, runId: "run", payload: g });
  await expect(translate(a)).rejects.toThrow("keyring unavailable");
  sdk.generate.mockResolvedValue({ text: JSON.stringify(g) });
  const first = await translate(a);
  expect(first).toMatchObject({
    cached: false,
    derivative: {
      source: { artifactId: "run" },
      languagePair: { source: "es", target: "en" },
    },
  });
  expect(await translate(a)).toMatchObject({
    cached: true,
    derivative: first?.derivative,
  });
  expect(await translate(b)).toMatchObject({ cached: false });
  sdk.generate.mockResolvedValue({ text: JSON.stringify(so) });
  const opts = { ...pair, env: b, reportId: "second", payload: so };
  const soFirst = await second(opts);
  expect(soFirst).toMatchObject({
    cached: false,
    derivative: { source: { artifactId: "second" } },
  });
  expect(await second(opts)).toMatchObject({
    cached: true,
    derivative: soFirst?.derivative,
  });
  expect(factory.mock.calls.map(([env]) => env)).toEqual([a, a, a, b, b, b]);
  expect(writes.map((w) => [w.namespace, w.metadata.model])).toEqual([
    ["support:translate:guideline-analysis:v1", "model-a"],
    ["support:translate:guideline-analysis:v1", "model-b"],
    ["support:translate:second-opinion:v1", "model-b"],
  ]);
});

async function seedSource(
  context: Awaited<ReturnType<typeof createTestContext>>,
  id: string,
) {
  const now = new Date();
  const patientId = "patient-" + id;
  await context.db.insert(user).values({
    id: patientId,
    name: "Owner",
    email: patientId + "@example.test",
    emailVerified: true,
    role: "patient",
    createdAt: now,
    updatedAt: now,
  });
  const snapshotId = "snapshot-" + id;
  await seedLineageSnapshot(context.db, {
    snapshotId,
    patientId,
    contextHash: id,
    at: now,
    summary: "Synthetic summary",
  });
  const source = {
    id,
    patientId,
    guidelineId: "fixture",
    contextHash: id,
    model: "fixture",
    generatedAt: now,
    createdAt: now,
    updatedAt: now,
  };
  await context.db
    .insert(guidelineAnalysisRuns)
    .values({ ...source, snapshotId, analysis: "{}" });
  await context.db
    .insert(secondOpinionReports)
    .values({ ...source, report: "{}" });
  return patientId;
}

it("erases both source namespaces and rejects late encrypted writes without touching the other patient", async () => {
  const context = await createTestContext({ seed: false });
  try {
    const patient = await seedSource(context, "source-a");
    await seedSource(context, "source-b");
    const cache = await EncryptedLlmCache.fromEnv(context.env);
    const inputs = ["guideline-analysis", "second-opinion"].flatMap((kind) =>
      ["source-a", "source-b"].map((artifactId) => ({
        namespace: `support:translate:${kind}:v1`,
        fingerprint: artifactId,
        response: "Synthetic translation",
        metadata: { artifactId },
        ttlSeconds: null,
      })),
    );
    // Old workers write null TTL on both create and upsert during rollout.
    for (const value of inputs) {
      await cache.write(value);
      await cache.write(value);
      const entry = await cache.read(value.namespace, value.fingerprint);
      expect(entry?.expiresAt).toBeInstanceOf(Date);
      expect(entry?.expiresAt?.getTime()).toBeLessThanOrEqual(
        Date.now() + 86_400_000,
      );
    }
    await context.db.delete(user).where(eq(user.id, patient));
    for (const value of inputs) {
      if (value.fingerprint === "source-a") {
        expect(await cache.read(value.namespace, value.fingerprint)).toBeNull();
        await expect(cache.write(value)).rejects.toThrow();
      } else {
        expect(
          await cache.read(value.namespace, value.fingerprint),
        ).toMatchObject({ response: "Synthetic translation" });
      }
    }
    expect(await context.db.select().from(llmCacheEntries)).toHaveLength(2);
  } finally {
    context.dispose();
  }
});

it("uses each request's encrypted D1 cache, retaining revision, TTL and key rotation semantics", async () => {
  const a = await createTestContext({ seed: false });
  const b = await createTestContext({ seed: false });
  try {
    await seedSource(a, "report");
    await seedSource(b, "report");
    const secondKey = "2:AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgI=";
    Object.assign(b.env, {
      LLM_CACHE_ENCRYPTION_KEYS: secondKey,
      LLM_CACHE_ACTIVE_KEY_VERSION: "2",
    });
    const payload = createGuidelineAnalysisPayload();
    const call = (env: Env, source = payload) =>
      guideline({
        env,
        runId: "report",
        payload: source,
        sourceLanguage: "es",
        targetLanguage: "en",
      });
    sdk.generate.mockResolvedValue({ text: JSON.stringify(payload) });
    const baseline = await call(a.env);
    expect(baseline?.cached).toBe(false);
    expect(await call(b.env)).toMatchObject({ cached: false });
    const [entry] = await a.db.select().from(llmCacheEntries);
    if (!entry) throw new Error("missing encrypted cache entry");
    expect(entry.expiresAt?.getTime()).toBe(
      entry.createdAt.getTime() + 86_400_000,
    );
    expect(entry.payload).not.toContain(payload.diagnosis.oneLineSummary);
    Object.assign(a.env, {
      LLM_CACHE_ENCRYPTION_KEYS:
        a.env.LLM_CACHE_ENCRYPTION_KEYS + "," + secondKey,
      LLM_CACHE_ACTIVE_KEY_VERSION: "2",
    });
    expect(await call(a.env)).toMatchObject({
      cached: true,
      derivative: baseline?.derivative,
    });
    const revision = {
      ...payload,
      diagnosis: { ...payload.diagnosis, oneLineSummary: "Changed source." },
    };
    const changed = await call(a.env, revision);
    expect(changed?.derivative.source.revisionHash).not.toBe(
      baseline?.derivative.source.revisionHash,
    );
    await a.db
      .update(llmCacheEntries)
      .set({ expiresAt: new Date(0) })
      .where(eq(llmCacheEntries.cacheKey, entry.cacheKey));
    expect(await call(a.env)).toMatchObject({ cached: false });
    await a.db
      .update(llmCacheEntries)
      .set({
        payload: JSON.stringify({
          ...JSON.parse(entry.payload),
          ciphertext: "corrupt",
        }),
      })
      .where(eq(llmCacheEntries.cacheKey, entry.cacheKey));
    await expect(call(a.env)).rejects.toThrow();
    expect(await call(b.env)).toMatchObject({ cached: true });
  } finally {
    a.dispose();
    b.dispose();
  }
});
