import { randomUUID } from "node:crypto";
import { assertLlmJobQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  aiTasks,
  documentInsights,
  documentProcessingJobs,
  documents,
  jobPaymentRecords,
  llmJobs,
  molecularTumorBoardReports,
  patientContextSnapshots,
  user,
} from "~/lib/database/schema";
import {
  isMolecularTumorBoardReleaseApproved,
  MOLECULAR_TUMOR_BOARD_RELEASE_NOT_APPROVED_CODE,
  MOLECULAR_TUMOR_BOARD_RELEASE_NOT_APPROVED_MESSAGE,
} from "~/lib/services/molecular-tumor-board-release";
import { recoverInterruptedMtbStarts } from "~/lib/services/molecular-tumor-board-start.server";

import { createTestContext } from "./utils/test-env";

describe("molecular tumor board service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let getTumorBoardSources: typeof import("~/lib/services/molecular-tumor-board.server").getTumorBoardSources;
  let startMolecularTumorBoardTask: typeof import("~/lib/services/molecular-tumor-board.server").startMolecularTumorBoardTask;

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = await import("~/lib/services/molecular-tumor-board.server");
    getTumorBoardSources = module.getTumorBoardSources;
    startMolecularTumorBoardTask = module.startMolecularTumorBoardTask;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    const { db } = context;
    await db.delete(jobPaymentRecords).run();
    await db.delete(molecularTumorBoardReports).run();
    await db.delete(aiTasks).run();
    await db.delete(llmJobs).run();
    await db.delete(documentInsights).run();
    await db.delete(documentProcessingJobs).run();
    await db.delete(documents).run();
    context.queues.molecularTumorBoard.drain();
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_MTB?: string }
    ).LLM_JOB_RUNTIME_V2_MTB = "false";
    context.env.MOLECULAR_TUMOR_BOARD_RELEASE_APPROVED = "true";
  });

  async function seedPatient() {
    const { db } = context;
    const patientId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Tumor Board Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    return patientId;
  }

  async function seedCaregiver() {
    const { db } = context;
    const caregiverId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: caregiverId,
      email: `${caregiverId}@example.com`,
      name: "Tumor Board Caregiver",
      emailVerified: true,
      image: null,
      role: "caregiver_support",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    return caregiverId;
  }

  async function seedDocuments(
    patientId: string,
    {
      artifactBacked = false,
      seedKey = "",
    }: { artifactBacked?: boolean; seedKey?: string } = {},
  ) {
    const { db } = context;
    const now = new Date();

    const pathologyId = randomUUID();
    await db.insert(documents).values({
      id: pathologyId,
      patientId,
      title: "Pathology Report",
      documentType: "Pathology",
      status: "ready",
      storageKey: `pathology-key${seedKey}`,
      checksum: `checksum-1${seedKey}`,
      contentType: "application/pdf",
      sizeBytes: 1024,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const pathologyJobId = randomUUID();
    await db.insert(documentProcessingJobs).values({
      id: pathologyJobId,
      documentId: pathologyId,
      patientId,
      jobType: "ingestion",
      status: "completed",
      queuedAt: now,
      updatedAt: now,
    });

    const pathologyMarkdownStorageKey = `insights/${patientId}/${pathologyId}/${pathologyJobId}/artifact.md`;
    const pathologyExtractedTextStorageKey = `insights/${patientId}/${pathologyId}/${pathologyJobId}/artifact.txt`;
    if (artifactBacked) {
      await context.env.R2.put(
        pathologyMarkdownStorageKey,
        "Pathology findings from R2: Stage II adenocarcinoma.",
      );
      await context.env.R2.put(
        pathologyExtractedTextStorageKey,
        "Pathology extracted text from R2.",
      );
    }

    await db.insert(documentInsights).values({
      jobId: pathologyJobId,
      documentId: pathologyId,
      patientId,
      extractedText: artifactBacked
        ? null
        : "Pathology findings: Stage II adenocarcinoma.",
      markdown: null,
      extractedTextStorageKey: artifactBacked
        ? pathologyExtractedTextStorageKey
        : null,
      markdownStorageKey: artifactBacked ? pathologyMarkdownStorageKey : null,
      artifactMetadata: artifactBacked
        ? JSON.stringify({ schemaVersion: 1, storage: "r2" })
        : null,
      createdAt: now,
      updatedAt: now,
    });

    const genomicsId = randomUUID();
    await db.insert(documents).values({
      id: genomicsId,
      patientId,
      title: "Genomics Report",
      documentType: "Genomics",
      status: "ready",
      storageKey: `genomics-key${seedKey}`,
      checksum: `checksum-2${seedKey}`,
      contentType: "application/pdf",
      sizeBytes: 1024,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const genomicsJobId = randomUUID();
    await db.insert(documentProcessingJobs).values({
      id: genomicsJobId,
      documentId: genomicsId,
      patientId,
      jobType: "ingestion",
      status: "completed",
      queuedAt: now,
      updatedAt: now,
    });

    const genomicsMarkdownStorageKey = `insights/${patientId}/${genomicsId}/${genomicsJobId}/artifact.md`;
    const genomicsExtractedTextStorageKey = `insights/${patientId}/${genomicsId}/${genomicsJobId}/artifact.txt`;
    if (artifactBacked) {
      await context.env.R2.put(
        genomicsMarkdownStorageKey,
        "Genomics findings from R2: KRAS mutation detected.",
      );
      await context.env.R2.put(
        genomicsExtractedTextStorageKey,
        "Genomics extracted text from R2.",
      );
    }

    await db.insert(documentInsights).values({
      jobId: genomicsJobId,
      documentId: genomicsId,
      patientId,
      extractedText: artifactBacked
        ? null
        : "Genomics findings: KRAS mutation detected.",
      markdown: null,
      extractedTextStorageKey: artifactBacked
        ? genomicsExtractedTextStorageKey
        : null,
      markdownStorageKey: artifactBacked ? genomicsMarkdownStorageKey : null,
      artifactMetadata: artifactBacked
        ? JSON.stringify({ schemaVersion: 1, storage: "r2" })
        : null,
      createdAt: now,
      updatedAt: now,
    });

    return {
      pathologyReport: {
        documentId: pathologyId,
        documentInsightId: pathologyJobId,
        sourceJobId: pathologyJobId,
        title: "Pathology Report",
        documentType: "Pathology",
        uploadedAt: now.toISOString(),
        updatedAt: now.toISOString(),
        extractedText: artifactBacked
          ? "Pathology findings from R2: Stage II adenocarcinoma."
          : "Pathology findings: Stage II adenocarcinoma.",
      },
      genomicsReport: {
        documentId: genomicsId,
        documentInsightId: genomicsJobId,
        sourceJobId: genomicsJobId,
        title: "Genomics Report",
        documentType: "Genomics",
        uploadedAt: now.toISOString(),
        updatedAt: now.toISOString(),
        extractedText: artifactBacked
          ? "Genomics findings from R2: KRAS mutation detected."
          : "Genomics findings: KRAS mutation detected.",
      },
    };
  }

  async function seedSourceDocument(input: {
    patientId: string;
    title: string;
    documentType: string;
    extractedText: string;
    uploadedAt?: Date;
  }) {
    const documentId = randomUUID();
    const jobId = randomUUID();
    const now = input.uploadedAt ?? new Date();
    await context.db.insert(documents).values({
      id: documentId,
      patientId: input.patientId,
      title: input.title,
      documentType: input.documentType,
      status: "ready",
      storageKey: `${documentId}-key`,
      checksum: `${documentId}-checksum`,
      contentType: "application/pdf",
      sizeBytes: 1024,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentProcessingJobs).values({
      id: jobId,
      documentId,
      patientId: input.patientId,
      jobType: "ingestion",
      status: "completed",
      queuedAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentInsights).values({
      jobId,
      documentId,
      patientId: input.patientId,
      extractedText: input.extractedText,
      createdAt: now,
      updatedAt: now,
    });
    return documentId;
  }

  async function markTaskFailed(taskId: string) {
    const failureTimestamp = new Date();
    await context.db
      .update(aiTasks)
      .set({
        status: "failed",
        lastError: "Some random error",
        completedAt: failureTimestamp,
        updatedAt: failureTimestamp,
      })
      .where(eq(aiTasks.id, taskId))
      .run();

    await context.db
      .update(molecularTumorBoardReports)
      .set({
        status: "failed",
        lastError: "Some random error",
        completedAt: failureTimestamp,
        updatedAt: failureTimestamp,
      })
      .where(eq(molecularTumorBoardReports.id, taskId))
      .run();
  }

  it("resolves snapshot insight revisions even after a newer report is ingested", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);
    const snapshotId = randomUUID();
    const now = new Date();
    await context.db.insert(patientContextSnapshots).values({
      id: snapshotId,
      patientId,
      snapshotLevel: "patient",
      inputHash: "pinned-snapshot",
      documentCount: 2,
      summary: "fixture",
      metadata: JSON.stringify({
        sourceInsights: [sources.pathologyReport, sources.genomicsReport].map(
          (source) => ({
            documentId: source.documentId,
            documentInsightId: source.documentInsightId,
            sourceJobId: source.sourceJobId,
          }),
        ),
      }),
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });
    const newerJob = randomUUID();
    await context.db.insert(documentProcessingJobs).values({
      id: newerJob,
      documentId: sources.pathologyReport.documentId,
      patientId,
      jobType: "ingestion",
      status: "completed",
      queuedAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentInsights).values({
      jobId: newerJob,
      documentId: sources.pathologyReport.documentId,
      patientId,
      extractedText: "NEWER PATHOLOGY: Stage IV carcinoma",
      createdAt: new Date(now.getTime() + 1000),
      updatedAt: new Date(now.getTime() + 1000),
    });
    const retainedJob = randomUUID();
    const retainedAt = new Date(now.getTime() - 10_000);
    await context.db.insert(documentProcessingJobs).values({
      id: retainedJob,
      documentId: sources.pathologyReport.documentId,
      patientId,
      jobType: "ingestion",
      status: "completed",
      queuedAt: retainedAt,
      updatedAt: retainedAt,
    });
    await context.db.insert(documentInsights).values({
      jobId: retainedJob,
      documentId: sources.pathologyReport.documentId,
      patientId,
      extractedText:
        "OLDER PATHOLOGY: historical finding retained for one timeline row",
      createdAt: retainedAt,
      updatedAt: retainedAt,
    });
    await context.db
      .update(patientContextSnapshots)
      .set({
        metadata: JSON.stringify({
          sourceInsights: [
            ...[sources.pathologyReport, sources.genomicsReport].map(
              (source) => ({
                documentId: source.documentId,
                documentInsightId: source.documentInsightId,
                sourceJobId: source.sourceJobId,
              }),
            ),
            {
              documentId: sources.pathologyReport.documentId,
              documentInsightId: retainedJob,
              sourceJobId: retainedJob,
            },
          ],
        }),
      })
      .where(eq(patientContextSnapshots.id, snapshotId));
    const pinned = await getTumorBoardSources(patientId, {
      snapshotId,
      snapshotHash: "pinned-snapshot",
    });
    expect(pinned.pathologyReport?.documentInsightId).toBe(
      sources.pathologyReport.documentInsightId,
    );
    expect(pinned.pathologyReport?.extractedText).toBe(
      sources.pathologyReport.extractedText,
    );
    expect(
      (await getTumorBoardSources(patientId)).pathologyReport
        ?.documentInsightId,
    ).toBe(newerJob);
    await expect(
      getTumorBoardSources(patientId, {
        snapshotId,
        snapshotHash: "different-snapshot",
      }),
    ).rejects.toThrow("MTB_SNAPSHOT_MISMATCH");
  });

  it("starts a new task when none exists", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);

    const result = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });

    expect(result.status).toBe("queued");
    expect(result.taskId).toBeDefined();

    const queueMessages = context.queues.molecularTumorBoard.drain();
    expect(queueMessages).toHaveLength(1);
    expect((queueMessages[0] as { action: string }).action).toBe("start");
  });

  it("fails closed before validation, payment, persistence, or queueing without exact approval", async () => {
    const releaseEnv = context.env as unknown as Omit<
      Env,
      "MOLECULAR_TUMOR_BOARD_RELEASE_APPROVED"
    > & {
      MOLECULAR_TUMOR_BOARD_RELEASE_APPROVED?: unknown;
    };
    const unapprovedValues: unknown[] = [
      undefined,
      false,
      true,
      "TRUE",
      " true",
      "true ",
      "1",
      "yes",
      "false",
    ];

    for (const value of unapprovedValues) {
      if (value === undefined) {
        delete releaseEnv.MOLECULAR_TUMOR_BOARD_RELEASE_APPROVED;
      } else {
        releaseEnv.MOLECULAR_TUMOR_BOARD_RELEASE_APPROVED = value;
      }

      expect(isMolecularTumorBoardReleaseApproved(releaseEnv)).toBe(false);
      await expect(
        startMolecularTumorBoardTask(context.env, {
          patientId: randomUUID(),
          userRole: "patient",
          sources: { pathologyReport: null, genomicsReport: null },
          language: "en",
        }),
      ).rejects.toMatchObject({
        code: MOLECULAR_TUMOR_BOARD_RELEASE_NOT_APPROVED_CODE,
        message: MOLECULAR_TUMOR_BOARD_RELEASE_NOT_APPROVED_MESSAGE,
      });
    }

    expect(await context.db.select().from(jobPaymentRecords)).toEqual([]);
    expect(await context.db.select().from(aiTasks)).toEqual([]);
    expect(await context.db.select().from(molecularTumorBoardReports)).toEqual(
      [],
    );
    expect(context.queues.molecularTumorBoard.drain()).toEqual([]);
  });

  it("discovers artifact-backed source documents", async () => {
    const patientId = await seedPatient();
    const seededSources = await seedDocuments(patientId, {
      artifactBacked: true,
    });

    const sources = await getTumorBoardSources(patientId);

    expect(sources.pathologyReport).toMatchObject({
      documentId: seededSources.pathologyReport.documentId,
      extractedText: "Pathology findings from R2: Stage II adenocarcinoma.",
    });
    expect(sources.genomicsReport).toMatchObject({
      documentId: seededSources.genomicsReport.documentId,
      extractedText: "Genomics findings from R2: KRAS mutation detected.",
    });
  });

  it("retries the exact newer artifact and never substitutes an older report", async () => {
    const patientId = await seedPatient();
    await seedDocuments(patientId, { seedKey: "-older" });
    const newer = await seedDocuments(patientId, {
      artifactBacked: true,
      seedKey: "-newer",
    });
    const selected = newer.pathologyReport.documentId;
    await context.db
      .update(documents)
      .set({ uploadedAt: new Date(Date.now() + 10000) })
      .where(eq(documents.id, selected));
    const r2 = context.env.R2 as unknown as {
      get: (key: string) => Promise<unknown>;
    };
    const original = r2.get;
    let reads = 0;
    r2.get = async (key) => {
      if (key.includes(selected) && key.endsWith(".md")) {
        if (++reads === 1) throw new Error("transient");
        if (reads > 2) return null;
      }
      return original.call(context.env.R2, key);
    };
    try {
      expect(
        (await getTumorBoardSources(patientId)).pathologyReport?.documentId,
      ).toBe(selected);
      expect(reads).toBe(2);
      await expect(getTumorBoardSources(patientId)).rejects.toThrow(
        "molecular_tumor_board_sources_unreadable",
      );
      expect(reads).toBe(4);
    } finally {
      r2.get = original;
    }
  });

  it("bounds concurrent R2 reads while resolving many source documents", async () => {
    const patientId = await seedPatient();
    for (let index = 0; index < 4; index += 1) {
      await seedDocuments(patientId, {
        artifactBacked: true,
        seedKey: `-${index}`,
      });
    }

    const r2 = context.env.R2 as unknown as {
      get: (...args: unknown[]) => Promise<unknown>;
    };
    const originalGet = r2.get.bind(context.env.R2);
    let activeReads = 0;
    let maxActiveReads = 0;
    r2.get = async (...args: unknown[]) => {
      activeReads += 1;
      maxActiveReads = Math.max(maxActiveReads, activeReads);
      try {
        if (activeReads > 6) {
          throw new Error("r2_connection_limit");
        }
        await new Promise((resolve) => setTimeout(resolve, 10));
        return await originalGet(...args);
      } finally {
        activeReads -= 1;
      }
    };

    try {
      await expect(getTumorBoardSources(patientId)).resolves.toMatchObject({
        pathologyReport: expect.any(Object),
        genomicsReport: expect.any(Object),
      });
      expect(maxActiveReads).toBeLessThanOrEqual(6);
    } finally {
      await new Promise((resolve) => setTimeout(resolve, 20));
      r2.get = originalGet;
    }
  });

  it("discovers one generic combined report for both source roles", async () => {
    const patientId = await seedPatient();
    const documentId = randomUUID();
    const jobId = randomUUID();
    const now = new Date();

    await context.db.insert(documents).values({
      id: documentId,
      patientId,
      title: "Uploaded report.pdf",
      documentType: "Medical Record",
      status: "ready",
      storageKey: "combined-report-key",
      checksum: "combined-report-checksum",
      contentType: "application/pdf",
      sizeBytes: 2048,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentProcessingJobs).values({
      id: jobId,
      documentId,
      patientId,
      jobType: "ingestion",
      status: "completed",
      queuedAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentInsights).values({
      jobId,
      documentId,
      patientId,
      extractedText:
        "Surgical pathology shows adenocarcinoma. NGS sequencing detected a KRAS mutation.",
      markdown: null,
      createdAt: now,
      updatedAt: now,
    });
    const emptyJobId = randomUUID();
    const later = new Date(now.getTime() + 60_000);
    await context.db.insert(documentProcessingJobs).values({
      id: emptyJobId,
      documentId,
      patientId,
      jobType: "ingestion",
      status: "completed",
      queuedAt: later,
      updatedAt: later,
    });
    await context.db.insert(documentInsights).values({
      jobId: emptyJobId,
      documentId,
      patientId,
      extractedText: " ",
      markdown: "",
      createdAt: later,
      updatedAt: later,
    });

    const sources = await getTumorBoardSources(patientId);

    expect(sources.pathologyReport?.documentId).toBe(documentId);
    expect(sources.genomicsReport?.documentId).toBe(documentId);

    const taskId = randomUUID();
    await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
      taskId,
      paymentMode: "reserved",
    });

    const [report] = await context.db
      .select()
      .from(molecularTumorBoardReports)
      .where(eq(molecularTumorBoardReports.id, taskId));
    const [task] = await context.db
      .select()
      .from(aiTasks)
      .where(eq(aiTasks.id, taskId));
    expect(report).toMatchObject({
      pathologyDocumentId: documentId,
      genomicsDocumentId: documentId,
    });
    expect(JSON.parse(task?.payload ?? "null")).toMatchObject({
      sourceDocuments: {
        pathologyDocumentId: documentId,
        genomicsDocumentId: documentId,
      },
    });
    expect(context.queues.molecularTumorBoard.drain()).toEqual([
      expect.objectContaining({ taskId }),
    ]);
  });

  it("discovers a metadata-labelled combined report for both roles", async () => {
    const patientId = await seedPatient();
    const documentId = await seedSourceDocument({
      patientId,
      title: "Comprehensive Pathology and Genomics Report",
      documentType: "Molecular Pathology",
      extractedText: "The complete clinical report is attached.",
    });

    const sources = await getTumorBoardSources(patientId);

    expect(sources.pathologyReport?.documentId).toBe(documentId);
    expect(sources.genomicsReport?.documentId).toBe(documentId);
  });

  it("does not fill a missing genomics role from a pathology-only report", async () => {
    const patientId = await seedPatient();
    const pathologyId = await seedSourceDocument({
      patientId,
      title: "Pathology Report",
      documentType: "Pathology",
      extractedText: "Biopsy histology shows adenocarcinoma.",
    });

    const sources = await getTumorBoardSources(patientId);

    expect(sources.pathologyReport?.documentId).toBe(pathologyId);
    expect(sources.genomicsReport).toBeNull();
  });

  it("prefers distinct metadata-labelled reports over a newer combined content match", async () => {
    const patientId = await seedPatient();
    await seedSourceDocument({
      patientId,
      title: "Uploaded report.pdf",
      documentType: "Medical Record",
      extractedText:
        "Pathology shows carcinoma and sequencing found a mutation.",
      uploadedAt: new Date("2026-08-24T12:00:00.000Z"),
    });
    const pathologyId = await seedSourceDocument({
      patientId,
      title: "Pathology Report",
      documentType: "Pathology",
      extractedText: "Biopsy findings are documented.",
      uploadedAt: new Date("2026-08-23T12:00:00.000Z"),
    });
    const genomicsId = await seedSourceDocument({
      patientId,
      title: "Genomics Report",
      documentType: "Genomics",
      extractedText: "The assay findings are documented.",
      uploadedAt: new Date("2026-08-22T12:00:00.000Z"),
    });

    const sources = await getTumorBoardSources(patientId);

    expect(sources.pathologyReport?.documentId).toBe(pathologyId);
    expect(sources.genomicsReport?.documentId).toBe(genomicsId);
  });

  it("selects the newest document within a metadata match tier", async () => {
    const patientId = await seedPatient();
    await seedSourceDocument({
      patientId,
      title: "Older Pathology Report",
      documentType: "Pathology",
      extractedText: "Biopsy findings are documented.",
      uploadedAt: new Date("2026-08-22T12:00:00.000Z"),
    });
    const newerPathologyId = await seedSourceDocument({
      patientId,
      title: "Newer Pathology Report",
      documentType: "Pathology",
      extractedText: "Resection findings are documented.",
      uploadedAt: new Date("2026-08-24T12:00:00.000Z"),
    });
    const genomicsId = await seedSourceDocument({
      patientId,
      title: "Genomics Report",
      documentType: "Genomics",
      extractedText: "The assay findings are documented.",
      uploadedAt: new Date("2026-08-23T12:00:00.000Z"),
    });

    const sources = await getTumorBoardSources(patientId);

    expect(sources.pathologyReport?.documentId).toBe(newerPathologyId);
    expect(sources.genomicsReport?.documentId).toBe(genomicsId);
  });

  it("uses a supplied task id in reserved mode without creating payment", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);
    const taskId = randomUUID();

    const result = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
      taskId,
      paymentMode: "reserved",
    });

    expect(result).toEqual({ taskId, status: "queued" });

    const queueMessages = context.queues.molecularTumorBoard.drain();
    expect(queueMessages).toHaveLength(1);
    expect((queueMessages[0] as { taskId: string }).taskId).toBe(taskId);

    const paymentRecords = await context.db.select().from(jobPaymentRecords);
    expect(paymentRecords).toEqual([]);
  });

  it("resends the queue message for an existing active supplied task id", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);
    const taskId = randomUUID();

    const first = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
      taskId,
      paymentMode: "reserved",
    });
    expect(first).toEqual({ taskId, status: "queued" });
    context.queues.molecularTumorBoard.drain();

    const processingAt = new Date();
    await context.db
      .update(aiTasks)
      .set({
        status: "processing",
        startedAt: processingAt,
        updatedAt: processingAt,
      })
      .where(eq(aiTasks.id, taskId))
      .run();
    await context.db
      .update(molecularTumorBoardReports)
      .set({
        status: "processing",
        startedAt: processingAt,
        updatedAt: processingAt,
      })
      .where(eq(molecularTumorBoardReports.id, taskId))
      .run();

    const second = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
      taskId,
      paymentMode: "reserved",
    });

    expect(second).toEqual({ taskId, status: "processing" });

    const retriedMessages = context.queues.molecularTumorBoard.drain();
    expect(
      retriedMessages.some(
        (message) => (message as { taskId?: string }).taskId === taskId,
      ),
    ).toBe(true);

    const tasks = await context.db.query.aiTasks.findMany({
      where: (table, { eq }) => eq(table.patientId, patientId),
    });
    expect(tasks).toHaveLength(1);

    const paymentRecords = await context.db.select().from(jobPaymentRecords);
    expect(paymentRecords).toEqual([]);
  });

  it("creates a missing canonical row before runtime-v2 supplied task retry dispatch", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);
    const taskId = randomUUID();

    const first = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
      taskId,
      paymentMode: "reserved",
    });
    expect(first).toEqual({ taskId, status: "queued" });
    context.queues.molecularTumorBoard.drain();

    const missingCanonical = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, taskId),
    });
    expect(missingCanonical).toBeUndefined();

    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_MTB?: string }
    ).LLM_JOB_RUNTIME_V2_MTB = "true";

    const second = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
      taskId,
      paymentMode: "reserved",
    });
    expect(second).toEqual({ taskId, status: "queued" });

    const retriedMessages = context.queues.molecularTumorBoard.drain();
    expect(retriedMessages).toHaveLength(1);
    const canonicalMessage = assertLlmJobQueueMessage(retriedMessages[0]);
    expect(canonicalMessage.jobId).toBe(taskId);
    expect(canonicalMessage.worker).toBe("molecular-tumor-board");
    expect(canonicalMessage.jobType).toBe("molecular_tumor_board");

    const canonicalJob = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, taskId),
    });
    expect(canonicalJob?.worker).toBe("molecular-tumor-board");
    expect(canonicalJob?.jobType).toBe("molecular_tumor_board");
    expect(canonicalJob?.phase).toBe("default");
    expect(canonicalJob?.status).toBe("queued");
    expect(canonicalJob?.attempt).toBe(0);
    expect(canonicalJob?.claimedAt).toBeNull();
    expect(canonicalJob?.leaseExpiresAt).toBeNull();
    expect(canonicalJob?.legacyTable).toBe("ai_tasks");
    expect(canonicalJob?.legacyJobId).toBe(taskId);
  });

  it("dual-writes canonical llm_jobs and enqueues canonical message when runtime-v2 is on", async () => {
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_MTB?: string }
    ).LLM_JOB_RUNTIME_V2_MTB = "true";
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);

    const result = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });

    const drained = context.queues.molecularTumorBoard.drain();
    expect(drained).toHaveLength(1);
    const canonicalMessage = assertLlmJobQueueMessage(drained[0]);
    expect(canonicalMessage.jobId).toBe(result.taskId);
    expect(canonicalMessage.worker).toBe("molecular-tumor-board");
    expect(canonicalMessage.jobType).toBe("molecular_tumor_board");

    const [canonicalJob] = await context.db
      .select({
        id: llmJobs.id,
        worker: llmJobs.worker,
        status: llmJobs.status,
        legacyTable: llmJobs.legacyTable,
        legacyJobId: llmJobs.legacyJobId,
      })
      .from(llmJobs)
      .where(eq(llmJobs.id, result.taskId))
      .limit(1);

    expect(canonicalJob).toBeTruthy();
    expect(canonicalJob?.worker).toBe("molecular-tumor-board");
    expect(canonicalJob?.status).toBe("queued");
    expect(canonicalJob?.legacyTable).toBe("ai_tasks");
    expect(canonicalJob?.legacyJobId).toBe(result.taskId);
  });

  it("does not reset or enqueue a processing canonical job when retrying a failed runtime-v2 task", async () => {
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_MTB?: string }
    ).LLM_JOB_RUNTIME_V2_MTB = "true";
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);
    const first = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });
    context.queues.molecularTumorBoard.drain();

    await markTaskFailed(first.taskId);
    const claimedAt = new Date();
    const leaseExpiresAt = new Date(claimedAt.getTime() + 10 * 60_000);
    await context.db
      .update(llmJobs)
      .set({
        status: "processing",
        attempt: 1,
        traceId: "mtb-processing-lease",
        claimedAt,
        leaseExpiresAt,
        updatedAt: claimedAt,
      })
      .where(eq(llmJobs.id, first.taskId))
      .run();
    const beforeCanonical = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, first.taskId),
    });

    const second = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });

    expect(second).toEqual({ taskId: first.taskId, status: "failed" });
    expect(context.queues.molecularTumorBoard.drain()).toEqual([]);

    const canonicalJob = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, first.taskId),
    });
    expect(canonicalJob?.status).toBe("processing");
    expect(canonicalJob?.attempt).toBe(1);
    expect(canonicalJob?.traceId).toBe("mtb-processing-lease");
    expect(canonicalJob?.claimedAt).toEqual(beforeCanonical?.claimedAt);
    expect(canonicalJob?.leaseExpiresAt).toEqual(
      beforeCanonical?.leaseExpiresAt,
    );

    const task = await context.db.query.aiTasks.findFirst({
      where: (table, { eq }) => eq(table.id, first.taskId),
    });
    expect(task?.status).toBe("failed");
  });

  it("creates a replacement generation when retrying a terminal runtime-v2 task", async () => {
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_MTB?: string }
    ).LLM_JOB_RUNTIME_V2_MTB = "true";
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);
    const first = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });
    context.queues.molecularTumorBoard.drain();

    await markTaskFailed(first.taskId);
    const failedAt = new Date();
    await context.db
      .update(llmJobs)
      .set({
        status: "failed",
        traceId: null,
        claimedAt: null,
        leaseExpiresAt: null,
        completedAt: failedAt,
        lastError: "canonical failed",
        updatedAt: failedAt,
      })
      .where(eq(llmJobs.id, first.taskId))
      .run();

    const second = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });

    expect(second.taskId).not.toBe(first.taskId);
    expect(second.status).toBe("queued");
    expect(context.queues.molecularTumorBoard.drain()).toHaveLength(1);

    const canonicalJob = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, first.taskId),
    });
    expect(canonicalJob?.status).toBe("failed");
    expect(canonicalJob?.lastError).toBe("canonical failed");

    const task = await context.db.query.aiTasks.findFirst({
      where: (table, { eq }) => eq(table.id, first.taskId),
    });
    expect(task?.status).toBe("failed");

    const replacementTask = await context.db.query.aiTasks.findFirst({
      where: (table, { eq }) => eq(table.id, second.taskId),
    });
    expect(replacementTask?.status).toBe("queued");
    expect(replacementTask?.idempotencyKey).toContain(
      `:retry-${second.taskId}`,
    );

    const replacementReport =
      await context.db.query.molecularTumorBoardReports.findFirst({
        where: (table, { eq }) => eq(table.id, second.taskId),
      });
    expect(replacementReport?.status).toBe("queued");
    expect(replacementReport?.generationKey).toContain(
      `:retry-${second.taskId}`,
    );

    const replacementCanonical = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, second.taskId),
    });
    expect(replacementCanonical?.status).toBe("queued");
  });

  it("charges the billing user when provided", async () => {
    const patientId = await seedPatient();
    const caregiverId = await seedCaregiver();
    const sources = await seedDocuments(patientId);

    const result = await startMolecularTumorBoardTask(context.env, {
      patientId,
      billingUserId: caregiverId,
      userRole: "caregiver_support",
      sources,
      language: "en",
    });

    const paymentRecord = await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.jobId, result.taskId),
    });

    expect(paymentRecord).toBeTruthy();
    expect(paymentRecord?.userId).toBe(caregiverId);
    expect(paymentRecord?.userId).not.toBe(patientId);
  });

  it("retries a failed task by reusing it instead of failing with unique constraint", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);

    // 1. Start the task first time
    const result1 = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });

    expect(result1.status).toBe("queued");
    context.queues.molecularTumorBoard.drain(); // clear queue

    // 2. Simulate task failure
    const { db } = context;
    const failureTimestamp = new Date();
    await db
      .update(aiTasks)
      .set({
        status: "failed",
        lastError: "Some random error",
        completedAt: failureTimestamp,
      })
      .where(eq(aiTasks.id, result1.taskId))
      .run();

    await db
      .update(molecularTumorBoardReports)
      .set({
        status: "failed",
        lastError: "Some random error",
        completedAt: failureTimestamp,
        updatedAt: failureTimestamp,
      })
      .where(eq(molecularTumorBoardReports.id, result1.taskId))
      .run();

    // Check it is failed
    const failedTask = await db.query.aiTasks.findFirst({
      where: (tasks, { eq }) => eq(tasks.id, result1.taskId),
    });
    expect(failedTask?.status).toBe("failed");

    const failedReport = await db.query.molecularTumorBoardReports.findFirst({
      where: (reports, { eq }) => eq(reports.id, result1.taskId),
    });
    expect(failedReport?.status).toBe("failed");
    expect(failedReport?.lastError).toBe("Some random error");

    // 3. Retry with same inputs
    const result2 = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });

    // 4. Verification
    expect(result2.taskId).toBe(result1.taskId); // Should reuse ID
    expect(result2.status).toBe("queued"); // Should be back to queued

    const updatedTask = await db.query.aiTasks.findFirst({
      where: (tasks, { eq }) => eq(tasks.id, result1.taskId),
    });
    expect(updatedTask?.status).toBe("queued");
    expect(updatedTask?.lastError).toBeNull();
    expect(updatedTask?.attempts).toBe(0);
    expect(updatedTask?.completedAt).toBeNull();

    const updatedReport = await db.query.molecularTumorBoardReports.findFirst({
      where: (reports, { eq }) => eq(reports.id, result1.taskId),
    });
    expect(updatedReport?.status).toBe("queued");
    expect(updatedReport?.lastError).toBeNull();
    expect(updatedReport?.completedAt).toBeNull();

    const queueMessages = context.queues.molecularTumorBoard.drain();
    expect(queueMessages).toHaveLength(1); // Should be re-enqueued
    expect((queueMessages[0] as { taskId: string }).taskId).toBe(
      result1.taskId,
    );
  });

  it("returns existing task if already queued (idempotency)", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);

    const result1 = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });

    const result2 = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });

    expect(result2.taskId).toBe(result1.taskId);
    expect(result2.status).toBe("queued");

    // Queue should have 1 message (from first call), not 2?
    // Actually startMolecularTumorBoardTask only enqueues if it creates/updates.
    // If it returns existing in-flight, it doesn't re-enqueue.
    const queueMessages = context.queues.molecularTumorBoard.drain();
    expect(queueMessages).toHaveLength(1);
  });

  it("races direct replacements under one input claim and reads the completed winner immutably", async () => {
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_MTB?: string }
    ).LLM_JOB_RUNTIME_V2_MTB = "true";
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);
    const start = () =>
      startMolecularTumorBoardTask(context.env, {
        patientId,
        userRole: "patient",
        sources,
        language: "en",
      });
    const first = await start();
    await markTaskFailed(first.taskId);
    await context.db
      .update(llmJobs)
      .set({ status: "failed", completedAt: new Date() })
      .where(eq(llmJobs.id, first.taskId));
    context.queues.molecularTumorBoard.drain();
    const [a, b, c] = await Promise.all([start(), start(), start()]);
    expect(a.taskId).not.toBe(first.taskId);
    expect(b).toEqual(a);
    expect(c).toEqual(a);
    expect(await start()).toEqual(a);
    expect(await context.db.select().from(aiTasks)).toHaveLength(2);
    expect(await context.db.select().from(jobPaymentRecords)).toHaveLength(2);
    expect(
      (
        await context.db.query.jobPaymentRecords.findFirst({
          where: eq(jobPaymentRecords.jobId, first.taskId),
        })
      )?.paymentStatus,
    ).toBe("refunded");
    expect(context.queues.molecularTumorBoard.drain()).toHaveLength(1);
    await context.db
      .update(aiTasks)
      .set({ status: "completed" })
      .where(eq(aiTasks.id, a.taskId));
    await context.db
      .update(molecularTumorBoardReports)
      .set({ status: "completed", reportMarkdown: "fixture" })
      .where(eq(molecularTumorBoardReports.id, a.taskId));
    await context.db
      .update(llmJobs)
      .set({ status: "completed" })
      .where(eq(llmJobs.id, a.taskId));
    const before = await context.db.select().from(aiTasks);
    expect(await start()).toEqual({
      taskId: a.taskId,
      status: "completed",
      cached: true,
    });
    expect(await context.db.select().from(aiTasks)).toEqual(before);
    expect(context.queues.molecularTumorBoard.drain()).toHaveLength(0);
  });

  it("expires a pre-publication claim and refunds only that reservation", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);
    const { taskId } = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });
    context.queues.molecularTumorBoard.drain();
    await context.db
      .update(aiTasks)
      .set({ mtbStartState: "preparing" })
      .where(eq(aiTasks.id, taskId));
    const later = new Date(Date.now() + 20 * 60_000);
    await recoverInterruptedMtbStarts(context.db, later);
    await recoverInterruptedMtbStarts(context.db, later);
    expect(await context.db.query.aiTasks.findFirst()).toMatchObject({
      status: "failed",
      mtbStartState: "aborted",
    });
    expect(
      await context.db.query.molecularTumorBoardReports.findFirst(),
    ).toMatchObject({ status: "failed" });
    expect(await context.db.query.jobPaymentRecords.findFirst()).toMatchObject({
      paymentStatus: "refunded",
    });
  });
});
