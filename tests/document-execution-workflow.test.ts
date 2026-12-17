import type { WorkflowStep } from "cloudflare:workers";
import { randomUUID } from "node:crypto";
import {
  ensureDocumentExecution,
  workflowInstanceId,
} from "@workers/doc/dispatch";
import { executeDocumentWorkflow } from "@workers/doc/workflow";
import { reserveExecution } from "@workers/doc/workflow-run";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  biomarkerResults,
  documents,
  jobPaymentRecords,
  documentProcessingJobs as jobs,
  timelineEvents,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

const provider = vi.hoisted(() => ({
  transcribe: vi.fn(),
  structure: vi.fn(),
}));
vi.mock("@workers/doc/gemini", async (original) => ({
  ...(await original<typeof import("@workers/doc/gemini")>()),
  generateGeminiMarkdown: provider.transcribe,
}));
vi.mock("@google/genai", async (original) => ({
  ...(await original<typeof import("@google/genai")>()),
  GoogleGenAI: class {
    models = { generateContent: provider.structure };
  },
}));

let ctx: Awaited<ReturnType<typeof createTestContext>>;
let patient: string;
const starts = new Map<string, { jobId: string; generation: number }>();
const createBatch = vi.fn(
  async (
    items: { id: string; params: { jobId: string; generation: number } }[],
  ) => {
    for (const item of items) starts.set(item.id, item.params);
    return [];
  },
);
const source = {
  markdown: "Diagnosis: synthetic anemia.",
  summary: "Synthetic report",
  model: "flash",
  latencyMs: 1,
};
beforeEach(async () => {
  ctx = await createTestContext();
  Object.assign(globalThis, { __CLOUDFLARE_ENV__: ctx.env });
  Object.assign(ctx.env, {
    DOC_WORKFLOW_PERCENT: "100",
    DOCUMENT_WORKFLOW: { createBatch },
  });
  patient = randomUUID();
  const now = new Date();
  await ctx.db.insert(user).values({
    id: patient,
    name: "Fixture",
    email: patient + "@example.test",
    role: "admin",
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  starts.clear();
  createBatch.mockClear();
  provider.transcribe.mockReset().mockResolvedValue(source);
  provider.structure.mockReset().mockResolvedValue({
    text: JSON.stringify({
      entities: { diagnoses: ["Anemia"], medications: [], treatments: [] },
    }),
    candidates: [{ finishReason: "STOP" }],
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  Reflect.deleteProperty(globalThis, "__CLOUDFLARE_ENV__");
  ctx.dispose();
});
async function upload(label: string) {
  const { uploadPatientDocument } = await import(
    "~/lib/services/document-storage.server"
  );
  const receipt = await uploadPatientDocument({
    env: ctx.env,
    patientId: patient,
    actorId: patient,
    userRole: "admin",
    file: new File(["%PDF-1.4\n" + label], label + ".pdf", {
      type: "application/pdf",
    }),
  });
  const job = await ctx.db.query.documentProcessingJobs.findFirst({
    where: eq(jobs.documentId, receipt.documentId),
  });
  if (!job) throw new Error("missing job");
  return job;
}
function run(
  id: string,
  onSleep = (ms: number) => {
    vi.advanceTimersByTime(ms);
  },
) {
  const step = {
    do: async (...args: unknown[]) => (args.at(-1) as () => Promise<unknown>)(),
    sleep: async (_name: string, ms: number | string) =>
      onSleep(typeof ms === "number" ? ms : 5000),
  } as Pick<WorkflowStep, "do" | "sleep">;
  const instanceId = workflowInstanceId(id, 1);
  const payload = starts.get(instanceId);
  if (!payload) throw new Error("missing dispatch");
  return executeDocumentWorkflow(ctx.env, { instanceId, payload }, step);
}
const jobState = (id: string) =>
  ctx.db.query.documentProcessingJobs.findFirst({ where: eq(jobs.id, id) });

it("finishes a multi-date upload with the report date and no date review", async () => {
  provider.transcribe.mockResolvedValueOnce({
    ...source,
    markdown: [
      "Registration date: 2025-02-13",
      "Biopsy performed: 2025-02-14",
      "Report Date: 2025-02-18",
      "Hemoglobin: 9.8 g/dL",
    ].join("\n"),
  });
  provider.structure.mockResolvedValueOnce({
    text: JSON.stringify({
      documentDate: "2025-02-14",
      labResults: [
        { name: "Hemoglobin", value: 9.8, unit: "g/dL", date: "2025-02-13" },
      ],
      timelineEvents: [
        { title: "Biopsy", eventType: "test", eventDate: "2025-02-14" },
      ],
    }),
  });
  const job = await upload("lab-report-2025-02-22");
  await run(job.id);

  expect((await jobState(job.id))?.status).toBe("completed");
  expect(
    await ctx.db.query.documents.findFirst({
      where: eq(documents.id, job.documentId),
    }),
  ).toMatchObject({
    status: "ready",
    documentDate: "2025-02-18",
    documentDateSource: "document_date",
  });
  expect(
    await ctx.db.query.biomarkerResults.findFirst({
      where: eq(biomarkerResults.documentId, job.documentId),
    }),
  ).toMatchObject({
    observedAt: "2025-02-18",
    observedAtSource: "document_date",
  });
  expect(
    await ctx.db.query.timelineEvents.findFirst({
      where: eq(timelineEvents.documentId, job.documentId),
    }),
  ).toMatchObject({
    eventDate: "2025-02-14",
    eventDateSource: "entry_date",
  });
  expect(provider.structure).toHaveBeenCalledTimes(1);
});

it("starts a second paid upload nine seconds later while the first provider call is held for three minutes", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  let release!: () => void;
  let entered!: () => void;
  const started = new Promise<void>((r) => (entered = r));
  provider.transcribe.mockImplementationOnce(async () => {
    entered();
    await new Promise<void>((r) => (release = r));
    return source;
  });
  const a = await upload("a");
  const first = run(a.id);
  await started;
  try {
    vi.setSystemTime(Date.now() + 9000);
    const b = await upload("b");
    await run(b.id);
    const done = await jobState(b.id);
    expect(done?.status).toBe("completed");
    expect(
      done!.firstWorkAt!.getTime() - b.queuedAt.getTime(),
    ).toBeLessThanOrEqual(15000);
    expect((await jobState(a.id))?.status).toBe("processing");
    vi.setSystemTime(Date.now() + 171000);
  } finally {
    release();
    await first;
  }
  expect((await jobState(a.id))?.status).toBe("completed");
  expect(ctx.queues.document.drain()).toEqual([]);
});
it("reuses transcription on a 429, releases capacity during backoff and honors the provider delay", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const a = await upload("backoff");
  provider.structure.mockRejectedValueOnce(
    Object.assign(new Error("busy"), {
      status: 429,
      headers: new Headers({ "Retry-After": "17" }),
    }),
  );
  const sleep = vi.fn((ms: number) => {
    vi.setSystemTime(Date.now() + ms);
  });
  await run(a.id, sleep);
  expect(sleep).toHaveBeenCalledWith(17000);
  expect(provider.transcribe).toHaveBeenCalledTimes(1);
  expect(provider.structure).toHaveBeenCalledTimes(2);
  expect((await jobState(a.id))?.status).toBe("completed");
});
it("recovers a lost launch acknowledgement under one ID and skips terminal jobs", async () => {
  createBatch.mockImplementationOnce(async (items) => {
    for (const item of items) starts.set(item.id, item.params);
    throw new Error("lost_ack");
  });
  await expect(upload("lost")).rejects.toMatchObject({ statusCode: 202 });
  const [job] = await ctx.db
    .select()
    .from(jobs)
    .where(eq(jobs.patientId, patient));
  await Promise.all([
    ensureDocumentExecution(ctx.env, job!.id),
    ensureDocumentExecution(ctx.env, job!.id),
  ]);
  expect(starts.size).toBe(1);
  expect((await jobState(job!.id))?.dispatchAttempts).toBe(3);
  await run(job!.id);
  const count = createBatch.mock.calls.length;
  await ensureDocumentExecution(ctx.env, job!.id);
  expect(createBatch).toHaveBeenCalledTimes(count);
  expect(
    await ctx.db
      .select()
      .from(jobPaymentRecords)
      .where(eq(jobPaymentRecords.jobId, job!.id)),
  ).toHaveLength(1);
});
it("reclaims expired capacity and rejects a late response after archival", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const a = await upload("old");
  vi.setSystemTime(Date.now() + 9000);
  const b = await upload("new");
  ctx.env.DOC_WORKFLOW_CAPACITY = "1";
  expect(await reserveExecution(ctx.env, a.id, 1)).toBe("reserved");
  expect(await reserveExecution(ctx.env, b.id, 1)).toMatchObject({
    waitMs: expect.any(Number),
  });
  vi.setSystemTime(a.deadlineAt!.getTime() + 1);
  expect(await reserveExecution(ctx.env, b.id, 1)).toBe("reserved");
  provider.transcribe.mockImplementationOnce(async () => {
    await ctx.db
      .update(documents)
      .set({ status: "archived", statusVersion: 2 })
      .where(eq(documents.id, b.documentId));
    return source;
  });
  await run(b.id);
  expect(provider.structure).not.toHaveBeenCalled();
  expect(
    (
      await ctx.db.query.documents.findFirst({
        where: eq(documents.id, b.documentId),
      })
    )?.status,
  ).toBe("archived");
  expect(await ctx.db.query.documentStageReceipts.findMany()).toHaveLength(0);
});

it("exhausts one repeat of a 524 and makes the original record recoverable", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const job = await upload("timeout");
  provider.transcribe.mockRejectedValue(
    Object.assign(new Error("provider timeout"), { status: 524 }),
  );
  await run(job.id, (ms) => vi.setSystemTime(Date.now() + ms));
  expect(provider.transcribe).toHaveBeenCalledTimes(2);
  expect((await jobState(job.id))?.status).toBe("failed");
  expect(
    (
      await ctx.db.query.documents.findFirst({
        where: eq(documents.id, job.documentId),
      })
    )?.status,
  ).toBe("failed");
  expect(ctx.queues.ai.drain()).toHaveLength(0);
});
it("refuses to publish from a corrupt transcription checkpoint", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const job = await upload("damaged");
  provider.structure.mockRejectedValueOnce(
    Object.assign(new Error("unavailable"), { status: 503 }),
  );
  const checkpoints = await import("~/lib/database/schema");
  const sleep = async (ms: number) => {
    const receipt = await ctx.db.query.documentStageReceipts.findFirst({
      where: eq(checkpoints.documentStageReceipts.jobId, job.id),
    });
    if (!receipt) throw new Error("checkpoint missing");
    await ctx.env.R2.put(receipt.outputKey, "{}");
    vi.setSystemTime(Date.now() + ms);
  };
  await run(job.id, sleep);
  expect((await jobState(job.id))?.status).toBe("failed");
  expect(provider.structure).toHaveBeenCalledTimes(1);
});
it("opens review without calling the provider when external processing is disabled", async () => {
  const job = await upload("restricted");
  ctx.env.PHI_AI_PROCESSING_APPROVED = "false";
  await run(job.id);
  expect((await jobState(job.id))?.status).toBe("needs_manual_review");
  expect(provider.transcribe).not.toHaveBeenCalled();
  expect(provider.structure).not.toHaveBeenCalled();
});
it("settles a rejected credential without retrying", async () => {
  const job = await upload("credential");
  provider.transcribe.mockRejectedValueOnce(
    Object.assign(new Error("invalid key"), { status: 401 }),
  );
  await run(job.id);
  expect((await jobState(job.id))?.status).toBe("failed");
  expect(provider.transcribe).toHaveBeenCalledTimes(1);
});

