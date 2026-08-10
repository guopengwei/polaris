import { randomUUID } from "node:crypto";
import { assertLlmJobQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CLINICAL_REPORT_REQUIRES_REVIEW_MESSAGE } from "~/lib/clinical/report-release-safety";
import {
  aiTasks,
  documentInsights,
  documentProcessingJobs,
  documents,
  jobPaymentRecords,
  llmJobs,
  molecularTumorBoardReports,
  user,
} from "~/lib/database/schema";
import { buildAssistantSupplementalContext } from "~/lib/services/assistant-context.server";
import {
  isMolecularTumorBoardReleaseApproved,
  MOLECULAR_TUMOR_BOARD_RELEASE_NOT_APPROVED_CODE,
  MOLECULAR_TUMOR_BOARD_RELEASE_NOT_APPROVED_MESSAGE,
} from "~/lib/services/molecular-tumor-board-release";

import { createTestContext } from "./utils/test-env";

describe("molecular tumor board service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let assessTumorBoardSourceCompatibility: typeof import("~/lib/services/molecular-tumor-board.server").assessTumorBoardSourceCompatibility;
  let getTumorBoardSourceCandidates: typeof import("~/lib/services/molecular-tumor-board.server").getTumorBoardSourceCandidates;
  let getTumorBoardSourceSummaries: typeof import("~/lib/services/molecular-tumor-board.server").getTumorBoardSourceSummaries;
  let getTumorBoardSources: typeof import("~/lib/services/molecular-tumor-board.server").getTumorBoardSources;
  let listMolecularTumorBoardTasks: typeof import("~/lib/services/molecular-tumor-board.server").listMolecularTumorBoardTasks;
  let parseTumorBoardSourceSelection: typeof import("~/lib/services/molecular-tumor-board.server").parseTumorBoardSourceSelection;
  let resolveTumorBoardSourcesForSelection: typeof import("~/lib/services/molecular-tumor-board.server").resolveTumorBoardSourcesForSelection;
  let refreshMolecularTumorBoardTask: typeof import("~/lib/services/molecular-tumor-board.server").refreshMolecularTumorBoardTask;
  let startMolecularTumorBoardTask: typeof import("~/lib/services/molecular-tumor-board.server").startMolecularTumorBoardTask;

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = await import("~/lib/services/molecular-tumor-board.server");
    assessTumorBoardSourceCompatibility =
      module.assessTumorBoardSourceCompatibility;
    getTumorBoardSourceCandidates = module.getTumorBoardSourceCandidates;
    getTumorBoardSourceSummaries = module.getTumorBoardSourceSummaries;
    getTumorBoardSources = module.getTumorBoardSources;
    listMolecularTumorBoardTasks = module.listMolecularTumorBoardTasks;
    parseTumorBoardSourceSelection = module.parseTumorBoardSourceSelection;
    resolveTumorBoardSourcesForSelection =
      module.resolveTumorBoardSourcesForSelection;
    refreshMolecularTumorBoardTask = module.refreshMolecularTumorBoardTask;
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
    { artifactBacked = false }: { artifactBacked?: boolean } = {},
  ) {
    const { db } = context;
    const now = new Date();
    const clinicianId = randomUUID();
    await db.insert(user).values({
      id: clinicianId,
      email: `${clinicianId}@example.com`,
      name: "Verifying Oncologist",
      emailVerified: true,
      image: null,
      role: "caregiver_oncologist",
      isProfessional: true,
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    const insightMetadata = JSON.stringify({
      clinicalVerification: {
        status: "clinician_verified",
        scope: "source_fact_by_fact",
        version: 1,
      },
    });

    const pathologyId = randomUUID();
    await db.insert(documents).values({
      id: pathologyId,
      patientId,
      title: "Pathology Report",
      documentType: "Pathology",
      status: "ready",
      storageKey: "pathology-key",
      checksum: "checksum-1",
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
        "Diagnosis: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.\nPathology findings from R2: Stage II adenocarcinoma.",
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
      insightMetadata,
      reviewedAt: now,
      reviewedBy: clinicianId,
      extractedText: artifactBacked
        ? null
        : "Diagnosis: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.\nPathology findings: Stage II adenocarcinoma.",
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
      storageKey: "genomics-key",
      checksum: "checksum-2",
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
        "Tumor type: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.\nGenomics findings from R2: KRAS mutation detected.",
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
      insightMetadata,
      reviewedAt: now,
      reviewedBy: clinicianId,
      extractedText: artifactBacked
        ? null
        : "Tumor type: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.\nGenomics findings: KRAS mutation detected.",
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
        title: "Pathology Report",
        documentType: "Pathology",
        uploadedAt: now.toISOString(),
        updatedAt: now.toISOString(),
        extractedText: artifactBacked
          ? "Diagnosis: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.\nPathology findings from R2: Stage II adenocarcinoma."
          : "Diagnosis: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.\nPathology findings: Stage II adenocarcinoma.",
      },
      genomicsReport: {
        documentId: genomicsId,
        title: "Genomics Report",
        documentType: "Genomics",
        uploadedAt: now.toISOString(),
        updatedAt: now.toISOString(),
        extractedText: artifactBacked
          ? "Tumor type: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.\nGenomics findings from R2: KRAS mutation detected."
          : "Tumor type: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.\nGenomics findings: KRAS mutation detected.",
      },
    };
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

    const task = await context.db.query.aiTasks.findFirst({
      where: eq(aiTasks.id, result.taskId),
    });
    const payload = JSON.parse(task?.payload ?? "{}") as {
      sourceDocuments?: {
        pathologySource?: {
          documentId: string;
          insightId: string;
          sourceJobId: string;
          documentVersion: number;
          documentChecksum: string;
          contentChecksum: string;
        };
        genomicsSource?: {
          documentId: string;
          insightId: string;
          sourceJobId: string;
          documentVersion: number;
          documentChecksum: string;
          contentChecksum: string;
        };
      };
    };
    const pathologySource = payload.sourceDocuments?.pathologySource;
    const genomicsSource = payload.sourceDocuments?.genomicsSource;
    expect(pathologySource).toMatchObject({
      documentId: sources.pathologyReport.documentId,
      documentVersion: 1,
      documentChecksum: "checksum-1",
    });
    expect(genomicsSource).toMatchObject({
      documentId: sources.genomicsReport.documentId,
      documentVersion: 1,
      documentChecksum: "checksum-2",
    });
    expect(pathologySource?.insightId).toBe(pathologySource?.sourceJobId);
    expect(genomicsSource?.insightId).toBe(genomicsSource?.sourceJobId);
    expect(pathologySource?.contentChecksum).toMatch(/^[a-f0-9]{64}$/u);
    expect(genomicsSource?.contentChecksum).toMatch(/^[a-f0-9]{64}$/u);
  });

  it("withholds legacy task Markdown that requires clinical review", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);
    const started = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });
    context.queues.molecularTumorBoard.drain();
    const now = new Date();
    const unsafeMarkdown =
      "## Suggested Next Steps\n- Increase pembrolizumab to 200 mg now.";
    await context.db
      .update(aiTasks)
      .set({ status: "completed", completedAt: now, updatedAt: now })
      .where(eq(aiTasks.id, started.taskId));
    await context.db
      .update(molecularTumorBoardReports)
      .set({
        status: "completed",
        reportMarkdown: unsafeMarkdown,
        pdfKey: `reports/${started.taskId}.pdf`,
        completedAt: now,
        updatedAt: now,
      })
      .where(eq(molecularTumorBoardReports.id, started.taskId));

    const [task] = await listMolecularTumorBoardTasks(patientId);
    expect(task).toMatchObject({
      taskId: started.taskId,
      status: "failed",
      pdfKey: null,
      lastError: CLINICAL_REPORT_REQUIRES_REVIEW_MESSAGE,
      reportMarkdown: null,
    });
    await expect(
      refreshMolecularTumorBoardTask(context.env, {
        patientId,
        taskId: started.taskId,
      }),
    ).resolves.toEqual({
      status: "failed",
      reportMarkdown: null,
      lastError: CLINICAL_REPORT_REQUIRES_REVIEW_MESSAGE,
    });
    const assistantContext = await buildAssistantSupplementalContext(
      context.db,
      patientId,
    );
    expect(assistantContext).not.toContain("Increase pembrolizumab");
  });

  it("fails closed before validation, payment, persistence, or queueing without exact approval", async () => {
    const releaseEnv = context.env as Env & {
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
      extractedText:
        "Diagnosis: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.\nPathology findings from R2: Stage II adenocarcinoma.",
    });
    expect(sources.genomicsReport).toMatchObject({
      documentId: seededSources.genomicsReport.documentId,
      extractedText:
        "Tumor type: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.\nGenomics findings from R2: KRAS mutation detected.",
    });
  });

  it("returns browser-safe source summaries without OCR content", async () => {
    const patientId = await seedPatient();
    await seedDocuments(patientId, { artifactBacked: true });

    const summaries = await getTumorBoardSourceSummaries(patientId);

    expect(summaries.pathologyReport).not.toHaveProperty("extractedText");
    expect(summaries.genomicsReport).not.toHaveProperty("extractedText");
    expect(JSON.stringify(summaries)).not.toContain("Stage II adenocarcinoma");
    expect(JSON.stringify(summaries)).not.toContain("KRAS mutation detected");
  });

  it("returns metadata-only exact trusted source candidates", async () => {
    const patientId = await seedPatient();
    const seeded = await seedDocuments(patientId, { artifactBacked: true });

    const candidates = await getTumorBoardSourceCandidates(patientId);
    const pathology = candidates.pathologyReports[0];
    const genomics = candidates.genomicsReports[0];

    expect(pathology).toMatchObject({
      documentId: seeded.pathologyReport.documentId,
      documentVersion: 1,
      documentChecksum: "checksum-1",
    });
    expect(genomics).toMatchObject({
      documentId: seeded.genomicsReport.documentId,
      documentVersion: 1,
      documentChecksum: "checksum-2",
    });
    expect(pathology?.insightId).toBe(pathology?.sourceJobId);
    expect(genomics?.insightId).toBe(genomics?.sourceJobId);
    expect(candidates).not.toHaveProperty("extractedText");
    expect(JSON.stringify(candidates)).not.toContain("Stage II adenocarcinoma");
    expect(JSON.stringify(candidates)).not.toContain("KRAS mutation detected");
  });

  it("does not expose insights without fact-by-fact clinician verification", async () => {
    const patientId = await seedPatient();
    const seeded = await seedDocuments(patientId);
    await context.db
      .update(documentInsights)
      .set({
        insightMetadata: JSON.stringify({
          clinicalVerification: {
            status: "clinician_verified",
            scope: "summary_only",
            version: 1,
          },
        }),
      })
      .where(eq(documentInsights.documentId, seeded.pathologyReport.documentId))
      .run();

    const candidates = await getTumorBoardSourceCandidates(patientId);
    expect(candidates.pathologyReports).toEqual([]);
    expect(candidates.genomicsReports).toHaveLength(1);
  });

  it("resolves exactly the trusted insight references submitted by the UI", async () => {
    const patientId = await seedPatient();
    await seedDocuments(patientId);
    const candidates = await getTumorBoardSourceCandidates(patientId);
    const pathology = candidates.pathologyReports[0];
    const genomics = candidates.genomicsReports[0];
    expect(pathology).toBeTruthy();
    expect(genomics).toBeTruthy();
    if (!pathology || !genomics) {
      throw new Error("Expected seeded source candidates");
    }

    const formData = new FormData();
    for (const [prefix, source] of [
      ["pathology", pathology],
      ["genomics", genomics],
    ] as const) {
      if (!source) throw new Error("Expected seeded source candidate");
      formData.set(`${prefix}DocumentId`, source.documentId);
      formData.set(`${prefix}InsightId`, source.insightId);
      formData.set(`${prefix}SourceJobId`, source.sourceJobId);
      formData.set(`${prefix}DocumentVersion`, String(source.documentVersion));
      formData.set(`${prefix}DocumentChecksum`, source.documentChecksum);
    }

    const selection = parseTumorBoardSourceSelection(formData);
    expect(selection).toBeTruthy();
    if (!selection) throw new Error("Expected a valid source selection");

    const sources = await resolveTumorBoardSourcesForSelection(
      patientId,
      selection,
    );
    expect(sources.pathologyReport?.documentInsightId).toBe(
      pathology?.insightId,
    );
    expect(sources.genomicsReport?.documentInsightId).toBe(genomics?.insightId);

    await expect(
      resolveTumorBoardSourcesForSelection(patientId, {
        pathology: {
          ...pathology,
          documentChecksum: "tampered-checksum",
        },
        genomics,
      }),
    ).rejects.toMatchObject({
      code: "source_selection_stale",
      status: 409,
    });
  });

  it("does not classify a comprehensive metabolic panel as genomics", async () => {
    const patientId = await seedPatient();
    const seeded = await seedDocuments(patientId);
    await context.db
      .update(documents)
      .set({
        title: "Comprehensive Metabolic Panel",
        documentType: "Lab panel",
      })
      .where(eq(documents.id, seeded.genomicsReport.documentId));

    const candidates = await getTumorBoardSourceCandidates(patientId);
    expect(candidates.genomicsReports).toEqual([]);
  });

  it("fails closed on unattributed or conflicting tumor/specimen evidence", () => {
    expect(
      assessTumorBoardSourceCompatibility({
        pathologyText:
          "Pathology findings without labeled source evidence.".repeat(2),
        genomicsText:
          "Genomics findings without labeled source evidence.".repeat(2),
      }),
    ).toMatchObject({
      status: "uncertain",
      code: "tumor_evidence_unattributed",
    });

    expect(
      assessTumorBoardSourceCompatibility({
        pathologyText:
          "Diagnosis: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.",
        genomicsText:
          "Tumor type: Breast carcinoma.\nSpecimen: Breast tissue ABC-123.",
      }),
    ).toMatchObject({ status: "conflict", code: "tumor_site_conflict" });

    expect(
      assessTumorBoardSourceCompatibility({
        pathologyText:
          "Diagnosis: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.",
        genomicsText:
          "Tumor type: Lung adenocarcinoma.\nSpecimen: Breast biopsy ABC-123.",
      }),
    ).toMatchObject({ status: "conflict", code: "specimen_site_conflict" });

    expect(
      assessTumorBoardSourceCompatibility({
        pathologyText:
          "Diagnosis: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.",
        genomicsText:
          "Tumor type: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.",
      }),
    ).toMatchObject({
      status: "compatible",
      code: "compatible_shared_specimen",
    });
  });

  it("rejects uncertain and conflicting source pairs before billing or persistence", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);

    const assertRejectedBeforeBilling = async (
      pathologyText: string,
      code: "source_pair_uncertain" | "source_pair_conflict",
    ) => {
      await context.db
        .update(documentInsights)
        .set({ extractedText: pathologyText })
        .where(
          eq(documentInsights.documentId, sources.pathologyReport.documentId),
        )
        .run();

      await expect(
        startMolecularTumorBoardTask(context.env, {
          patientId,
          userRole: "patient",
          sources,
          language: "en",
        }),
      ).rejects.toMatchObject({ code, status: 422 });
    };

    await assertRejectedBeforeBilling(
      "Diagnosis: Breast carcinoma.\nSpecimen: Breast biopsy ABC-123.",
      "source_pair_conflict",
    );
    await assertRejectedBeforeBilling(
      "Pathology narrative without an attributable tumor or specimen label. ".repeat(
        2,
      ),
      "source_pair_uncertain",
    );

    expect(await context.db.select().from(jobPaymentRecords)).toEqual([]);
    expect(await context.db.select().from(aiTasks)).toEqual([]);
    expect(await context.db.select().from(molecularTumorBoardReports)).toEqual(
      [],
    );
    expect(context.queues.molecularTumorBoard.drain()).toEqual([]);
  });

  it("rejects a selection that becomes stale before start without billing", async () => {
    const patientId = await seedPatient();
    const seeded = await seedDocuments(patientId);
    const candidates = await getTumorBoardSourceCandidates(patientId);
    const pathology = candidates.pathologyReports[0];
    const genomics = candidates.genomicsReports[0];
    expect(pathology).toBeTruthy();
    expect(genomics).toBeTruthy();
    if (!pathology || !genomics) {
      throw new Error("Expected seeded source candidates");
    }

    const sources = await resolveTumorBoardSourcesForSelection(patientId, {
      pathology,
      genomics,
    });
    const newerAt = new Date(Date.now() + 1_000);
    await context.db.insert(documentProcessingJobs).values({
      id: randomUUID(),
      documentId: seeded.pathologyReport.documentId,
      patientId,
      jobType: "ingestion",
      status: "processing",
      queuedAt: newerAt,
      updatedAt: newerAt,
    });

    await expect(
      startMolecularTumorBoardTask(context.env, {
        patientId,
        userRole: "patient",
        sources,
        language: "en",
      }),
    ).rejects.toMatchObject({
      code: "source_selection_stale",
      status: 409,
    });

    expect(await context.db.select().from(jobPaymentRecords)).toEqual([]);
    expect(await context.db.select().from(aiTasks)).toEqual([]);
    expect(await context.db.select().from(molecularTumorBoardReports)).toEqual(
      [],
    );
    expect(context.queues.molecularTumorBoard.drain()).toEqual([]);
  });

  it("does not fall back to an older verified insight when a newer job exists", async () => {
    const patientId = await seedPatient();
    const seeded = await seedDocuments(patientId);
    const newerAt = new Date(Date.now() + 1_000);

    await context.db.insert(documentProcessingJobs).values({
      id: randomUUID(),
      documentId: seeded.pathologyReport.documentId,
      patientId,
      jobType: "ingestion",
      status: "processing",
      queuedAt: newerAt,
      updatedAt: newerAt,
    });

    const sources = await getTumorBoardSources(patientId);

    expect(sources.pathologyReport).toBeNull();
    expect(sources.genomicsReport?.documentId).toBe(
      seeded.genomicsReport.documentId,
    );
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

  it("does not reset or enqueue a terminal canonical job when retrying a failed runtime-v2 task", async () => {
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

    expect(second).toEqual({ taskId: first.taskId, status: "failed" });
    expect(context.queues.molecularTumorBoard.drain()).toEqual([]);

    const canonicalJob = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, first.taskId),
    });
    expect(canonicalJob?.status).toBe("failed");
    expect(canonicalJob?.lastError).toBe("canonical failed");

    const task = await context.db.query.aiTasks.findFirst({
      where: (table, { eq }) => eq(table.id, first.taskId),
    });
    expect(task?.status).toBe("failed");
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
});
