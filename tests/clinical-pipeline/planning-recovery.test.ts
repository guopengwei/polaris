import { runCaseRefreshReconciler } from "@workers/case-refresh/index";
import { admitReadyCaseRefreshItems } from "@workers/case-refresh/orchestrator";
import { findAnalysisRun } from "@workers/second-opinion/shared";
import { finalizeJobPayment } from "@workers/shared/payment";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getWorkloadDefinition } from "~/lib/case-refresh/workloads";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import {
  caseRefreshDependencies,
  caseRefreshes,
  caseRefreshItems,
  creditBalances,
  guidelineAnalysisRuns,
  guidelineJobs,
  jobPaymentRecords,
  llmJobs,
  patientAnalysisState,
  patientContextSnapshots,
  releaseContracts,
  releaseSets,
  user,
} from "~/lib/database/schema";
import { serializePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import { requestCaseRefresh } from "~/lib/services/case-refresh.server";
import { createTestContext } from "../utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
const runtime = globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env };
const now = new Date("2026-10-14T15:00:00Z");
const command = {
  patientId: "audit-patient",
  trigger: "document_change" as const,
  actorId: null,
  billingOwnerId: "audit-patient",
  idempotencyKey: "first-request",
};
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  runtime.__CLOUDFLARE_ENV__ = context.env;
  await context.db.insert(user).values({
    id: "audit-patient",
    name: "Synthetic fixture",
    email: "audit@example.invalid",
    emailVerified: true,
    role: "patient",
    preferredLanguage: "en",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(releaseSets).values({
    id: "audit-release",
    gitSha: "fixture",
    lockfileDigest: "fixture",
    migrationHighWaterMark: "0089",
    manifestDigest: "fixture",
    status: "active",
    createdAt: now,
    updatedAt: now,
  });
  for (const family of [
    "guideline_recommendation",
    "guideline_analysis",
    "second_opinion",
    "trial_candidate_assessment",
    "molecular_tumor_board",
  ] as const) {
    await context.db.insert(releaseContracts).values({
      id: `contract-${family}`,
      releaseSetId: "audit-release",
      reportFamily: family,
      model: "gemini-4-hydrogen",
      promptVersion: 2,
      schemaVersion: 2,
      policyVersion: "fixture",
      requiresPdf: family !== "guideline_recommendation",
      createdAt: now,
    });
  }
  await context.db.insert(patientContextSnapshots).values({
    id: "audit-snapshot",
    patientId: "audit-patient",
    snapshotLevel: "patient",
    inputHash: "audit-hash-0000000000000000",
    documentCount: 1,
    summary: "Synthetic fixture",
    metadata: serializePatientSnapshotMetadata({
      sourceInsights: [],
      condition: {
        label: "fixture",
        source: "profile",
        selectionRule: "explicit_profile",
        resolverVersion: 3,
        conditionFingerprint: "a".repeat(64),
        sourceDocumentIds: [],
        sourceJobIds: [],
      },
    }),
    generatedAt: now,
    lastAccessedAt: now,
    createdAt: now,
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  delete runtime.__CLOUDFLARE_ENV__;
  context.dispose();
});

it("repairs a pre-upgrade partial parent only when the authorized request supplies its family closure", async () => {
  await context.db.insert(caseRefreshes).values({
    id: "interrupted-refresh",
    patientId: command.patientId,
    trigger: command.trigger,
    actorKind: "system",
    billingOwnerId: command.billingOwnerId,
    snapshotId: "audit-snapshot",
    releaseSetId: "audit-release",
    policyVersion: "fixture",
    status: "planned",
    idempotencyKey: "audit-patient:first-request",
    createdAt: now,
    updatedAt: now,
  });
  await runCaseRefreshReconciler(context.env);
  expect(await context.db.select().from(caseRefreshItems)).toHaveLength(0);
  expect((await context.db.select().from(caseRefreshes))[0]?.reasonCode).toBe(
    "planning_command_missing",
  );
  await expect(
    requestCaseRefresh({
      ...command,
      idempotencyKey: "unrelated",
      requestedFamilies: ["trial_candidate_assessment"],
    }),
  ).rejects.toThrow("case_refresh_original_planning_command_required");
  await expect(requestCaseRefresh(command)).rejects.toThrow(
    "case_refresh_original_planning_command_required",
  );
  const receipt = await requestCaseRefresh({
    ...command,
    requestedFamilies: ["guideline_analysis"],
  });
  expect(receipt.itemCount).toBe(2);
  expect(await context.db.select().from(caseRefreshDependencies)).toHaveLength(
    1,
  );
  expect((await context.db.select().from(caseRefreshes))[0]).toMatchObject({
    planningRevision: 2,
    initializedRevision: 2,
  });
});

it("durably extends trials to second opinion and preserves payment identity through dispatch and duplicate requests", async () => {
  const first = await requestCaseRefresh({
    ...command,
    requestedFamilies: ["trial_candidate_assessment"],
  });
  const firstPayments = await context.db.select().from(jobPaymentRecords);
  const firstPayment = firstPayments[0];
  if (!firstPayment) throw new Error("payment fixture missing");
  await admitReadyCaseRefreshItems(context.env, first.refreshId);
  const second = await requestCaseRefresh({
    ...command,
    idempotencyKey: "larger",
    requestedFamilies: ["second_opinion"],
  });
  expect(second.refreshId).toBe(first.refreshId);
  expect(second.itemCount).toBe(4);
  expect(await context.db.select().from(caseRefreshDependencies)).toHaveLength(
    2,
  );
  expect(await context.db.select().from(jobPaymentRecords)).toHaveLength(4);
  expect(
    await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.id, firstPayment.id),
    }),
  ).toEqual(firstPayments[0]);
  const repeated = await requestCaseRefresh({
    ...command,
    idempotencyKey: "larger",
    requestedFamilies: ["second_opinion"],
  });
  expect(repeated).toEqual(second);
  await context.db
    .update(caseRefreshes)
    .set({ status: "completed" })
    .where(eq(caseRefreshes.id, first.refreshId));
  expect(
    (
      await requestCaseRefresh({
        ...command,
        idempotencyKey: "larger",
        requestedFamilies: ["second_opinion"],
      })
    ).refreshId,
  ).toBe(first.refreshId);
});

