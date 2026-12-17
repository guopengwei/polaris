import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  clinicalTrialMatches,
  llmJobs,
  trialMatchingJobs,
  user,
} from "~/lib/database/schema";
import { trialRunSelection } from "~/lib/services/trial-matching/selection.server";
import { loader } from "~/routes/api/patients.$patientId.trial-candidate-assessments.$assessmentId.status";
import { createTestContext } from "./utils/test-env";

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: async () => ({ user: { id: "actor" } }),
}));
vi.mock("~/lib/services/patient-access.server", () => ({
  assertPatientCapability: vi.fn(),
}));

describe("single-trial status and selected publication", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const patientId = "patient-single-trial";
  const jobId = "trial-new";
  const now = new Date();
  const global = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: unknown;
  };
  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    global.__CLOUDFLARE_ENV__ = context.env;
    await context.db.insert(user).values({
      id: patientId,
      email: "trials@example.com",
      name: "Synthetic test",
      emailVerified: true,
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });
  });
  afterAll(() => {
    delete global.__CLOUDFLARE_ENV__;
    context?.dispose();
  });
  const poll = (patient = patientId, query = "?single=1") =>
    loader({
      params: { patientId: patient, assessmentId: jobId },
      request: new Request(`https://polaris.test/status${query}`),
    } as never);
  it("only reports success for the exact completed operation and intact publication", async () => {
    const { db } = context;
    await db.insert(llmJobs).values({
      id: jobId,
      worker: "trial-matcher",
      jobType: "single-trial-assessment",
      patientId,
      queuedAt: now,
      availableAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await expect(poll()).resolves.toMatchObject({
      data: { assessmentId: jobId, status: "queued" },
    });
    await expect(poll("different")).rejects.toMatchObject({ status: 404 });
    await expect(poll(patientId, "")).rejects.toMatchObject({ status: 404 });
    for (const status of [
      "processing",
      "canceled",
      "failed",
      "completed",
    ] as const) {
      await db.update(llmJobs).set({ status }).where(eq(llmJobs.id, jobId));
      await expect(poll()).resolves.toMatchObject({
        data: { status: status === "processing" ? status : "failed" },
      });
    }
    const published = {
      patientId,
      requestedBy: patientId,
      contextHash: "scope",
      status: "completed" as const,
      matchCount: 1,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    };
    await db.insert(trialMatchingJobs).values({ ...published, id: jobId });
    await expect(poll()).resolves.toMatchObject({ data: { status: "failed" } });
    await db.insert(clinicalTrialMatches).values({
      patientId,
      id: "trial",
      nctId: "NCT00000001",
      resultSetId: jobId,
      trialTitle: "Synthetic study",
      contextHash: "scope",
      decision: "Not Assessed",
      rankingScore: 0,
      matchedAt: now,
      createdAt: now,
    });
    await expect(poll()).resolves.toMatchObject({
      data: { status: "completed", assessmentId: jobId, destination: null },
    });
    await db.insert(trialMatchingJobs).values({
      ...published,
      id: "created-later",
      createdAt: new Date(now.getTime() + 5000),
      completedAt: new Date(now.getTime() - 5000),
    });
    await expect(
      trialRunSelection(
        new Request("https://polaris.test/dashboard/trials"),
        patientId,
      ),
    ).resolves.toMatchObject({
      job: { id: jobId },
      publishedJob: { id: jobId },
    });
  });
});
