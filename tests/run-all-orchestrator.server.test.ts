import { randomUUID } from "node:crypto";
import { finalizeJobPayment } from "@workers/shared/payment";
import { asc, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import {
  creditBalances,
  creditTransactions,
  documentEntities,
  documentInsights,
  documentProcessingJobs,
  documents,
  guidelineJobs,
  jobPaymentRecords,
  patientContextSnapshots,
  patientProfiles,
  patientSelfReports,
  runAllChildJobs,
  runAllRuns,
  trialMatchingJobs,
  user,
} from "~/lib/database/schema";
import { parsePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import {
  dispatchRunAllRun,
  getLatestRunAllPollingStatus,
  RUN_ALL_TOOL_ADAPTERS,
  reconcileRunAllRun,
  startProxyPatientRunAll,
} from "~/lib/services/run-all-orchestrator.server";
import { createTestContext } from "./utils/test-env";

type CapturedWorkerRequest = {
  url: string;
  body: Record<string, unknown>;
};

function createJobEchoService(
  requests: CapturedWorkerRequest[],
  fallbackJobId: string,
  onFetch?: (body: Record<string, unknown>) => Promise<void>,
): Fetcher {
  return {
    async fetch(input: string | Request, init?: RequestInit) {
      const request =
        input instanceof Request ? input : new Request(input, init);
      const body = (await request.json()) as Record<string, unknown>;
      requests.push({ url: request.url, body });
      await onFetch?.(body);

      return Response.json({
        jobId: typeof body.jobId === "string" ? body.jobId : fallbackJobId,
        queued: true,
        cached: false,
        contextHash: "ctx-worker",
      });
    },
    connect() {
      throw new Error("service stub connect not implemented");
    },
  } as unknown as Fetcher;
}

function createGuidelineResponseService(
  requests: CapturedWorkerRequest[],
  responder: (request: CapturedWorkerRequest) => Record<string, unknown>,
): Fetcher {
  return {
    async fetch(input: string | Request, init?: RequestInit) {
      const request =
        input instanceof Request ? input : new Request(input, init);
      const body = (await request.json()) as Record<string, unknown>;
      const captured = { url: request.url, body };
      requests.push(captured);
      return Response.json(responder(captured));
    },
    connect() {
      throw new Error("service stub connect not implemented");
    },
  } as unknown as Fetcher;
}

function createGuidelineReadRaceDbBinding(
  binding: Env["DB"],
  onGuidelineRead: () => Promise<void>,
): Env["DB"] {
  let injected = false;

  const maybeInjectAfterRead = async <T>(operation: () => Promise<T>) => {
    const result = await operation();
    if (!injected) {
      injected = true;
      await onGuidelineRead();
    }
    return result;
  };

  const wrapGuidelineStatement = (
    statement: ReturnType<Env["DB"]["prepare"]>,
  ): ReturnType<Env["DB"]["prepare"]> =>
    new Proxy(statement, {
      get(target, property, receiver) {
        const value = Reflect.get(target, property, receiver);
        if (typeof value !== "function") {
          return value;
        }

        if (property === "bind") {
          return (...args: unknown[]) =>
            wrapGuidelineStatement(value.apply(target, args));
        }

        if (
          property === "all" ||
          property === "first" ||
          property === "raw" ||
          property === "run"
        ) {
          return (...args: unknown[]) =>
            maybeInjectAfterRead(() => value.apply(target, args));
        }

        return value.bind(target);
      },
    });

  return new Proxy(binding, {
    get(target, property, receiver) {
      const value = Reflect.get(target, property, receiver);
      if (property !== "prepare" || typeof value !== "function") {
        return typeof value === "function" ? value.bind(target) : value;
      }

      return (query: string) => {
        const statement = value.call(target, query);
        if (!query.includes("guideline_jobs")) {
          return statement;
        }
        return wrapGuidelineStatement(statement);
      };
    },
  }) as Env["DB"];
}

describe("run-all orchestrator", () => {
  it("has an exhaustive adapter registry with explicit dependencies", () => {
    expect(Object.keys(RUN_ALL_TOOL_ADAPTERS).sort()).toEqual([
      "guidelineAnalysis",
      "guidelineRecommendation",
      "molecularTumorBoard",
      "secondOpinion",
      "trials",
    ]);
    expect(RUN_ALL_TOOL_ADAPTERS.guidelineAnalysis.dependencies).toEqual([
      "guidelineRecommendation",
    ]);
    expect(RUN_ALL_TOOL_ADAPTERS.secondOpinion.dependencies).toEqual([
      "guidelineAnalysis",
    ]);
  });

  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: unknown;
  };
  const originalFreeTrialCredits = process.env.FREE_TRIAL_CREDITS;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  afterAll(() => {
    if (originalFreeTrialCredits == null) {
      Reflect.deleteProperty(process.env, "FREE_TRIAL_CREDITS");
    } else {
      process.env.FREE_TRIAL_CREDITS = originalFreeTrialCredits;
    }
    delete runtime.__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    (
      context.env as Env & {
        RUN_ALL_ORCHESTRATION_V2?: string;
        RUN_ALL_ORCHESTRATION_V2_PERCENT?: string;
      }
    ).RUN_ALL_ORCHESTRATION_V2 = "false";
    Reflect.deleteProperty(
      context.env as Env & { RUN_ALL_ORCHESTRATION_V2_PERCENT?: string },
      "RUN_ALL_ORCHESTRATION_V2_PERCENT",
    );
    process.env.FREE_TRIAL_CREDITS = "200";
    context.queues.trialMatching.drain();
    context.queues.molecularTumorBoard.drain();
    await context.db.delete(runAllChildJobs).run();
    await context.db.delete(runAllRuns).run();
    await context.db.delete(jobPaymentRecords).run();
    await context.db.delete(creditTransactions).run();
    await context.db.delete(creditBalances).run();
    await context.db.delete(patientSelfReports).run();
    await context.db.delete(user).run();
  });

  it("creates parent run, child rows, and payment records before dispatch", async () => {
    const requests: CapturedWorkerRequest[] = [];
    let observedRowsBeforeDispatch = false;
    (
      context.env as Env & {
        GUIDELINE_SERVICE: Fetcher;
      }
    ).GUIDELINE_SERVICE = createJobEchoService(
      requests,
      "worker-generated-guideline",
      async () => {
        const runs = await context.db.select().from(runAllRuns);
        const children = await context.db.select().from(runAllChildJobs);
        const payments = await context.db.select().from(jobPaymentRecords);

        expect(runs).toHaveLength(1);
        expect(children).toHaveLength(4);
        expect(payments).toHaveLength(4);
        observedRowsBeforeDispatch = true;
      },
    );
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS * 4,
    });

    const result = await startProxyPatientRunAll(context.env, {
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      userRole: "caregiver_support",
      language: "en",
      sources: {
        pathologyReport: null,
        genomicsReport: null,
      },
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      throw new Error(`Expected run-all start success, got ${result.error}`);
    }
    expect(result.runId).toEqual(expect.any(String));
    expect(result.startedTools).toEqual(["guidelineRecommendation"]);
    expect(result.skippedTools).toEqual(["molecularTumorBoard"]);
    expect(observedRowsBeforeDispatch).toBe(true);
    expect(requests).toHaveLength(1);

    const run = await context.db.query.runAllRuns.findFirst({
      where: eq(runAllRuns.id, result.runId),
    });
    expect(run).toMatchObject({
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      audience: "caregiver",
      language: "en",
      status: "processing",
    });

    const children = await context.db.query.runAllChildJobs.findMany({
      orderBy: asc(runAllChildJobs.tool),
    });
    expect(children.map((child) => child.tool)).toEqual([
      "guidelineAnalysis",
      "guidelineRecommendation",
      "secondOpinion",
      "trials",
    ]);
    expect(children.every((child) => child.jobId.length > 0)).toBe(true);
    expect(children.every((child) => child.paymentRecordId)).toBe(true);

    const recommendation = children.find(
      (child) => child.tool === "guidelineRecommendation",
    );
    expect(recommendation).toMatchObject({
      status: "queued",
      serviceType: "guideline_recommendation",
      dependencyTool: null,
    });
    expect(requests[0]?.body.jobId).toBe(recommendation?.jobId);

    expect(
      children.find((child) => child.tool === "guidelineAnalysis"),
    ).toMatchObject({
      status: "blocked",
      dependencyTool: "guidelineRecommendation",
    });
    expect(children.find((child) => child.tool === "trials")).toMatchObject({
      status: "blocked",
      dependencyTool: "guidelineRecommendation",
    });
    expect(
      children.find((child) => child.tool === "secondOpinion"),
    ).toMatchObject({
      status: "blocked",
      dependencyTool: "guidelineAnalysis",
    });

    const payments = await context.db.query.jobPaymentRecords.findMany({
      orderBy: asc(jobPaymentRecords.jobId),
    });
    expect(payments).toHaveLength(4);
    expect(payments.map((payment) => payment.jobId).sort()).toEqual(
      children.map((child) => child.jobId).sort(),
    );
    expect(context.queues.trialMatching.drain()).toEqual([]);
    expect(context.queues.molecularTumorBoard.drain()).toEqual([]);
  });

  it("infers the immutable v2 condition from the patient snapshot when the profile condition is missing", async () => {
    const requests: CapturedWorkerRequest[] = [];
    const env = context.env as Env & {
      RUN_ALL_ORCHESTRATION_V2?: string;
      GUIDELINE_SERVICE: Fetcher;
    };
    const originalFlag = env.RUN_ALL_ORCHESTRATION_V2;
    env.GUIDELINE_SERVICE = createJobEchoService(
      requests,
      "worker-generated-guideline",
    );
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS * 3,
    });
    const now = new Date();
    const documentId = randomUUID();
    const processingJobId = randomUUID();

    await context.db.insert(documents).values({
      id: documentId,
      patientId,
      title: "Diagnosis record",
      documentType: "oncology_note",
      sourceType: "upload",
      storageKey: `documents/${documentId}.pdf`,
      checksum: randomUUID().replaceAll("-", ""),
      contentType: "application/pdf",
      sizeBytes: 1024,
      language: "en",
      status: "ready",
      priority: "standard",
      version: 1,
      uploadedBy: caregiverId,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentProcessingJobs).values({
      id: processingJobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "completed",
      priority: "standard",
      attempts: 1,
      maxAttempts: 3,
      traceId: randomUUID(),
      queuedAt: now,
      startedAt: now,
      completedAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentInsights).values({
      jobId: processingJobId,
      documentId,
      patientId,
      summary: "The oncology record identifies primary lung cancer.",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentEntities).values([
      {
        id: randomUUID(),
        documentId,
        patientId,
        jobId: processingJobId,
        entityType: "diagnosis",
        value: "Hypertension",
        createdAt: now,
        updatedAt: new Date(now.getTime() + 3_000),
      },
      {
        id: randomUUID(),
        documentId,
        patientId,
        jobId: processingJobId,
        entityType: "diagnosis",
        value: "Metastatic bone tumor",
        createdAt: now,
        updatedAt: new Date(now.getTime() + 2_000),
      },
      {
        id: randomUUID(),
        documentId,
        patientId,
        jobId: processingJobId,
        entityType: "diagnosis",
        value: "Bone secondary malignant tumor",
        createdAt: now,
        updatedAt: new Date(now.getTime() + 1_000),
      },
      {
        id: randomUUID(),
        documentId,
        patientId,
        jobId: processingJobId,
        entityType: "diagnosis",
        value: "肺癌",
        createdAt: now,
        updatedAt: now,
      },
    ]);

    env.RUN_ALL_ORCHESTRATION_V2 = "true";
    try {
      const result = await startProxyPatientRunAll(env, {
        patientId,
        requestedBy: caregiverId,
        billingUserId: caregiverId,
        userRole: "caregiver_support",
        language: "en",
        sources: {
          pathologyReport: null,
          genomicsReport: null,
        },
      });

      expect(result.success).toBe(true);
      if (!result.success) {
        throw new Error(`Expected run-all start success, got ${result.error}`);
      }
      const run = await context.db.query.runAllRuns.findFirst({
        where: eq(runAllRuns.id, result.runId),
      });
      expect(run).toMatchObject({
        orchestrationVersion: 2,
        conditionLabel: "肺癌",
        conditionKey: "肺癌",
      });
      expect(run?.patientSnapshotId).toEqual(expect.any(String));
      expect(run?.patientSnapshotHash).toEqual(expect.any(String));
      const snapshot = await context.db.query.patientContextSnapshots.findFirst(
        {
          where: eq(patientContextSnapshots.id, run?.patientSnapshotId ?? ""),
        },
      );
      expect(snapshot?.schemaVersion).toBe(3);
      expect(parsePatientSnapshotMetadata(snapshot?.metadata)).toMatchObject({
        schemaVersion: 3,
        condition: {
          label: "肺癌",
          source: "diagnosis_entity",
          selectionRule: "oncology_primary_diagnosis_v1",
          sourceDocumentId: documentId,
          sourceJobId: processingJobId,
        },
      });
    } finally {
      env.RUN_ALL_ORCHESTRATION_V2 = originalFlag;
    }
  });

  it("starts independent v2 tools when no supported condition can be resolved", async () => {
    const requests: CapturedWorkerRequest[] = [];
    const env = context.env as Env & {
      RUN_ALL_ORCHESTRATION_V2?: string;
      RUN_ALL_ORCHESTRATION_V2_PERCENT?: string;
      GUIDELINE_SERVICE: Fetcher;
    };
    env.RUN_ALL_ORCHESTRATION_V2 = "true";
    env.RUN_ALL_ORCHESTRATION_V2_PERCENT = "100";
    env.GUIDELINE_SERVICE = createGuidelineResponseService(
      requests,
      ({ body }) => ({
        jobId: body.jobId,
        queued: false,
        cached: true,
        outcome: "not_applicable",
        contextHash: body.patientSnapshotHash,
        result: {
          patientId: body.patientId,
          contextHash: body.patientSnapshotHash,
          recommendations: [],
        },
      }),
    );
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS * 3,
    });

    const started = await startProxyPatientRunAll(env, {
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      userRole: "caregiver_support",
      language: "en",
      sources: { pathologyReport: null, genomicsReport: null },
    });

    expect(started.success).toBe(true);
    if (!started.success) throw new Error(started.error);
    expect(requests).toHaveLength(1);

    const run = await context.db.query.runAllRuns.findFirst({
      where: eq(runAllRuns.id, started.runId),
    });
    expect(run).toMatchObject({
      orchestrationVersion: 2,
      conditionLabel: null,
    });
    expect(run?.conditionKey).toMatch(/^condition-[a-f0-9]{16}$/u);

    const children = await context.db.query.runAllChildJobs.findMany({
      where: eq(runAllChildJobs.runId, started.runId),
    });
    expect(
      children.find((child) => child.tool === "guidelineRecommendation"),
    ).toMatchObject({
      status: "skipped",
      lastError: "guideline_recommendation_not_applicable",
    });
    expect(children.find((child) => child.tool === "trials")).toMatchObject({
      status: "running",
      lastError: null,
    });
  });

  it("forces admin recovery runs onto the latest orchestration version", async () => {
    const requests: CapturedWorkerRequest[] = [];
    const env = context.env as Env & {
      RUN_ALL_ORCHESTRATION_V2?: string;
      RUN_ALL_ORCHESTRATION_V2_PERCENT?: string;
      GUIDELINE_SERVICE: Fetcher;
    };
    const originalFlag = env.RUN_ALL_ORCHESTRATION_V2;
    const originalPercent = env.RUN_ALL_ORCHESTRATION_V2_PERCENT;
    env.RUN_ALL_ORCHESTRATION_V2 = "false";
    env.RUN_ALL_ORCHESTRATION_V2_PERCENT = "0";
    env.GUIDELINE_SERVICE = createJobEchoService(
      requests,
      "worker-generated-guideline",
    );
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: 0,
    });

    try {
      const started = await startProxyPatientRunAll(env, {
        patientId,
        requestedBy: caregiverId,
        billingUserId: caregiverId,
        userRole: "admin",
        language: "en",
        sources: { pathologyReport: null, genomicsReport: null },
        recovery: { sourceArtifactId: "case-refresh-20260904" },
      });

      expect(started.success).toBe(true);
      if (!started.success) throw new Error(started.error);
      const run = await context.db.query.runAllRuns.findFirst({
        where: eq(runAllRuns.id, started.runId),
      });
      expect(run).toMatchObject({
        id: "rework:v3:run-all:case-refresh-20260904",
        orchestrationVersion: 2,
      });
      const payments = await context.db.query.jobPaymentRecords.findMany({
        where: eq(jobPaymentRecords.userId, caregiverId),
      });
      expect(payments).not.toHaveLength(0);
      expect(
        payments.every((payment) => payment.paymentStatus === "free_admin"),
      ).toBe(true);
    } finally {
      env.RUN_ALL_ORCHESTRATION_V2 = originalFlag;
      env.RUN_ALL_ORCHESTRATION_V2_PERCENT = originalPercent;
    }
  });

  it("returns tied conditions for caregiver selection before starting a v2 run", async () => {
    const requests: CapturedWorkerRequest[] = [];
    const env = context.env as Env & {
      RUN_ALL_ORCHESTRATION_V2?: string;
      GUIDELINE_SERVICE: Fetcher;
    };
    const originalFlag = env.RUN_ALL_ORCHESTRATION_V2;
    env.GUIDELINE_SERVICE = createJobEchoService(
      requests,
      "worker-generated-guideline",
    );
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS * 3,
    });
    const now = new Date();
    const documentId = randomUUID();
    const processingJobId = randomUUID();

    await context.db.insert(documents).values({
      id: documentId,
      patientId,
      title: "Ambiguous diagnosis record",
      documentType: "oncology_note",
      sourceType: "upload",
      storageKey: `documents/${documentId}.pdf`,
      checksum: randomUUID().replaceAll("-", ""),
      contentType: "application/pdf",
      sizeBytes: 1024,
      language: "en",
      status: "ready",
      priority: "standard",
      version: 1,
      uploadedBy: caregiverId,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentProcessingJobs).values({
      id: processingJobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "completed",
      priority: "standard",
      attempts: 1,
      maxAttempts: 3,
      traceId: randomUUID(),
      queuedAt: now,
      startedAt: now,
      completedAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentInsights).values({
      jobId: processingJobId,
      documentId,
      patientId,
      summary: "The record contains two candidate oncology diagnoses.",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentEntities).values([
      {
        id: randomUUID(),
        documentId,
        patientId,
        jobId: processingJobId,
        entityType: "diagnosis",
        value: "Lung cancer",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        documentId,
        patientId,
        jobId: processingJobId,
        entityType: "diagnosis",
        value: "Breast cancer",
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const unresolvedSnapshot = await ensureLatestSnapshot(
      context.db,
      patientId,
      { language: "en" },
    );
    expect(
      parsePatientSnapshotMetadata(unresolvedSnapshot?.metadata)?.condition,
    ).toBeUndefined();
    expect(
      parsePatientSnapshotMetadata(unresolvedSnapshot?.metadata)
        ?.conditionCandidates,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ label: "Lung cancer" }),
        expect.objectContaining({ label: "Breast cancer" }),
      ]),
    );

    env.RUN_ALL_ORCHESTRATION_V2 = "true";
    try {
      const ambiguous = await startProxyPatientRunAll(env, {
        patientId,
        requestedBy: caregiverId,
        billingUserId: caregiverId,
        userRole: "caregiver_support",
        language: "en",
        sources: {
          pathologyReport: null,
          genomicsReport: null,
        },
      });

      expect(ambiguous).toEqual({
        success: false,
        error: "primary_condition_ambiguous",
        patientSnapshotId: unresolvedSnapshot?.id,
        conditionCandidates: expect.arrayContaining([
          { label: "Lung cancer" },
          { label: "Breast cancer" },
        ]),
      });
      expect(requests).toEqual([]);

      const invalidSelection = await startProxyPatientRunAll(env, {
        patientId,
        requestedBy: caregiverId,
        billingUserId: caregiverId,
        userRole: "caregiver_support",
        language: "en",
        sources: {
          pathologyReport: null,
          genomicsReport: null,
        },
        primaryConditionSelection: {
          patientSnapshotId: unresolvedSnapshot?.id ?? "",
          label: "Unlisted diagnosis",
        },
      });
      expect(invalidSelection).toMatchObject({
        success: false,
        error: "primary_condition_ambiguous",
        patientSnapshotId: unresolvedSnapshot?.id,
      });
      expect(requests).toEqual([]);

      const result = await startProxyPatientRunAll(env, {
        patientId,
        requestedBy: caregiverId,
        billingUserId: caregiverId,
        userRole: "caregiver_support",
        language: "en",
        sources: {
          pathologyReport: null,
          genomicsReport: null,
        },
        primaryConditionSelection: {
          patientSnapshotId: unresolvedSnapshot?.id ?? "",
          label: "Breast cancer",
        },
      });

      expect(result.success).toBe(true);
      if (!result.success) {
        throw new Error(`Expected run-all start success, got ${result.error}`);
      }
      expect(requests).toHaveLength(1);

      const run = await context.db.query.runAllRuns.findFirst({
        where: eq(runAllRuns.id, result.runId),
      });
      expect(run).toMatchObject({
        orchestrationVersion: 2,
        patientSnapshotId: unresolvedSnapshot?.id,
        conditionLabel: "Breast cancer",
      });
      const snapshot = await context.db.query.patientContextSnapshots.findFirst(
        {
          where: eq(patientContextSnapshots.id, unresolvedSnapshot?.id ?? ""),
        },
      );
      expect(parsePatientSnapshotMetadata(snapshot?.metadata)).toMatchObject({
        condition: {
          label: "Breast cancer",
          source: "diagnosis_entity",
          selectionRule: "caregiver_selected_diagnosis_v1",
          selectedByUserId: caregiverId,
          selectedAt: expect.any(String),
          sourceDocumentId: documentId,
          sourceJobId: processingJobId,
        },
      });
    } finally {
      env.RUN_ALL_ORCHESTRATION_V2 = originalFlag;
    }
  });

  it("fails the parent and compensates when payment reservation fails", async () => {
    const requests: CapturedWorkerRequest[] = [];
    (
      context.env as Env & {
        GUIDELINE_SERVICE: Fetcher;
      }
    ).GUIDELINE_SERVICE = createJobEchoService(
      requests,
      "worker-generated-guideline",
    );
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS,
    });

    const result = await startProxyPatientRunAll(context.env, {
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      userRole: "caregiver_support",
      language: "en",
      sources: {
        pathologyReport: null,
        genomicsReport: null,
      },
    });

    expect(result).toEqual({
      success: false,
      error: "payment_required",
      creditBalance: CREDITS_PER_ANALYSIS,
      freeTrialRemaining: 0,
    });
    expect(requests).toEqual([]);
    const runs = await context.db.select().from(runAllRuns);
    expect(runs).toMatchObject([
      { status: "failed", lastError: "payment_required" },
    ]);
    const children = await context.db.select().from(runAllChildJobs);
    expect(children.length).toBeGreaterThan(0);
    expect(children.every((child) => child.status === "canceled")).toBe(true);
    const payments = await context.db.select().from(jobPaymentRecords);
    expect(payments.map((payment) => payment.paymentStatus).sort()).toEqual([
      "refunded",
      "reservation_failed",
    ]);
    const transactions = await context.db.select().from(creditTransactions);
    expect(transactions.map((entry) => entry.type).sort()).toEqual([
      "refund",
      "reservation",
    ]);
  });

  it("rolls back payment rows when an active run already exists", async () => {
    const requests: CapturedWorkerRequest[] = [];
    (
      context.env as Env & {
        GUIDELINE_SERVICE: Fetcher;
      }
    ).GUIDELINE_SERVICE = createJobEchoService(
      requests,
      "worker-generated-guideline",
    );
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS * 4,
    });
    const now = new Date();

    await context.db.insert(runAllRuns).values({
      id: randomUUID(),
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      audience: "caregiver",
      language: "en",
      status: "planning",
      createdAt: now,
      updatedAt: now,
    });

    const result = await startProxyPatientRunAll(context.env, {
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      userRole: "caregiver_support",
      language: "en",
      sources: {
        pathologyReport: null,
        genomicsReport: null,
      },
    });

    expect(result).toEqual({
      success: false,
      error: "active_run_exists",
    });
    expect(requests).toEqual([]);
    await expect(context.db.select().from(runAllRuns)).resolves.toHaveLength(1);
    await expect(context.db.select().from(runAllChildJobs)).resolves.toEqual(
      [],
    );
    await expect(context.db.select().from(jobPaymentRecords)).resolves.toEqual(
      [],
    );
    await expect(context.db.select().from(creditTransactions)).resolves.toEqual(
      [],
    );

    const balance = await context.db.query.creditBalances.findFirst({
      where: eq(creditBalances.userId, caregiverId),
    });
    expect(balance).toMatchObject({
      balance: CREDITS_PER_ANALYSIS * 4,
      reservedBalance: 0,
    });
  });

  it("keeps the parent failed when recommendation completes without a guideline", async () => {
    const requests: CapturedWorkerRequest[] = [];
    (
      context.env as Env & {
        GUIDELINE_SERVICE: Fetcher;
      }
    ).GUIDELINE_SERVICE = createJobEchoService(
      requests,
      "worker-generated-guideline",
    );
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS * 4,
    });
    const started = await startProxyPatientRunAll(context.env, {
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      userRole: "caregiver_support",
      language: "en",
      sources: {
        pathologyReport: null,
        genomicsReport: null,
      },
    });
    expect(started.success).toBe(true);
    if (!started.success) {
      throw new Error(`Expected run-all start success, got ${started.error}`);
    }

    const recommendation = await context.db.query.runAllChildJobs.findFirst({
      where: (table, { and: all, eq: equals }) =>
        all(
          equals(table.runId, started.runId),
          equals(table.tool, "guidelineRecommendation"),
        ),
    });
    if (!recommendation) {
      throw new Error("Expected recommendation child");
    }
    const now = new Date();
    await context.db.insert(guidelineJobs).values({
      id: recommendation.jobId,
      type: "recommendation",
      patientId,
      contextHash: "ctx-no-recommendations",
      language: "en",
      status: "completed",
      result: JSON.stringify({
        patientId,
        contextHash: "ctx-no-recommendations",
        recommendations: [],
      }),
      queuedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await dispatchRunAllRun(context.env, started.runId);

    const run = await context.db.query.runAllRuns.findFirst({
      where: eq(runAllRuns.id, started.runId),
    });
    expect(run).toMatchObject({
      status: "failed",
      lastError: "no_recommendations",
    });

    const children = await context.db.query.runAllChildJobs.findMany({
      where: eq(runAllChildJobs.runId, started.runId),
      orderBy: asc(runAllChildJobs.tool),
    });
    expect(
      children.map((child) => ({
        tool: child.tool,
        status: child.status,
        lastError: child.lastError,
      })),
    ).toEqual([
      {
        tool: "guidelineAnalysis",
        status: "skipped",
        lastError: "no_recommendations",
      },
      {
        tool: "guidelineRecommendation",
        status: "completed",
        lastError: null,
      },
      {
        tool: "secondOpinion",
        status: "skipped",
        lastError: "no_recommendations",
      },
      {
        tool: "trials",
        status: "skipped",
        lastError: "no_recommendations",
      },
    ]);

    const payments = await context.db.query.jobPaymentRecords.findMany();
    const paymentByChildId = new Map(
      children.map((child) => [
        child.id,
        payments.find((payment) => payment.id === child.paymentRecordId),
      ]),
    );
    for (const child of children) {
      expect(paymentByChildId.get(child.id)?.paymentStatus).toBe("refunded");
    }

    const balance = await context.db.query.creditBalances.findFirst({
      where: eq(creditBalances.userId, caregiverId),
    });
    expect(balance).toMatchObject({
      balance: CREDITS_PER_ANALYSIS * 4,
      reservedBalance: 0,
    });
  });

  it("preserves a no-recommendations reason from a terminal recommendation job", async () => {
    const requests: CapturedWorkerRequest[] = [];
    (
      context.env as Env & {
        GUIDELINE_SERVICE: Fetcher;
      }
    ).GUIDELINE_SERVICE = createJobEchoService(
      requests,
      "worker-generated-guideline",
    );
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS * 4,
    });
    const started = await startProxyPatientRunAll(context.env, {
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      userRole: "caregiver_support",
      language: "en",
      sources: {
        pathologyReport: null,
        genomicsReport: null,
      },
    });
    expect(started.success).toBe(true);
    if (!started.success) {
      throw new Error(`Expected run-all start success, got ${started.error}`);
    }

    const recommendation = await context.db.query.runAllChildJobs.findFirst({
      where: (table, { and: all, eq: equals }) =>
        all(
          equals(table.runId, started.runId),
          equals(table.tool, "guidelineRecommendation"),
        ),
    });
    if (!recommendation) {
      throw new Error("Expected recommendation child");
    }
    const now = new Date();
    await context.db.insert(guidelineJobs).values({
      id: recommendation.jobId,
      type: "recommendation",
      patientId,
      contextHash: "ctx-no-applicable-guideline",
      language: "en",
      status: "failed",
      lastError: "guideline_recommendation_not_applicable",
      queuedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await dispatchRunAllRun(context.env, started.runId);

    const run = await context.db.query.runAllRuns.findFirst({
      where: eq(runAllRuns.id, started.runId),
    });
    const payment = await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.id, recommendation.paymentRecordId ?? ""),
    });
    expect(run).toMatchObject({
      status: "failed",
      lastError: "no_recommendations",
    });
    expect(payment?.paymentStatus).toBe("refunded");
  });

  it("completes v2 with expected guideline skips while trials continue", async () => {
    const requests: CapturedWorkerRequest[] = [];
    const env = context.env as Env & {
      RUN_ALL_ORCHESTRATION_V2?: string;
      RUN_ALL_ORCHESTRATION_V2_PERCENT?: string;
      GUIDELINE_SERVICE: Fetcher;
    };
    env.RUN_ALL_ORCHESTRATION_V2 = "true";
    env.RUN_ALL_ORCHESTRATION_V2_PERCENT = "100";
    env.GUIDELINE_SERVICE = createGuidelineResponseService(
      requests,
      ({ body }) => ({
        jobId: body.jobId,
        queued: false,
        cached: true,
        outcome: "not_applicable",
        contextHash: "ctx-v2-empty",
        result: {
          patientId: body.patientId,
          contextHash: "ctx-v2-empty",
          recommendations: [],
        },
      }),
    );
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS * 3,
    });
    const now = new Date();
    await context.db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Rare unsupported malignancy",
      createdAt: now,
      updatedAt: now,
    });

    const started = await startProxyPatientRunAll(env, {
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      userRole: "caregiver_support",
      language: "en",
      sources: { pathologyReport: null, genomicsReport: null },
    });
    expect(started.success).toBe(true);
    if (!started.success) throw new Error(started.error);

    let children = await context.db.query.runAllChildJobs.findMany({
      where: eq(runAllChildJobs.runId, started.runId),
    });
    const trialChild = children.find((child) => child.tool === "trials");
    expect(trialChild?.status).toBe("running");
    await context.db
      .update(trialMatchingJobs)
      .set({
        status: "completed",
        completedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(trialMatchingJobs.id, trialChild?.jobId ?? ""));
    await finalizeJobPayment(
      context.db,
      trialChild?.jobId ?? "",
      "trial_matcher",
      true,
    );
    await dispatchRunAllRun(env, started.runId);

    const run = await context.db.query.runAllRuns.findFirst({
      where: eq(runAllRuns.id, started.runId),
    });
    children = await context.db.query.runAllChildJobs.findMany({
      where: eq(runAllChildJobs.runId, started.runId),
      orderBy: asc(runAllChildJobs.tool),
    });
    expect(run).toMatchObject({ status: "completed", lastError: null });
    expect(
      children.map((child) => ({
        tool: child.tool,
        status: child.status,
        code: child.sanitizedErrorCode,
      })),
    ).toEqual([
      {
        tool: "guidelineAnalysis",
        status: "skipped",
        code: "prerequisite_not_applicable",
      },
      {
        tool: "guidelineRecommendation",
        status: "skipped",
        code: "guideline_recommendation_not_applicable",
      },
      {
        tool: "secondOpinion",
        status: "skipped",
        code: "prerequisite_not_applicable",
      },
      { tool: "trials", status: "completed", code: null },
    ]);
    const payments = await context.db.query.jobPaymentRecords.findMany();
    expect(payments).toHaveLength(3);
    expect(
      payments.some((payment) => payment.paymentStatus === "reserved"),
    ).toBe(false);
    expect(
      payments.filter((payment) => payment.paymentStatus === "refunded"),
    ).toHaveLength(2);
    expect(
      payments.filter((payment) => payment.paymentStatus === "charged"),
    ).toHaveLength(1);
    expect(requests).toHaveLength(1);
  });

  it("uses cached recommendation results to resolve dependents instead of failing the run", async () => {
    const requests: CapturedWorkerRequest[] = [];
    const cachedJobId = randomUUID();
    (
      context.env as Env & {
        GUIDELINE_SERVICE: Fetcher;
      }
    ).GUIDELINE_SERVICE = createGuidelineResponseService(
      requests,
      ({ url, body }) => {
        if (url.includes("/v1/guidelines/jobs/recommend")) {
          return {
            jobId: cachedJobId,
            queued: false,
            cached: true,
            contextHash: "ctx-cached",
            result: {
              patientId: body.patientId,
              contextHash: "ctx-cached",
              recommendations: [
                {
                  guidelineId: "cached-guideline",
                  rationale: "Cached result",
                  confidence: 0.9,
                },
              ],
            },
          };
        }
        return {
          jobId: body.jobId,
          queued: true,
          cached: false,
          contextHash: "ctx-analysis",
        };
      },
    );
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS * 4,
    });
    const priorRunId = randomUUID();
    await context.db.insert(runAllRuns).values({
      id: priorRunId,
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      audience: "caregiver",
      language: "en",
      status: "completed",
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: new Date(),
    });
    await context.db.insert(runAllChildJobs).values({
      id: randomUUID(),
      runId: priorRunId,
      tool: "guidelineRecommendation",
      serviceType: "guideline_recommendation",
      jobId: cachedJobId,
      status: "completed",
      requiresPayment: false,
      creditsRequired: CREDITS_PER_ANALYSIS,
      dispatchAttempts: 1,
      maxDispatchAttempts: 5,
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: new Date(),
    });

    const started = await startProxyPatientRunAll(context.env, {
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      userRole: "caregiver_support",
      language: "en",
      sources: {
        pathologyReport: null,
        genomicsReport: null,
      },
    });
    expect(started.success).toBe(true);
    if (!started.success) {
      throw new Error(`Expected run-all start success, got ${started.error}`);
    }

    const run = await context.db.query.runAllRuns.findFirst({
      where: eq(runAllRuns.id, started.runId),
    });
    expect(run).toMatchObject({
      status: "processing",
      recommendedGuidelineId: "cached-guideline",
      lastError: null,
    });

    const children = await context.db.query.runAllChildJobs.findMany({
      where: eq(runAllChildJobs.runId, started.runId),
      orderBy: asc(runAllChildJobs.tool),
    });
    const recommendation = children.find(
      (child) => child.tool === "guidelineRecommendation",
    );
    const requestedRecommendationJobId = requests.find((request) =>
      request.url.includes("/v1/guidelines/jobs/recommend"),
    )?.body.jobId;
    expect(recommendation).toMatchObject({
      status: "completed",
      jobId: requestedRecommendationJobId,
    });
    const recommendationPayload = JSON.parse(recommendation?.payload ?? "{}");
    expect(recommendationPayload).toMatchObject({
      linkedJobId: cachedJobId,
    });
    expect(
      recommendationPayload.recommendationResult.recommendations[0].guidelineId,
    ).toBe("cached-guideline");
    expect(
      children.find((child) => child.tool === "secondOpinion"),
    ).toMatchObject({
      status: "blocked",
      dependencyTool: "guidelineAnalysis",
    });
    expect(
      children
        .filter(
          (child) =>
            child.tool === "guidelineAnalysis" || child.tool === "trials",
        )
        .every(
          (child) =>
            child.dependencyTool === null &&
            JSON.parse(child.payload ?? "{}").guidelineId ===
              "cached-guideline",
        ),
    ).toBe(true);

    const recommendationPayment =
      await context.db.query.jobPaymentRecords.findFirst({
        where: eq(jobPaymentRecords.id, recommendation?.paymentRecordId ?? ""),
      });
    expect(recommendationPayment?.paymentStatus).toBe("refunded");

    const balance = await context.db.query.creditBalances.findFirst({
      where: eq(creditBalances.userId, caregiverId),
    });
    expect(balance).toMatchObject({
      balance: CREDITS_PER_ANALYSIS,
      reservedBalance: CREDITS_PER_ANALYSIS * 3,
    });
  });

  it("links reused in-flight recommendation jobs and keeps the dependency active", async () => {
    const requests: CapturedWorkerRequest[] = [];
    const reusedJobId = randomUUID();
    (
      context.env as Env & {
        GUIDELINE_SERVICE: Fetcher;
      }
    ).GUIDELINE_SERVICE = createGuidelineResponseService(requests, () => ({
      jobId: reusedJobId,
      queued: false,
      cached: false,
      contextHash: "ctx-reused",
    }));
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS * 4,
    });

    const started = await startProxyPatientRunAll(context.env, {
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      userRole: "caregiver_support",
      language: "en",
      sources: {
        pathologyReport: null,
        genomicsReport: null,
      },
    });
    expect(started.success).toBe(true);
    if (!started.success) {
      throw new Error(`Expected run-all start success, got ${started.error}`);
    }

    const run = await context.db.query.runAllRuns.findFirst({
      where: eq(runAllRuns.id, started.runId),
    });
    expect(run?.status).toBe("processing");
    expect(run?.lastError).toBeNull();

    const recommendation = await context.db.query.runAllChildJobs.findFirst({
      where: (table, { and: all, eq: equals }) =>
        all(
          equals(table.runId, started.runId),
          equals(table.tool, "guidelineRecommendation"),
        ),
    });
    const requestedRecommendationJobId = requests.find((request) =>
      request.url.includes("/v1/guidelines/jobs/recommend"),
    )?.body.jobId;
    expect(recommendation).toMatchObject({
      status: "queued",
      jobId: requestedRecommendationJobId,
    });
    expect(JSON.parse(recommendation?.payload ?? "{}")).toMatchObject({
      linkedJobId: reusedJobId,
    });

    const blockedChildren = await context.db.query.runAllChildJobs.findMany({
      where: (table, { and: all, eq: equals }) =>
        all(
          equals(table.runId, started.runId),
          equals(table.dependencyTool, "guidelineRecommendation"),
        ),
    });
    expect(blockedChildren).toHaveLength(2);
    await expect(
      context.db.query.runAllChildJobs.findFirst({
        where: (table, { and: all, eq: equals }) =>
          all(
            equals(table.runId, started.runId),
            equals(table.tool, "secondOpinion"),
          ),
      }),
    ).resolves.toMatchObject({ dependencyTool: "guidelineAnalysis" });

    const recommendationPayment =
      await context.db.query.jobPaymentRecords.findFirst({
        where: eq(jobPaymentRecords.id, recommendation?.paymentRecordId ?? ""),
      });
    expect(recommendationPayment?.paymentStatus).toBe("refunded");

    const balance = await context.db.query.creditBalances.findFirst({
      where: eq(creditBalances.userId, caregiverId),
    });
    expect(balance).toMatchObject({
      balance: CREDITS_PER_ANALYSIS,
      reservedBalance: CREDITS_PER_ANALYSIS * 3,
    });
  });

  it("retries stale dispatching children whose lease has expired", async () => {
    const requests: CapturedWorkerRequest[] = [];
    (
      context.env as Env & {
        GUIDELINE_SERVICE: Fetcher;
      }
    ).GUIDELINE_SERVICE = createJobEchoService(
      requests,
      "worker-generated-guideline",
    );
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS * 4,
    });
    const started = await startProxyPatientRunAll(context.env, {
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      userRole: "caregiver_support",
      language: "en",
      sources: {
        pathologyReport: null,
        genomicsReport: null,
      },
    });
    expect(started.success).toBe(true);
    if (!started.success) {
      throw new Error(`Expected run-all start success, got ${started.error}`);
    }

    const recommendation = await context.db.query.runAllChildJobs.findFirst({
      where: (table, { and: all, eq: equals }) =>
        all(
          equals(table.runId, started.runId),
          equals(table.tool, "guidelineRecommendation"),
        ),
    });
    if (!recommendation) {
      throw new Error("Expected recommendation child");
    }

    await context.db
      .update(runAllChildJobs)
      .set({
        status: "dispatching",
        dispatchAttempts: 1,
        nextAttemptAt: new Date(0),
        dispatchedAt: null,
        updatedAt: new Date(0),
      })
      .where(eq(runAllChildJobs.id, recommendation.id));

    await dispatchRunAllRun(context.env, started.runId);

    expect(requests).toHaveLength(2);
    const retried = await context.db.query.runAllChildJobs.findFirst({
      where: eq(runAllChildJobs.id, recommendation.id),
    });
    expect(retried).toMatchObject({
      status: "queued",
      dispatchAttempts: 2,
      nextAttemptAt: null,
      lastError: null,
    });
  });

  it("does not overwrite a child completed while dispatch is still returning", async () => {
    const requests: CapturedWorkerRequest[] = [];
    const completedAt = new Date(Date.now() + 1_000);
    (
      context.env as Env & {
        GUIDELINE_SERVICE: Fetcher;
      }
    ).GUIDELINE_SERVICE = createJobEchoService(
      requests,
      "worker-generated-guideline",
      async (body) => {
        const jobId = String(body.jobId ?? "");
        await context.db
          .update(runAllChildJobs)
          .set({
            status: "completed",
            nextAttemptAt: null,
            completedAt,
            updatedAt: completedAt,
          })
          .where(eq(runAllChildJobs.jobId, jobId));
      },
    );
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS * 4,
    });

    const started = await startProxyPatientRunAll(context.env, {
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      userRole: "caregiver_support",
      language: "en",
      sources: {
        pathologyReport: null,
        genomicsReport: null,
      },
    });

    expect(started.success).toBe(true);
    if (!started.success) {
      throw new Error(`Expected run-all start success, got ${started.error}`);
    }

    const recommendation = await context.db.query.runAllChildJobs.findFirst({
      where: (table, { and: all, eq: equals }) =>
        all(
          equals(table.runId, started.runId),
          equals(table.tool, "guidelineRecommendation"),
        ),
    });
    expect(requests).toHaveLength(1);
    expect(recommendation).toMatchObject({
      status: "completed",
    });
    expect(recommendation?.completedAt).toBeInstanceOf(Date);
  });

  it("marks same-job cached guideline analysis retries completed without refunding", async () => {
    const requests: CapturedWorkerRequest[] = [];
    (
      context.env as Env & {
        GUIDELINE_SERVICE: Fetcher;
      }
    ).GUIDELINE_SERVICE = createJobEchoService(
      requests,
      "worker-generated-guideline",
    );
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS * 4,
    });
    const started = await startProxyPatientRunAll(context.env, {
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      userRole: "caregiver_support",
      language: "en",
      sources: {
        pathologyReport: null,
        genomicsReport: null,
      },
    });
    expect(started.success).toBe(true);
    if (!started.success) {
      throw new Error(`Expected run-all start success, got ${started.error}`);
    }

    const recommendation = await context.db.query.runAllChildJobs.findFirst({
      where: (table, { and: all, eq: equals }) =>
        all(
          equals(table.runId, started.runId),
          equals(table.tool, "guidelineRecommendation"),
        ),
    });
    const analysis = await context.db.query.runAllChildJobs.findFirst({
      where: (table, { and: all, eq: equals }) =>
        all(
          equals(table.runId, started.runId),
          equals(table.tool, "guidelineAnalysis"),
        ),
    });
    if (!recommendation || !analysis) {
      throw new Error("Expected recommendation and analysis children");
    }

    const now = new Date();
    await context.db.insert(guidelineJobs).values({
      id: recommendation.jobId,
      type: "recommendation",
      patientId,
      contextHash: "ctx-recommendation",
      language: "en",
      status: "completed",
      result: JSON.stringify({
        patientId,
        contextHash: "ctx-recommendation",
        recommendations: [
          {
            guidelineId: "analysis-guideline",
            rationale: "Use this",
            confidence: 0.9,
          },
        ],
      }),
      queuedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    (
      context.env as Env & {
        GUIDELINE_SERVICE: Fetcher;
      }
    ).GUIDELINE_SERVICE = createGuidelineResponseService(
      requests,
      ({ url, body }) => {
        if (url.includes("/v1/guidelines/jobs/analyze")) {
          return {
            jobId: body.jobId,
            queued: false,
            cached: true,
            contextHash: "ctx-analysis",
            result: { summary: "Already completed" },
          };
        }
        return {
          jobId: body.jobId,
          queued: true,
          cached: false,
          contextHash: "ctx-recommendation",
        };
      },
    );

    await dispatchRunAllRun(context.env, started.runId);

    const updatedAnalysis = await context.db.query.runAllChildJobs.findFirst({
      where: eq(runAllChildJobs.id, analysis.id),
    });
    expect(updatedAnalysis).toMatchObject({
      status: "completed",
      jobId: analysis.jobId,
      lastError: null,
    });
    const analysisPayment = await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.id, analysis.paymentRecordId ?? ""),
    });
    expect(analysisPayment?.paymentStatus).toBe("reserved");
  });

  it("skips and refunds cached second-opinion responses with no job id", async () => {
    const guidelineRequests: CapturedWorkerRequest[] = [];
    const secondOpinionRequests: CapturedWorkerRequest[] = [];
    (
      context.env as Env & {
        GUIDELINE_SERVICE: Fetcher;
      }
    ).GUIDELINE_SERVICE = createJobEchoService(
      guidelineRequests,
      "worker-generated-guideline",
    );
    (
      context.env as Env & {
        SECOND_OPINION_SERVICE: Fetcher;
      }
    ).SECOND_OPINION_SERVICE = createGuidelineResponseService(
      secondOpinionRequests,
      () => ({
        jobId: null,
        queued: false,
        cached: true,
        contextHash: "ctx-second-opinion",
      }),
    );
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS * 4,
    });
    const started = await startProxyPatientRunAll(context.env, {
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      userRole: "caregiver_support",
      language: "en",
      sources: {
        pathologyReport: null,
        genomicsReport: null,
      },
    });
    expect(started.success).toBe(true);
    if (!started.success) {
      throw new Error(`Expected run-all start success, got ${started.error}`);
    }

    const recommendation = await context.db.query.runAllChildJobs.findFirst({
      where: (table, { and: all, eq: equals }) =>
        all(
          equals(table.runId, started.runId),
          equals(table.tool, "guidelineRecommendation"),
        ),
    });
    const secondOpinion = await context.db.query.runAllChildJobs.findFirst({
      where: (table, { and: all, eq: equals }) =>
        all(
          equals(table.runId, started.runId),
          equals(table.tool, "secondOpinion"),
        ),
    });
    if (!recommendation || !secondOpinion) {
      throw new Error("Expected recommendation and second-opinion children");
    }

    const now = new Date();
    await context.db.insert(guidelineJobs).values({
      id: recommendation.jobId,
      type: "recommendation",
      patientId,
      contextHash: "ctx-recommendation",
      language: "en",
      status: "completed",
      result: JSON.stringify({
        patientId,
        contextHash: "ctx-recommendation",
        recommendations: [
          {
            guidelineId: "second-opinion-guideline",
            rationale: "Use this",
            confidence: 0.9,
          },
        ],
      }),
      queuedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await dispatchRunAllRun(context.env, started.runId);

    const analysis = await context.db.query.runAllChildJobs.findFirst({
      where: (table, { and: all, eq: equals }) =>
        all(
          equals(table.runId, started.runId),
          equals(table.tool, "guidelineAnalysis"),
        ),
    });
    if (!analysis) throw new Error("Expected guideline-analysis child");
    await context.db.insert(guidelineJobs).values({
      id: analysis.jobId,
      type: "analysis",
      patientId,
      guidelineId: "second-opinion-guideline",
      contextHash: "ctx-analysis",
      language: "en",
      promptVersion: 2,
      schemaVersion: 2,
      status: "completed",
      resultId: "analysis-run-pinned",
      queuedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await dispatchRunAllRun(context.env, started.runId);

    expect(secondOpinionRequests).toHaveLength(1);
    expect(secondOpinionRequests[0]?.body.analysisRunId).toBe(
      "analysis-run-pinned",
    );
    const updatedSecondOpinion =
      await context.db.query.runAllChildJobs.findFirst({
        where: eq(runAllChildJobs.id, secondOpinion.id),
      });
    expect(updatedSecondOpinion).toMatchObject({
      status: "skipped",
      jobId: secondOpinion.jobId,
      lastError: "cached_result_reused",
    });
    const secondOpinionPayment =
      await context.db.query.jobPaymentRecords.findFirst({
        where: eq(jobPaymentRecords.id, secondOpinion.paymentRecordId ?? ""),
      });
    expect(secondOpinionPayment?.paymentStatus).toBe("refunded");
  });

  it("marks all-skipped runs completed during reconciliation", async () => {
    const now = new Date();
    const patientId = randomUUID();
    const runId = randomUUID();

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Run All Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(runAllRuns).values({
      id: runId,
      patientId,
      requestedBy: patientId,
      billingUserId: patientId,
      audience: "caregiver",
      language: "en",
      status: "processing",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(runAllChildJobs).values([
      {
        id: randomUUID(),
        runId,
        tool: "guidelineRecommendation",
        serviceType: "guideline_recommendation",
        jobId: randomUUID(),
        status: "skipped",
        requiresPayment: false,
        creditsRequired: 9,
        dispatchAttempts: 0,
        maxDispatchAttempts: 5,
        lastError: "cached_result_reused",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        runId,
        tool: "guidelineAnalysis",
        serviceType: "guideline_analysis",
        jobId: randomUUID(),
        status: "skipped",
        requiresPayment: false,
        creditsRequired: 9,
        dispatchAttempts: 0,
        maxDispatchAttempts: 5,
        lastError: "cached_result_reused",
        createdAt: now,
        updatedAt: now,
      },
    ]);

    await reconcileRunAllRun(runId);

    const run = await context.db.query.runAllRuns.findFirst({
      where: eq(runAllRuns.id, runId),
    });
    expect(run).toMatchObject({
      status: "completed",
    });
    expect(run?.completedAt).toBeInstanceOf(Date);
  });

  it("reconciles completed underlying jobs before returning polling status", async () => {
    const now = new Date();
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS,
    });
    const runId = randomUUID();
    const childId = randomUUID();
    const jobId = randomUUID();
    await context.db.insert(runAllRuns).values({
      id: runId,
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      audience: "caregiver",
      language: "en",
      status: "processing",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(runAllChildJobs).values({
      id: childId,
      runId,
      tool: "secondOpinion",
      serviceType: "second_opinion",
      jobId,
      status: "queued",
      requiresPayment: false,
      creditsRequired: CREDITS_PER_ANALYSIS,
      dispatchAttempts: 1,
      maxDispatchAttempts: 5,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(guidelineJobs).values({
      id: jobId,
      type: "second-opinion",
      patientId,
      guidelineId: "Breast Cancer",
      contextHash: "polling-context",
      questionHash: "default",
      language: "en",
      status: "completed",
      result: JSON.stringify({ reportId: "report-1" }),
      queuedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const run = await getLatestRunAllPollingStatus(patientId, context.env);

    expect(run?.status).toBe("completed");
    await expect(
      context.db.query.runAllChildJobs.findFirst({
        where: eq(runAllChildJobs.id, childId),
      }),
    ).resolves.toMatchObject({ status: "completed" });
  });

  it("does not overwrite a child that fails while reconciliation is reading the underlying job", async () => {
    const now = new Date();
    const raceAt = new Date(now.getTime() + 1_000);
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS * 4,
    });
    const runId = randomUUID();
    const childId = randomUUID();
    const jobId = randomUUID();
    const paymentRecordId = randomUUID();

    await context.db.insert(runAllRuns).values({
      id: runId,
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      audience: "caregiver",
      language: "en",
      status: "processing",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(jobPaymentRecords).values({
      id: paymentRecordId,
      userId: caregiverId,
      serviceType: "guideline_recommendation",
      jobId,
      paymentStatus: "reserved",
      creditsCharged: CREDITS_PER_ANALYSIS,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(runAllChildJobs).values({
      id: childId,
      runId,
      tool: "guidelineRecommendation",
      serviceType: "guideline_recommendation",
      jobId,
      status: "queued",
      requiresPayment: true,
      paymentRecordId,
      creditsRequired: CREDITS_PER_ANALYSIS,
      payload: JSON.stringify({
        patientId,
        language: "en",
        userRole: "caregiver_support",
      }),
      dispatchAttempts: 1,
      maxDispatchAttempts: 5,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(guidelineJobs).values({
      id: jobId,
      type: "recommendation",
      patientId,
      contextHash: "ctx-recommendation",
      language: "en",
      status: "completed",
      result: JSON.stringify({
        patientId,
        contextHash: "ctx-recommendation",
        recommendations: [],
      }),
      queuedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    runtime.__CLOUDFLARE_ENV__ = {
      ...context.env,
      DB: createGuidelineReadRaceDbBinding(context.env.DB, async () => {
        await context.db
          .update(jobPaymentRecords)
          .set({
            paymentStatus: "refunded",
            updatedAt: raceAt,
          })
          .where(eq(jobPaymentRecords.id, paymentRecordId));
        await context.db
          .update(runAllChildJobs)
          .set({
            status: "failed",
            lastError: "concurrent_failure",
            completedAt: raceAt,
            updatedAt: raceAt,
          })
          .where(eq(runAllChildJobs.id, childId));
      }),
    };

    try {
      await reconcileRunAllRun(runId);
    } finally {
      runtime.__CLOUDFLARE_ENV__ = context.env;
    }

    const child = await context.db.query.runAllChildJobs.findFirst({
      where: eq(runAllChildJobs.id, childId),
    });
    const payment = await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.id, paymentRecordId),
    });

    expect(child).toMatchObject({
      status: "failed",
      lastError: "concurrent_failure",
    });
    expect(payment?.paymentStatus).toBe("refunded");
  });

  it("retries refunds for terminal failed children with refundable payment records", async () => {
    const now = new Date();
    const { caregiverId, patientId } = await seedPaidProxyPatientWithContext({
      credits: CREDITS_PER_ANALYSIS * 4,
    });
    const runId = randomUUID();
    const childId = randomUUID();
    const jobId = randomUUID();
    const paymentRecordId = randomUUID();

    await context.db.insert(runAllRuns).values({
      id: runId,
      patientId,
      requestedBy: caregiverId,
      billingUserId: caregiverId,
      audience: "caregiver",
      language: "en",
      status: "processing",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(jobPaymentRecords).values({
      id: paymentRecordId,
      userId: caregiverId,
      serviceType: "guideline_recommendation",
      jobId,
      paymentStatus: "reserved",
      creditsCharged: CREDITS_PER_ANALYSIS,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(runAllChildJobs).values({
      id: childId,
      runId,
      tool: "guidelineRecommendation",
      serviceType: "guideline_recommendation",
      jobId,
      status: "failed",
      requiresPayment: true,
      paymentRecordId,
      creditsRequired: CREDITS_PER_ANALYSIS,
      dispatchAttempts: 1,
      maxDispatchAttempts: 5,
      lastError: "previous_refund_write_failed",
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await reconcileRunAllRun(runId);

    const child = await context.db.query.runAllChildJobs.findFirst({
      where: eq(runAllChildJobs.id, childId),
    });
    const payment = await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.id, paymentRecordId),
    });

    expect(child).toMatchObject({
      status: "failed",
      lastError: "previous_refund_write_failed",
    });
    expect(payment?.paymentStatus).toBe("refunded");
  });

  it("persists a run-all parent and child row", async () => {
    const now = new Date();
    const patientId = randomUUID();
    const runId = randomUUID();
    const childId = randomUUID();
    const jobId = randomUUID();

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Run All Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(runAllRuns).values({
      id: runId,
      patientId,
      requestedBy: patientId,
      billingUserId: patientId,
      audience: "caregiver",
      language: "en",
      status: "planning",
      traceId: "trace-1",
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(runAllChildJobs).values({
      id: childId,
      runId,
      tool: "guidelineRecommendation",
      serviceType: "guideline_recommendation",
      jobId,
      status: "planned",
      requiresPayment: true,
      creditsRequired: 9,
      dispatchAttempts: 0,
      maxDispatchAttempts: 5,
      createdAt: now,
      updatedAt: now,
    });

    const run = await context.db.query.runAllRuns.findFirst({
      where: (table, { eq }) => eq(table.id, runId),
    });
    const child = await context.db.query.runAllChildJobs.findFirst({
      where: (table, { eq }) => eq(table.id, childId),
    });

    expect(run?.status).toBe("planning");
    expect(child?.jobId).toBe(jobId);
  });

  it("resumes payment planning before dispatching a persisted child", async () => {
    const requests: CapturedWorkerRequest[] = [];
    (
      context.env as Env & {
        GUIDELINE_SERVICE: Fetcher;
      }
    ).GUIDELINE_SERVICE = createJobEchoService(requests, "worker-job");
    const now = new Date();
    const patientId = randomUUID();
    const runId = randomUUID();
    const childId = randomUUID();
    const jobId = randomUUID();
    const paymentRecordId = randomUUID();

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Run All Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(runAllRuns).values({
      id: runId,
      patientId,
      requestedBy: patientId,
      billingUserId: patientId,
      audience: "caregiver",
      language: "en",
      status: "planning",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(runAllChildJobs).values({
      id: childId,
      runId,
      tool: "guidelineRecommendation",
      serviceType: "guideline_recommendation",
      jobId,
      status: "planned",
      requiresPayment: true,
      paymentRecordId: null,
      creditsRequired: CREDITS_PER_ANALYSIS,
      payload: JSON.stringify({
        patientId,
        language: "en",
        userRole: "patient",
        plannedPaymentRecordId: paymentRecordId,
      }),
      dispatchAttempts: 0,
      maxDispatchAttempts: 5,
      createdAt: now,
      updatedAt: now,
    });

    await dispatchRunAllRun(context.env, runId);

    const child = await context.db.query.runAllChildJobs.findFirst({
      where: eq(runAllChildJobs.id, childId),
    });
    const payment = await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.id, paymentRecordId),
    });
    expect(payment?.paymentStatus).toBe("free_trial");
    expect(child?.paymentRecordId).toBe(paymentRecordId);
    expect(requests).toHaveLength(1);
  });

  it("rejects duplicate active run-all rows for one patient", async () => {
    const now = new Date();
    const patientId = randomUUID();

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Run All Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(runAllRuns).values({
      id: randomUUID(),
      patientId,
      requestedBy: patientId,
      billingUserId: patientId,
      audience: "caregiver",
      language: "en",
      status: "planning",
      createdAt: now,
      updatedAt: now,
    });

    let duplicateError: unknown;
    try {
      await context.db
        .insert(runAllRuns)
        .values({
          id: randomUUID(),
          patientId,
          requestedBy: patientId,
          billingUserId: patientId,
          audience: "caregiver",
          language: "en",
          status: "processing",
          createdAt: now,
          updatedAt: now,
        })
        .run();
    } catch (error) {
      duplicateError = error;
    }

    expect(duplicateError).toBeInstanceOf(Error);
    expect(String((duplicateError as { cause?: unknown }).cause)).toMatch(
      /UNIQUE constraint failed/i,
    );
  });

  async function seedPaidProxyPatientWithContext(input: { credits: number }) {
    const now = new Date();
    const caregiverId = randomUUID();
    const patientId = randomUUID();

    await context.db.insert(user).values([
      {
        id: caregiverId,
        email: `${caregiverId}@example.com`,
        name: "Run All Caregiver",
        emailVerified: true,
        image: null,
        role: "caregiver_support",
        preferredLanguage: "en",
        isProxy: false,
        proxyOwnerId: null,
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: patientId,
        email: `${patientId}@example.com`,
        name: "Run All Proxy Patient",
        emailVerified: true,
        image: null,
        role: "patient",
        preferredLanguage: "en",
        isProxy: true,
        proxyOwnerId: caregiverId,
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    await context.db.insert(patientSelfReports).values({
      id: randomUUID(),
      patientId,
      category: "symptom",
      symptom: "Fatigue",
      severity: "Moderate",
      recordedAt: now.toISOString(),
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(creditBalances).values({
      userId: caregiverId,
      balance: input.credits,
      reservedBalance: 0,
      lifetimePurchased: input.credits,
      lifetimeUsed: 0,
      freeTrialUsed: 200,
      createdAt: now,
      updatedAt: now,
    });

    return { caregiverId, patientId };
  }
});