it("rejects new work with unknown sources before recording a plan or payment", async () => {
  await context.db.update(patientContextSnapshots).set({ metadata: null });
  await expect(
    requestCaseRefresh({ ...command, requestedFamilies: ["second_opinion"] }),
  ).rejects.toThrow("analysis_source_manifest_required");
  expect(await context.db.select().from(caseRefreshes)).toHaveLength(0);
  expect(await context.db.select().from(jobPaymentRecords)).toHaveLength(0);
});

it.each([true, false])(
  "dispatches the stored plan despite a later missing snapshot manifest (legacy %s)",
  async (legacy) => {
    const receipt = await requestCaseRefresh({
      ...command,
      requestedFamilies: ["trial_candidate_assessment"],
    });
    const refresh = await context.db.query.caseRefreshes.findFirst({
      where: eq(caseRefreshes.id, receipt.refreshId),
    });
    if (!refresh?.planningCommand) throw new Error("missing plan");
    if (legacy) {
      const plan = JSON.parse(refresh.planningCommand);
      delete plan.requests[0].command.analysisLineage;
      await context.db
        .update(caseRefreshes)
        .set({ planningCommand: JSON.stringify(plan) })
        .where(eq(caseRefreshes.id, refresh.id));
    }
    await context.db.update(patientContextSnapshots).set({ metadata: null });
    await expect(
      admitReadyCaseRefreshItems(context.env, receipt.refreshId),
    ).resolves.toMatchObject({ admitted: 1 });
    const job = await context.db.query.llmJobs.findFirst();
    expect(JSON.parse(job?.payload ?? "{}").analysisLineage).toEqual(
      legacy
        ? null
        : {
            patientId: command.patientId,
            contextHash: "audit-hash-0000000000000000",
            sources: [],
          },
    );
    expect(await context.db.select().from(jobPaymentRecords)).toHaveLength(1);
  },
);