it("keeps an authorized upload when attaching its payment receipt fails", async () => {
  await ctx.env.DB.prepare(
    "CREATE TRIGGER lose_payment_attachment BEFORE UPDATE OF payment_record_id ON document_upload_attempts WHEN NEW.payment_record_id IS NOT NULL BEGIN SELECT RAISE(FAIL,'receipt unavailable'); END",
  ).run();
  const job = await upload("receipt");
  await run(job.id);
  expect((await jobState(job.id))?.status).toBe("completed");
  expect(
    await ctx.db.query.jobPaymentRecords.findMany({
      where: eq(jobPaymentRecords.jobId, job.id),
    }),
  ).toHaveLength(1);
});
it("ignores retry and failure callbacks from an older attempt", async () => {
  const job = await upload("late");
  await reserveExecution(ctx.env, job.id, 1);
  await ctx.db
    .update(jobs)
    .set({ status: "processing", attempts: 2 })
    .where(eq(jobs.id, job.id));
  const { releaseForRetry } = await import("@workers/doc/workflow-run");
  const { failWorkflowExecution } = await import("@workers/doc/dispatch");
  expect(
    await releaseForRetry(
      ctx.env,
      job.id,
      1,
      1,
      Object.assign(new Error("busy"), { status: 429 }),
    ),
  ).toBeNull();
  await failWorkflowExecution(ctx.env, job.id, 1, 1);
  const current = await jobState(job.id);
  expect(current?.status).toBe("processing");
  expect(current?.reservationUntil).toBeTruthy();
});
it("does not enqueue a second logical AI task on publication repair", async () => {
  const job = await upload("replay");
  await run(job.id);
  expect(ctx.queues.ai.drain()).toHaveLength(1);
  await ctx.db
    .update(jobs)
    .set({ publicationPending: true })
    .where(eq(jobs.id, job.id));
  const { repairWorkflowPublications } = await import(
    "@workers/doc/publication-repair"
  );
  await repairWorkflowPublications(ctx.env);
  expect(ctx.queues.ai.drain()).toHaveLength(0);
  expect((await jobState(job.id))?.publicationPending).toBe(false);
});
it("reuses only a compatible, intact transcription from the preceding clinical date review", async () => {
  const job = await upload("date-confirmation");
  await run(job.id);
  const { documentInsights, documentStageReceipts } = await import(
    "~/lib/database/schema"
  );
  const { digestText, transcriptionContract, reuseDateTranscription } =
    await import("@workers/doc/date-transcription");
  await ctx.db
    .update(documentInsights)
    .set({
      insightMetadata: JSON.stringify({
        schemaVersion: 1,
        manualReviewReason: "missing_clinical_dates",
        needsManualReview: true,
      }),
    })
    .where(eq(documentInsights.jobId, job.id));
  const input = JSON.stringify([
    "checksum",
    "en",
    "title",
    "application/pdf",
    "gemini_pdf",
    1,
  ]);
  await ctx.env.DB.prepare(
    "UPDATE document_stage_receipts SET input_digest=? WHERE job_id=? AND stage='transcription'",
  )
    .bind(
      await digestText(JSON.stringify([transcriptionContract(), input])),
      job.id,
    )
    .run();
  const message = {
    patientId: patient,
    documentId: job.documentId,
    jobId: "authorized-date-command",
  };
  expect(await reuseDateTranscription(ctx.env, message, input)).toMatchObject({
    markdown: source.markdown,
  });
  expect(
    await reuseDateTranscription(ctx.env, message, input + "changed"),
  ).toBeNull();
  const receipt = await ctx.db.query.documentStageReceipts.findFirst({
    where: eq(documentStageReceipts.stage, "transcription"),
  });
  await ctx.env.R2.put(receipt!.outputKey, "damaged");
  expect(await reuseDateTranscription(ctx.env, message, input)).toBeNull();
});
it("preserves a follow-up claim when the queue acknowledgement is lost", async () => {
  const { aiTasks } = await import("~/lib/database/schema");
  ctx.env.LLM_JOB_RUNTIME_V2_AI = "false";
  vi.spyOn(ctx.env.AI_QUEUE!, "send").mockImplementationOnce(async () => {
    await ctx.db
      .update(aiTasks)
      .set({ status: "processing", attempts: 1, startedAt: new Date() });
    throw new Error("lost_ack");
  });
  const job = await upload("accepted-followup");
  await run(job.id);
  expect(await ctx.db.query.aiTasks.findFirst()).toMatchObject({
    status: "processing",
    attempts: 1,
  });
});

