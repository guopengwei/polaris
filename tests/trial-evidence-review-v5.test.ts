import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  patientContextSnapshots,
  patientEvidenceReviewEvents,
  patientProfiles,
  user,
} from "~/lib/database/schema";
import { serializePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import {
  constructPatientEvidenceManifest,
  createTrialCandidateAssessmentStore,
  runTrialCandidateAssessment,
} from "~/lib/trial-candidate-assessment";
import { action } from "~/routes/api/patients.$patientId.trial-candidate-assessments.$assessmentId.evidence-reviews";
import { createTestContext } from "./utils/test-env";

const mocks = vi.hoisted(() => ({
  snapshot: vi.fn(),
  schedule: vi.fn(),
  actor: { id: "patient", role: "patient" },
}));
vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(async () => ({ user: mocks.actor })),
}));
vi.mock("~/lib/services/patient-context.server", () => ({
  ensureLatestSnapshot: mocks.snapshot,
}));
vi.mock("~/lib/services/trial-candidate-assessment-request.server", () => ({
  scheduleCurrentTrialCandidateAssessment: mocks.schedule,
}));
let context: Awaited<ReturnType<typeof createTestContext>>;
const runtime = globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env };
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  runtime.__CLOUDFLARE_ENV__ = context.env;
  vi.clearAllMocks();
});
afterEach(() => {
  context.dispose();
  delete runtime.__CLOUDFLARE_ENV__;
});
it("reviews evidence from a real persisted v5 assessment and rejects source drift", async () => {
  const now = new Date();
  await context.db.insert(user).values({
    id: "patient",
    name: "Patient",
    email: "v5@example.test",
    role: "patient",
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(patientProfiles).values({
    patientId: "patient",
    primaryDiagnosis: "Non-small cell lung cancer",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(patientContextSnapshots).values({
    id: "snapshot",
    patientId: "patient",
    snapshotLevel: "full",
    inputHash: "hash",
    documentCount: 0,
    summary: "Evidence",
    metadata: serializePatientSnapshotMetadata({
      condition: {
        label: "Non-small cell lung cancer",
        source: "profile",
        selectionRule: "explicit_profile",
      },
    }),
    generatedAt: now,
    lastAccessedAt: now,
    createdAt: now,
  });
  const snapshot = await context.db.query.patientContextSnapshots.findFirst();
  if (!snapshot) throw new Error("missing fixture");
  mocks.snapshot.mockResolvedValue(snapshot);
  const manifest = await constructPatientEvidenceManifest({
    db: context.db,
    contextSnapshot: snapshot,
  });
  const assessment = runTrialCandidateAssessment({
    assessmentId: "assessment",
    createdAt: now.toISOString(),
    contractVersion: "trial-candidate-assessment/5",
    snapshot: manifest.snapshot,
    sources: [],
    registryVersions: [],
    policyVersions: {
      conflict: "conflict/1",
      ranking: "ranking/4",
      portfolio: "portfolio/2",
      terminology: "terminology/1",
      discovery: "discovery-fit/3",
      patientEvidence: "patient-evidence-manifest/3",
      studyScope: "oncology-study-scope/1",
      eligibilityParser: "eligibility-parser/2",
      clinicalRelevance: "clinical-relevance/2",
      screeningOutlook: "screening-outlook/2",
      siteProximity: "site-proximity/1",
    },
  });
  await createTrialCandidateAssessmentStore({
    db: context.db,
    artifacts: context.env.R2,
  }).publish({
    assessment: {
      ...assessment,
      discoveryCoverage: {
        discovered: 0,
        scopeExcluded: 0,
        assessed: 0,
        deferred: 0,
        overrideRetained: 0,
      },
    },
    discoveredRegistryVersions: [],
    discoveryDecisions: [],
  });
  const evidence = manifest.snapshot.evidence.find(
    (fact) =>
      fact.sourceDigest && fact.sourceId && fact.contradiction === "none",
  );
  if (!evidence) throw new Error("missing governed evidence");
  const review = (
    idempotencyKey: string,
    sourceDigest = evidence.sourceDigest,
  ) =>
    action({
      params: { patientId: "patient", assessmentId: assessment.id },
      request: new Request("https://polaris.test/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          evidenceId: evidence.id,
          sourceDigest,
          decision: "verify",
          reason: "Confirmed against source",
        }),
      }),
      context: {},
    } as never);
  const response = await review("review-once");
  expect(response.init?.status).toBe(201);
  expect(
    await context.db.query.patientEvidenceReviewEvents.findFirst(),
  ).toMatchObject({
    assessmentId: "assessment",
    evidenceId: evidence.id,
    decision: "verify",
  });
  expect((await review("review-once")).init?.status).toBe(200);
  expect(
    await context.db.select().from(patientEvidenceReviewEvents),
  ).toHaveLength(1);
  expect((await review("drift", `sha256:${"f".repeat(64)}`)).init?.status).toBe(
    409,
  );
  expect(mocks.schedule).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ patientId: "patient" }),
  );
  await context.db
    .update(patientProfiles)
    .set({ primaryDiagnosis: "Changed diagnosis" })
    .where(eq(patientProfiles.patientId, "patient"));
  expect((await review("changed-source")).init?.status).toBe(409);
});