it("merges overlapping concurrent requests and keeps review prerequisites blocking their children", async () => {
  await context.db.update(patientContextSnapshots).set({
    metadata: serializePatientSnapshotMetadata({ sourceInsights: [] }),
  });
  const receipts = await Promise.all([
    requestCaseRefresh({
      ...command,
      requestedFamilies: ["guideline_recommendation"],
    }),
    requestCaseRefresh({
      ...command,
      idempotencyKey: "complete",
      requestedFamilies: [
        "second_opinion",
        "trial_candidate_assessment",
        "molecular_tumor_board",
      ],
    }),
    requestCaseRefresh({
      ...command,
      idempotencyKey: "overlap",
      requestedFamilies: ["guideline_analysis"],
    }),
  ]);
  expect(new Set(receipts.map((receipt) => receipt.refreshId)).size).toBe(1);
  const items = await context.db.select().from(caseRefreshItems);
  expect(items).toHaveLength(5);
  expect(
    items
      .filter((item) => item.status === "blocked")
      .map((item) => item.workType)
      .sort(),
  ).toEqual(["guideline_analysis", "second_opinion"]);
  expect(
    items.find((item) => item.workType === "guideline_recommendation")?.status,
  ).toBe("review_required");
  expect(await context.db.select().from(jobPaymentRecords)).toHaveLength(5);
  expect(await context.db.select().from(caseRefreshDependencies)).toHaveLength(
    2,
  );
});

// Interrupt immediately after a successful durable statement, not before it.
function interruptAfterWrite(
  cut: number,
  observed: string[],
  afterWrite?: (query: string) => Promise<void>,
) {
  let writes = 0;
  const prepare = context.env.DB.prepare.bind(context.env.DB);
  return vi
    .spyOn(context.env.DB, "prepare")
    .mockImplementation((query: string) => {
      function wrap(statement: D1PreparedStatement): D1PreparedStatement {
        return new Proxy(statement, {
          get(target, property) {
            if (property === "bind")
              return (...values: unknown[]) => wrap(target.bind(...values));
            if (["run", "all", "raw"].includes(String(property)))
              return async (...args: unknown[]) => {
                const method = Reflect.get(target, property) as (
                  ...args: unknown[]
                ) => Promise<unknown>;
                const result = await method.apply(target, args);
                if (/^\s*(insert|update|delete)\b/i.test(query)) {
                  writes += 1;
                  observed.push(query);
                  await afterWrite?.(query);
                  if (writes === cut)
                    throw new Error("simulated_planning_interruption");
                }
                return result;
              };
            return Reflect.get(target, property);
          },
        });
      }
      return wrap(prepare(query));
    });
}

it("recovers every durable planning interruption through request retries and cron, retaining exact families, language and billing", async () => {
  const requested = ["second_opinion", "trial_candidate_assessment"] as const;
  const recommendationDispatch = vi
    .spyOn(getWorkloadDefinition("guideline_recommendation"), "dispatch")
    .mockResolvedValue({
      status: "review_required",
      reason: "guideline_selection_required",
    });
  const trialDispatch = vi
    .spyOn(getWorkloadDefinition("trial_candidate_assessment"), "dispatch")
    .mockResolvedValue({
      status: "review_required",
      reason: "guideline_selection_required",
    });
  const baseline: string[] = [];
  let spy = interruptAfterWrite(Number.MAX_SAFE_INTEGER, baseline);
  await requestCaseRefresh({ ...command, requestedFamilies: requested });
  spy.mockRestore();
  // Parent, all items, payments, payment links, projections, edges, receipt and enqueue state.
  expect(baseline.length).toBeGreaterThan(20);
  for (let cut = 1; cut <= baseline.length; cut += 1) {
    await context.db.delete(patientAnalysisState);
    await context.db.delete(caseRefreshes);
    await context.db.delete(jobPaymentRecords);
    const writes: string[] = [];
    spy = interruptAfterWrite(cut, writes);
    try {
      await requestCaseRefresh({ ...command, requestedFamilies: requested });
    } catch {
      /* durable cut */
    }
    spy.mockRestore();
    await context.db
      .update(user)
      .set({ preferredLanguage: "de" })
      .where(eq(user.id, command.patientId));
    const partial = (await context.db.select().from(caseRefreshes))[0];
    if (!partial) throw new Error("partial fixture missing");
    if (cut % 2) await runCaseRefreshReconciler(context.env);
    else await requestCaseRefresh({ ...command, requestedFamilies: requested });
    const refreshed = await context.db.query.caseRefreshes.findFirst({
      where: eq(caseRefreshes.id, partial.id),
    });
    expect(refreshed?.initializedRevision, `cut ${cut}`).toBe(
      refreshed?.planningRevision,
    );
    expect(refreshed?.language, `cut ${cut}`).toBe("en");
    const items = await context.db.select().from(caseRefreshItems);
    expect(items.map((item) => item.workType).sort(), `cut ${cut}`).toEqual([
      "guideline_analysis",
      "guideline_recommendation",
      "second_opinion",
      "trial_candidate_assessment",
    ]);
    expect(
      items.every((item) => item.initializedAt && item.paymentRecordId),
      `cut ${cut}`,
    ).toBe(true);
    expect(
      await context.db.select().from(caseRefreshDependencies),
      `cut ${cut}`,
    ).toHaveLength(2);
    expect(
      await context.db.select().from(patientAnalysisState),
      `cut ${cut}`,
    ).toHaveLength(4);
    expect(
      await context.db.select().from(jobPaymentRecords),
      `cut ${cut}`,
    ).toHaveLength(4);
    await context.db
      .update(user)
      .set({ preferredLanguage: "en" })
      .where(eq(user.id, command.patientId));
  }
  recommendationDispatch.mockRestore();
  trialDispatch.mockRestore();
});