it("sends a metadata-only transcription to review before publishing the document", async () => {
  const job = await upload("metadata-only");
  provider.transcribe.mockResolvedValueOnce({
    ...source,
    markdown: "",
    summary: "Laboratory report",
  });
  await run(job.id);
  expect((await jobState(job.id))?.status).toBe("needs_manual_review");
  expect(provider.structure).not.toHaveBeenCalled();
  const doc = await ctx.db.query.documents.findFirst({
    where: eq(documents.id, job.documentId),
  });
  expect(doc?.status).toBe("manual_review");
  expect(ctx.queues.ai.drain()).toHaveLength(0);
});

it.each(["document", "account"] as const)(
  "erases an unpublished R2 candidate after %s removal",
  async (kind) => {
    const { documentStageCandidates } = await import("~/lib/database/schema");
    const {
      prepareDocumentArtifactDeletion,
      commitDocumentArtifactDeletion,
      processArtifactDeletionJob,
    } = await import("~/lib/services/artifact-deletion.server");
    const job = await upload(kind);
    await ctx.env.DB.prepare(
      "CREATE TRIGGER stop_stage BEFORE INSERT ON document_stage_receipts BEGIN SELECT RAISE(ABORT, 'injected receipt failure'); END",
    ).run();
    await run(job.id);
    const [candidate] = await ctx.db.select().from(documentStageCandidates);
    if (!candidate) throw new Error("checkpoint candidate missing");
    expect(await ctx.env.R2.head(candidate.outputKey)).toBeTruthy();
    // Simulate a pre-0097 upload interrupted before it could register its key.
    const historicalKey = `insights/${patient}/${job.documentId}/stages/${job.id}/1/old.json`;
    await ctx.env.R2.put(historicalKey, "historical");
    const neighborKey = `insights/${patient}/${job.documentId}/stages/${job.id}-other/1/kept.json`;
    await ctx.env.R2.put(neighborKey, "retain");
    for (let i = 0; i < 250; i++)
      await ctx.env.R2.put(`${historicalKey}-${i}`, "historical");
    let jobId = `account:${patient}`;
    if (kind === "account") {
      await ctx.db.delete(user).where(eq(user.id, patient));
    } else {
      jobId = await prepareDocumentArtifactDeletion(ctx.db, job.documentId);
      await commitDocumentArtifactDeletion(ctx.db, {
        jobId,
        patientId: patient,
        documentId: job.documentId,
      });
    }
    const input = { db: ctx.db, r2: ctx.env.R2, jobId };
    expect(await processArtifactDeletionJob(input)).toBe("pending");
    expect(
      await processArtifactDeletionJob({
        ...input,
        now: new Date(candidate.cleanupAfter.getTime() + 1000),
      }),
    ).toBe("completed");
    expect(await ctx.env.R2.head(candidate.outputKey)).toBeNull();
    expect(await ctx.env.R2.head(historicalKey)).toBeNull();
    expect(await ctx.env.R2.head(`${historicalKey}-249`)).toBeNull();
    expect(await ctx.env.R2.head(neighborKey)).toBeTruthy();
    expect(await ctx.db.select().from(documentStageCandidates)).toEqual([]);
  },
);

