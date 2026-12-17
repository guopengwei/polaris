import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  resolveProxyContext: vi.fn(),
  getLatestTrialMatchingJob: vi.fn(),
  getLatestCompletedTrialMatchingJob: vi.fn(),
  getPatientTrialDetail: vi.fn(),
  getPatientTrialMatchById: vi.fn(),
  getPublishedPatientTrialMatchById: vi.fn(),
  triggerSingleTrialAssessment: vi.fn(),
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mocks.requireUser,
}));

vi.mock("~/lib/services/proxy-patient.server", () => ({
  resolveProxyContext: mocks.resolveProxyContext,
}));

vi.mock("~/lib/services/trial-matching.worker.server", () => ({
  getLatestTrialMatchingJob: mocks.getLatestTrialMatchingJob,
  getLatestCompletedTrialMatchingJob: mocks.getLatestCompletedTrialMatchingJob,
  triggerSingleTrialAssessment: mocks.triggerSingleTrialAssessment,
}));

vi.mock("~/lib/services/clinical-trials.server", () => ({
  getPatientTrialDetail: mocks.getPatientTrialDetail,
  getPatientTrialMatchById: mocks.getPatientTrialMatchById,
  getPublishedPatientTrialMatchById: mocks.getPublishedPatientTrialMatchById,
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

import {
  action as managedAction,
  loader as managedLoader,
} from "~/routes/dashboard/managed-patients.$proxyPatientId/trials.$nctId";
import {
  action as patientAction,
  loader as patientLoader,
} from "~/routes/dashboard/trials.$nctId";

const publishedJob = {
  id: "published-run",
  status: "completed",
  contextHash: "published-context",
  promptVersion: 2,
  schemaVersion: 3,
};

function detailRequest(path: string) {
  return new Request(`https://polaris.test${path}`);
}

function assessmentRequest(path: string) {
  const formData = new FormData();
  formData.set("_intent", "assess-trial");
  formData.set("trialId", "trial-1");
  return new Request(`https://polaris.test${path}`, {
    method: "POST",
    body: formData,
  });
}

describe("trial detail publication scope", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getLatestTrialMatchingJob.mockResolvedValue({
      id: "failed-rerun",
      status: "failed",
      contextHash: "failed-context",
      promptVersion: 2,
      schemaVersion: 3,
    });
    mocks.getLatestCompletedTrialMatchingJob.mockResolvedValue(publishedJob);
    mocks.getPatientTrialDetail.mockImplementation(
      async (_patientId, _nctId, scope) =>
        scope?.resultSetId === publishedJob.id
          ? {
              id: "trial-1",
              nctId: "NCT06293898",
              title: "Visible trial",
            }
          : null,
    );
    mocks.getPublishedPatientTrialMatchById.mockResolvedValue({
      id: "trial-1",
      nctId: "NCT06293898",
    });
    mocks.triggerSingleTrialAssessment.mockResolvedValue({
      jobId: "assessment-job",
    });
    mocks.resolveProxyContext.mockResolvedValue({
      proxyPatient: { id: "patient-1", name: "Managed Patient" },
      billingUserId: "caregiver-1",
    });
  });

  it("uses the selected run and refuses substitution on a missing receipt", async () => {
    mocks.requireUser.mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    });
    const args = {
      params: { nctId: "NCT06293898" },
      request: detailRequest(
        "/dashboard/trials/NCT06293898?trialRun=published-run",
      ),
    };
    await patientLoader(args as never);
    expect(mocks.getLatestCompletedTrialMatchingJob).toHaveBeenCalledWith(
      "patient-1",
      "published-run",
    );
    mocks.getLatestCompletedTrialMatchingJob.mockResolvedValueOnce(null);
    await expect(patientLoader(args as never)).rejects.toMatchObject({
      status: 404,
    });
    expect(mocks.getPatientTrialDetail).toHaveBeenCalledTimes(1);
  });

  it("opens a patient card from the last completed publication after a failed rerun", async () => {
    mocks.requireUser.mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    });

    await expect(
      patientLoader({
        params: { nctId: "NCT06293898" },
        request: detailRequest("/dashboard/trials/NCT06293898"),
      } as never),
    ).resolves.toMatchObject({
      data: expect.objectContaining({ nctId: "NCT06293898" }),
    });
  });

  it("opens a managed-patient card from the last completed publication after a failed rerun", async () => {
    mocks.requireUser.mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_oncologist" },
    });

    await expect(
      managedLoader({
        params: { proxyPatientId: "proxy-1", nctId: "NCT06293898" },
        request: detailRequest(
          "/dashboard/managed-patients/proxy-1/trials/NCT06293898",
        ),
      } as never),
    ).resolves.toMatchObject({
      data: expect.objectContaining({ nctId: "NCT06293898" }),
    });
  });

  it("assesses the published patient trial rather than the newest failed result set", async () => {
    mocks.requireUser.mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    });

    await patientAction({
      params: { nctId: "NCT06293898" },
      request: assessmentRequest("/dashboard/trials/NCT06293898"),
      context: { cloudflare: { env: {} } },
    } as never);

    expect(mocks.getPublishedPatientTrialMatchById).toHaveBeenCalledWith(
      "patient-1",
      "trial-1",
      expect.objectContaining({ resultSetId: publishedJob.id }),
    );
  });

  it("assesses the published managed-patient trial rather than the newest failed result set", async () => {
    mocks.requireUser.mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_oncologist" },
    });

    await managedAction({
      params: { proxyPatientId: "proxy-1", nctId: "NCT06293898" },
      request: assessmentRequest(
        "/dashboard/managed-patients/proxy-1/trials/NCT06293898",
      ),
      context: { cloudflare: { env: {} } },
    } as never);

    expect(mocks.getPublishedPatientTrialMatchById).toHaveBeenCalledWith(
      "patient-1",
      "trial-1",
      expect.objectContaining({ resultSetId: publishedJob.id }),
    );
  });
});