it("consumes its exact guideline-analysis prerequisite despite newer competing results", async () => {
  await requestCaseRefresh({
    ...command,
    requestedFamilies: ["second_opinion"],
  });
  const item = await context.db.query.caseRefreshItems.findFirst({
    where: eq(caseRefreshItems.workType, "second_opinion"),
  });
  const dependency = await context.db.query.caseRefreshItems.findFirst({
    where: eq(caseRefreshItems.workType, "guideline_analysis"),
  });
  if (!item || !dependency) throw new Error("prerequisite fixture missing");
  for (const [id, language, guidelineId, promptVersion, generatedAt] of [
    ["correct-analysis", "en", "fixture-guideline", 2, now],
    [
      "newer-language",
      "de",
      "fixture-guideline",
      2,
      new Date(now.getTime() + 1000),
    ],
    [
      "newer-guideline",
      "en",
      "other-guideline",
      2,
      new Date(now.getTime() + 2000),
    ],
    [
      "newer-contract",
      "en",
      "fixture-guideline",
      3,
      new Date(now.getTime() + 3000),
    ],
  ] as const) {
    await context.db.insert(guidelineAnalysisRuns).values({
      id,
      patientId: command.patientId,
      guidelineId,
      snapshotId: "audit-snapshot",
      model: "gemini-4-hydrogen",
      contextHash: "audit-hash-0000000000000000",
      status: "completed",
      audience: "patient",
      language,
      promptVersion,
      schemaVersion: 2,
      analysis: "{}",
      pdfKey: `${id}.pdf`,
      generatedAt,
      createdAt: generatedAt,
      updatedAt: generatedAt,
    });
  }
  await context.db.insert(llmJobs).values({
    id: "analysis-job",
    worker: "guideline",
    jobType: "analysis",
    patientId: command.patientId,
    status: "completed",
    refreshItemId: dependency.id,
    releaseSetId: "audit-release",
    policyVersion: "fixture",
    promptVersion: 2,
    schemaVersion: 2,
    resultRef: "correct-analysis",
    availableAt: now,
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(guidelineJobs).values({
    id: "analysis-job",
    type: "analysis",
    patientId: command.patientId,
    guidelineId: "fixture-guideline",
    status: "completed",
    resultId: "correct-analysis",
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db
    .update(caseRefreshItems)
    .set({
      status: "completed",
      canonicalJobId: "analysis-job",
      resultArtifactId: "correct-analysis",
    })
    .where(eq(caseRefreshItems.id, dependency.id));
  const workload = {
    db: context.db,
    env: context.env,
    patientId: command.patientId,
    snapshotId: "audit-snapshot",
    snapshotHash: "audit-hash-0000000000000000",
    snapshotMetadata: serializePatientSnapshotMetadata({ sourceInsights: [] }),
    refreshItemId: item.id,
    requestedBy: null,
    billingOwnerId: command.billingOwnerId,
    releaseSetId: "audit-release",
    policyVersion: "fixture",
    language: "en" as const,
    contract: {
      model: "gemini-4-hydrogen",
      promptVersion: 2,
      schemaVersion: 2,
    },
  };
  expect(
    (await getWorkloadDefinition("second_opinion").dispatch(workload)).status,
  ).toBe("queued");
  const job = await context.db.query.guidelineJobs.findFirst({
    where: eq(guidelineJobs.type, "second-opinion"),
  });
  const payload = JSON.parse(job?.payload ?? "{}");
  expect(payload).toMatchObject({
    analysisRunId: "correct-analysis",
    analysisVersions: { promptVersion: 2, schemaVersion: 2 },
    snapshotId: "audit-snapshot",
    releaseSetId: "audit-release",
    policyVersion: "fixture",
  });
  expect(
    await findAnalysisRun({ env: context.env } as never, {
      analysisRunId: payload.analysisRunId,
      patientId: command.patientId,
      guidelineId: payload.guidelineId,
      contextHash: workload.snapshotHash,
      language: "en",
      versions: payload.analysisVersions,
    }),
  ).toMatchObject({ id: "correct-analysis" });
  await context.db
    .update(llmJobs)
    .set({ releaseSetId: null })
    .where(eq(llmJobs.id, "analysis-job"));
  await expect(
    getWorkloadDefinition("second_opinion").dispatch({
      ...workload,
      executionGeneration: 2,
    }),
  ).rejects.toThrow("case_refresh_prerequisite_identity_mismatch");
});

it("lets cron finish an interrupted initializer before admitting work, without late duplicate charges", async () => {
  let markPaused = () => {};
  const paused = new Promise<void>((resolve) => {
    markPaused = resolve;
  });
  let unblock = () => {};
  const blocked = new Promise<void>((resolve) => {
    unblock = resolve;
  });
  let intercepted = false;
  const spy = interruptAfterWrite(
    Number.MAX_SAFE_INTEGER,
    [],
    async (query) => {
      if (intercepted || !query.startsWith('insert into "case_refresh_items"'))
        return;
      intercepted = true;
      markPaused();
      await blocked;
    },
  );
  const pending = requestCaseRefresh({
    ...command,
    requestedFamilies: ["second_opinion", "trial_candidate_assessment"],
  });
  await paused;
  try {
    const parent = (await context.db.select().from(caseRefreshes))[0];
    expect(parent?.initializedRevision).toBe(0);
    expect(await context.db.select().from(llmJobs)).toHaveLength(0);
    await runCaseRefreshReconciler(context.env);
    expect(await context.db.select().from(llmJobs)).toHaveLength(2);
    const items = await context.db.select().from(caseRefreshItems);
    expect(
      items.every((item) => item.initializedAt && item.paymentRecordId),
    ).toBe(true);
  } finally {
    unblock();
  }
  expect((await pending).itemCount).toBe(4);
  spy.mockRestore();
  expect(await context.db.select().from(jobPaymentRecords)).toHaveLength(4);
  expect(await context.db.select().from(llmJobs)).toHaveLength(2);
});

it("charges only added work and keeps a running paid family intact when an extension cannot be funded", async () => {
  await context.db.insert(creditBalances).values({
    userId: command.patientId,
    balance: CREDITS_PER_ANALYSIS,
    freeTrialUsed: 999,
    createdAt: now,
    updatedAt: now,
  });
  const paid = {
    ...command,
    trigger: "user_request" as const,
    actorId: command.patientId,
  };
  const first = await requestCaseRefresh({
    ...paid,
    requestedFamilies: ["trial_candidate_assessment"],
  });
  await admitReadyCaseRefreshItems(context.env, first.refreshId);
  const original = await context.db.query.caseRefreshItems.findFirst({
    where: eq(caseRefreshItems.workType, "trial_candidate_assessment"),
  });
  if (!original?.paymentRecordId || !original.canonicalJobId)
    throw new Error("paid job missing");
  const payment = await context.db.query.jobPaymentRecords.findFirst({
    where: eq(jobPaymentRecords.id, original.paymentRecordId),
  });
  expect(payment?.paymentStatus).toBe("reserved");
  await expect(
    requestCaseRefresh({
      ...paid,
      idempotencyKey: "unfunded-extension",
      requestedFamilies: ["second_opinion"],
    }),
  ).rejects.toThrow();
  const preserved = await context.db.query.caseRefreshItems.findFirst({
    where: eq(caseRefreshItems.id, original.id),
  });
  expect(preserved).toMatchObject({
    status: "queued",
    canonicalJobId: original.canonicalJobId,
    paymentRecordId: original.paymentRecordId,
  });
  expect(
    await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.id, original.paymentRecordId),
    }),
  ).toEqual(payment);
  const newItems = (await context.db.select().from(caseRefreshItems)).filter(
    (item) => item.id !== original.id,
  );
  expect(newItems).toHaveLength(3);
  expect(newItems.every((item) => item.status === "canceled")).toBe(true);
  // Workers still settle the unchanged billing identity through the canonical job.
  await finalizeJobPayment(
    context.db,
    original.canonicalJobId,
    "trial_matcher",
    true,
  );
  expect(
    await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.id, original.paymentRecordId),
    }),
  ).toMatchObject({ jobId: original.id, paymentStatus: "charged" });
});
