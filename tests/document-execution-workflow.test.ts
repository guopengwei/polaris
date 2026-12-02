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
  documents,
  jobPaymentRecords,
  documentProcessingJobs as jobs,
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
  expect(await reserveExecution(ctx.env, b.id, 1)).toBe("waiting");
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
