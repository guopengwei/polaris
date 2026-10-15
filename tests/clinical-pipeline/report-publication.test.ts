import { upsertSecondOpinion } from "@workers/second-opinion/shared";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  patientContextSnapshots,
  releaseContracts,
  releaseSets,
  secondOpinionReports,
  user,
} from "~/lib/database/schema";
import { serializePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import { createTestContext } from "../utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
const runtime = globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env };
const now = new Date("2026-10-14T15:00:00Z");
const _command = {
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
  await context.db.insert(patientContextSnapshots).values({
    id: "audit-snapshot",
    patientId: "audit-patient",
    snapshotLevel: "patient",
    inputHash: "audit-hash-0000000000000000",
    documentCount: 1,
    summary: "Synthetic fixture",
    metadata: serializePatientSnapshotMetadata({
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

it("preserves historical second opinions and PDFs across forced generations", async () => {
  const payload = {
    assessmentStatus: "assessed" as const,
    executiveSummary: "Original report",
    overallConfidence: "moderate" as const,
    diagnosticCertainty: {
      assessment: "moderate",
      confidence: "moderate",
      explanation: "Synthetic evidence",
      differentialDiagnoses: [],
      recommendedTests: [],
      diagnosticQuality: "Adequate",
    },
    treatmentReview: {
      currentApproachAssessment: "Review current approach",
      alignmentWithStandards: "Needs discussion",
      alternativeOptions: [],
      clinicalTrialMatching: [],
      emergingTherapies: [],
    },
    gapsIdentified: [],
    redFlags: [],
    questionsForOncologist: [],
    patientActions: [],
    candidAssessment: "Needs review",
    keyTakeaways: ["Review sources"],
  };
  const input = {
    executionId: "original-generation",
    patientId: "audit-patient",
    guidelineId: "fixture-guideline",
    contextHash: "audit-hash-0000000000000000",
    questionHash: "same-question",
    questions: [],
    payload,
    latencyMs: 10,
    language: "en",
    versions: { promptVersion: 1, schemaVersion: 1 },
  };
  const routeContext = { env: context.env } as never;
  const logger = { info: vi.fn() } as never;
  const first = await upsertSecondOpinion(routeContext, input as never, logger);
  await context.db
    .update(secondOpinionReports)
    .set({ pdfKey: "reports/old-content.pdf" })
    .where(eq(secondOpinionReports.id, first.id));
  const replacement = await upsertSecondOpinion(
    routeContext,
    {
      ...input,
      executionId: "replacement-generation",
      payload: { ...payload, executiveSummary: "Changed report" },
    } as never,
    logger,
  );
  expect(replacement.id).not.toBe(first.id);
  expect(JSON.parse(replacement.report).executiveSummary).toBe(
    "Changed report",
  );
  expect(replacement.pdfKey).toBeNull();
  const original = await context.db.query.secondOpinionReports.findFirst({
    where: eq(secondOpinionReports.id, first.id),
  });
  expect(JSON.parse(original?.report ?? "{}").executiveSummary).toBe(
    "Original report",
  );
  expect(original?.pdfKey).toBe("reports/old-content.pdf");
  expect(await context.db.select().from(secondOpinionReports)).toHaveLength(2);
  const retry = await upsertSecondOpinion(
    routeContext,
    {
      ...input,
      executionId: "replacement-generation",
      payload: {
        ...payload,
        executiveSummary: "A retry must not rewrite published content",
      },
    } as never,
    logger,
  );
  expect(retry.id).toBe(replacement.id);
  expect(JSON.parse(retry.report).executiveSummary).toBe("Changed report");
});
