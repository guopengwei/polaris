import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/services/patient-access.server", () => ({
  assertPatientAccess: vi.fn(),
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution: vi.fn(),
}));

vi.mock("~/lib/services/user-language.server", () => ({
  getUserLanguage: vi.fn(),
}));

vi.mock("~/lib/queries/guidelines.server", () => ({
  fetchGuidelineJobs: vi.fn(),
}));

vi.mock("~/lib/services/trial-matching.worker.server", () => ({
  getLatestTrialMatchingJob: vi.fn(),
}));

import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { fetchGuidelineJobs } from "~/lib/queries/guidelines.server";
import { assertPatientAccess } from "~/lib/services/patient-access.server";
import { getLatestTrialMatchingJob } from "~/lib/services/trial-matching.worker.server";
import { getUserLanguage } from "~/lib/services/user-language.server";
import { requireUser } from "~/middlewares/auth-guard";
import { loader as guidelinePollLoader } from "~/routes/api/poll.guideline-jobs";
import { loader as trialPollLoader } from "~/routes/api/poll.trial-jobs";

describe("poll job APIs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    } as never);
    vi.mocked(resolveEffectiveAiLanguageResolution).mockResolvedValue({
      language: "en",
    } as never);
    vi.mocked(getUserLanguage).mockResolvedValue("en" as never);
    vi.mocked(fetchGuidelineJobs).mockResolvedValue([] as never);
    vi.mocked(getLatestTrialMatchingJob).mockResolvedValue(null as never);
  });

  it("uses session patient context for guideline polling by default", async () => {
    const request = new Request("https://polaris.test/api/poll/guideline-jobs");
    await guidelinePollLoader({ request } as never);

    expect(assertPatientAccess).toHaveBeenCalledWith(
      "patient-1",
      "patient",
      "patient-1",
    );
    expect(fetchGuidelineJobs).toHaveBeenCalledWith("patient-1", {
      language: "en",
    });
    expect(getUserLanguage).not.toHaveBeenCalled();
  });

  it("supports caregiver polling for a proxy patient", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    } as never);
    vi.mocked(getUserLanguage).mockResolvedValue("es" as never);

    const request = new Request(
      "https://polaris.test/api/poll/guideline-jobs?patientId=proxy-1",
    );
    await guidelinePollLoader({ request } as never);

    expect(assertPatientAccess).toHaveBeenCalledWith(
      "caregiver-1",
      "caregiver_support",
      "proxy-1",
    );
    expect(getUserLanguage).toHaveBeenCalledWith("proxy-1");
    expect(fetchGuidelineJobs).toHaveBeenCalledWith("proxy-1", {
      language: "es",
    });
  });

  it("supports caregiver polling for trial jobs with explicit patient id", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    } as never);

    const request = new Request(
      "https://polaris.test/api/poll/trial-jobs?patientId=proxy-1",
    );
    await trialPollLoader({ request } as never);

    expect(assertPatientAccess).toHaveBeenCalledWith(
      "caregiver-1",
      "caregiver_support",
      "proxy-1",
    );
    expect(getLatestTrialMatchingJob).toHaveBeenCalledWith("proxy-1");
  });
});
