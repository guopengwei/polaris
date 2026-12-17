import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  resolveProxyContext: vi.fn(),
  canRequestCurrentTrialCandidateAssessment: vi.fn(),
  scheduleCurrentTrialCandidateAssessment: vi.fn(),
  triggerTrialMatchingJob: vi.fn(),
  ensureFeatureAccess: vi.fn(),
  withAuditLog: vi.fn(),
}));

vi.mock("@workers/shared/bindings", () => ({
  getRuntimeEnv: vi.fn(() => ({})),
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mocks.requireUser,
}));

vi.mock("~/lib/services/proxy-patient.server", () => ({
  getProxyPatientName: vi.fn(),
  resolveProxyContext: mocks.resolveProxyContext,
}));

vi.mock("~/lib/services/trial-candidate-assessment-request.server", () => ({
  canRequestCurrentTrialCandidateAssessment:
    mocks.canRequestCurrentTrialCandidateAssessment,
  scheduleCurrentTrialCandidateAssessment:
    mocks.scheduleCurrentTrialCandidateAssessment,
}));

vi.mock("~/lib/services/trial-matching.worker.server", () => ({
  getLatestCompletedTrialMatchingJob: vi.fn(),
  getLatestTrialMatchingJob: vi.fn(),
  triggerSingleTrialAssessment: vi.fn(),
  triggerTrialMatchingJob: mocks.triggerTrialMatchingJob,
}));

vi.mock("~/lib/services/clinical-trials.server", () => ({
  buildTrialShareSummary: vi.fn(),
  getPublishedPatientTrialMatchById: vi.fn(),
  getPublishedPatientTrialMatches: vi.fn(),
}));

vi.mock("~/lib/services/support-workspace-features.server", () => ({
  ensureFeatureAccess: mocks.ensureFeatureAccess,
  withAuditLog: mocks.withAuditLog,
}));

vi.mock("~/lib/database/db.server", () => ({
  db: { query: { patientProfiles: { findFirst: vi.fn() } } },
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution: vi.fn(async () => ({
    language: "en",
    requestedLanguage: "en",
    source: "account",
    fallbackReason: null,
  })),
}));

vi.mock("~/lib/i18n/language-observability.server", () => ({
  recordAiLanguageResolution: vi.fn(),
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn(async () => ({ language: "en" })),
}));

vi.mock("~/routes/dashboard/trials", () => ({
  default: () => null,
  meta: () => [],
}));

import { db } from "~/lib/database/db.server";
import { action } from "~/routes/dashboard/managed-patients.$proxyPatientId/trials";
import { action as supportAction } from "~/routes/dashboard/support.patients.$patientId/trials";

function request() {
  const formData = new FormData();
  formData.set("_intent", "start-trial-matching");
  return new Request(
    "https://polaris.test/dashboard/managed-patients/proxy-1/trials",
    { method: "POST", body: formData },
  );
}

describe("managed-patient trial assessment action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.resolveProxyContext.mockResolvedValue({
      proxyPatient: { id: "proxy-1", name: "Managed Patient" },
      billingUserId: "caregiver-1",
    });
    mocks.scheduleCurrentTrialCandidateAssessment.mockResolvedValue({
      assessmentId: "assessment-current-1",
      jobId: "assessment-current-1",
      status: "queued",
      cached: false,
    });
    mocks.triggerTrialMatchingJob.mockResolvedValue({ jobId: "legacy-job-1" });
    mocks.ensureFeatureAccess.mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_oncologist" },
      patientId: "patient-1",
      canManage: true,
    });
    mocks.withAuditLog.mockImplementation(async (_options, callback) =>
      callback(),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("generates a current assessment for an authorized oncology caregiver", async () => {
    mocks.requireUser.mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_oncologist" },
    });
    mocks.canRequestCurrentTrialCandidateAssessment.mockReturnValue(true);

    const response = (await action({
      request: request(),
      params: { proxyPatientId: "proxy-1" },
      context: { cloudflare: { env: {} } },
    } as never)) as { data: Record<string, unknown> };

    expect(mocks.scheduleCurrentTrialCandidateAssessment).toHaveBeenCalledWith(
      db,
      {
        patientId: "proxy-1",
        actorId: "caregiver-1",
        actorRole: "caregiver_oncologist",
      },
    );
    expect(mocks.triggerTrialMatchingJob).not.toHaveBeenCalled();
    expect(response.data).toMatchObject({
      success: true,
      assessmentId: "assessment-current-1",
      assessmentFormat: "current",
    });
  });

  it("keeps the legacy refresh path for a support caregiver", async () => {
    mocks.requireUser.mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    });
    mocks.canRequestCurrentTrialCandidateAssessment.mockReturnValue(false);

    const response = (await action({
      request: request(),
      params: { proxyPatientId: "proxy-1" },
      context: { cloudflare: { env: {} } },
    } as never)) as { data: Record<string, unknown> };

    expect(
      mocks.scheduleCurrentTrialCandidateAssessment,
    ).not.toHaveBeenCalled();
    expect(mocks.triggerTrialMatchingJob).toHaveBeenCalled();
    expect(response.data).toMatchObject({
      success: true,
      jobId: "legacy-job-1",
      assessmentFormat: "legacy",
    });
  });

  it.each([5, 15, 5])(
    "generates a support assessment with the selected limit %i",
    async (limit) => {
      mocks.canRequestCurrentTrialCandidateAssessment.mockReturnValue(true);
      const formData = new FormData();
      formData.set("assessmentLimit", String(limit));

      const response = (await supportAction({
        request: new Request(
          "https://polaris.test/dashboard/support/patients/patient-1/trials",
          { method: "POST", body: formData },
        ),
        params: { patientId: "patient-1" },
      } as never)) as { data: Record<string, unknown> };

      expect(
        mocks.scheduleCurrentTrialCandidateAssessment,
      ).toHaveBeenCalledWith(db, {
        patientId: "patient-1",
        assessmentLimit: limit,
        actorId: "caregiver-1",
        actorRole: "caregiver_oncologist",
      });
      expect(mocks.triggerTrialMatchingJob).not.toHaveBeenCalled();
      expect(response.data).toMatchObject({
        success: true,
        assessmentId: "assessment-current-1",
        assessmentFormat: "current",
      });
    },
  );

  it("reports unavailable current generation without falling back to legacy matching", async () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.requireUser.mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_oncologist" },
    });
    mocks.canRequestCurrentTrialCandidateAssessment.mockReturnValue(true);
    mocks.scheduleCurrentTrialCandidateAssessment.mockRejectedValue(
      new Error("current-trial-assessment-source-admission-required"),
    );

    const response = (await action({
      request: request(),
      params: { proxyPatientId: "proxy-1" },
      context: { cloudflare: { env: {} } },
    } as never)) as { data: Record<string, unknown> };

    expect(mocks.triggerTrialMatchingJob).not.toHaveBeenCalled();
    expect(errorLog).toHaveBeenCalled();
    expect(response.data).toMatchObject({
      success: false,
      error:
        "Current assessments are temporarily unavailable. Please try again later.",
    });
  });
});