it("backs off saturated capacity checks within the waiting job deadline", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const job = await upload("saturation");
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  ctx.env.DOC_WORKFLOW_CAPACITY = "0";
  const waits: number[] = [];
  await run(job.id, (ms) => {
    waits.push(ms);
    vi.setSystemTime(Date.now() + ms);
  });
  expect(waits).toHaveLength(34);
  expect(Math.max(...waits)).toBeLessThanOrEqual(30000);
  expect(Date.now()).toBe(job.deadlineAt?.getTime());
  expect((await jobState(job.id))?.status).toBe("failed");
  expect(provider.transcribe).not.toHaveBeenCalled();
});

it("repairs healthy publications behind a page of persistently failing records", async () => {
  const { repairWorkflowPublications } = await import(
    "@workers/doc/publication-repair"
  );
  const job = await upload("repair-page");
  for (let i = 0; i <= 25; i++) {
    await ctx.db.insert(jobs).values({
      ...job,
      id: i === 25 ? "healthy" : `blocked-${i}`,
      status: "failed",
      publicationPending: true,
      updatedAt: new Date(1_000 * (i + 1)),
    });
  }
  await ctx.env.DB.prepare(
    "CREATE TRIGGER block_publication BEFORE UPDATE OF publication_pending ON document_processing_jobs WHEN NEW.id LIKE 'blocked-%' AND NEW.publication_pending=0 BEGIN SELECT RAISE(ABORT,'injected repair failure'); END",
  ).run();
  await repairWorkflowPublications(ctx.env);
  expect((await jobState("healthy"))?.publicationPending).toBe(true);
  await repairWorkflowPublications(ctx.env);
  expect((await jobState("healthy"))?.publicationPending).toBe(false);
});

it("resumes an upload interrupted before payment on replay of the original request", async () => {
  const { documentUploadAttempts } = await import("~/lib/database/schema");
  const job = await upload("prepayment");
  await ctx.db
    .delete(jobPaymentRecords)
    .where(eq(jobPaymentRecords.jobId, job.id));
  await ctx.db
    .update(jobs)
    .set({ firstDispatchAt: null, lastDispatchAttemptAt: null })
    .where(eq(jobs.id, job.id));
  await ctx.db
    .update(documentUploadAttempts)
    .set({ status: "binary_stored", paymentRecordId: null })
    .where(eq(documentUploadAttempts.jobId, job.id));
  starts.clear();
  await expect(upload("prepayment")).rejects.toMatchObject({ statusCode: 202 });
  await ensureDocumentExecution(ctx.env, job.id);
  await run(job.id);
  expect((await jobState(job.id))?.status).toBe("completed");
  expect(
    await ctx.db.query.jobPaymentRecords.findMany({
      where: eq(jobPaymentRecords.jobId, job.id),
    }),
  ).toHaveLength(1);
});
