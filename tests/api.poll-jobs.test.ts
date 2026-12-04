import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
  isUserProfessional: (user: { isProfessional?: boolean }) =>
    Boolean(user?.isProfessional),
}));

vi.mock("~/lib/services/patient-access.server", () => ({
  assertPatientCapability: vi.fn(),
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

vi.mock("~/lib/services/patient-dashboard.server", () => ({
  getPatientGuidelineStatus: vi.fn(),
}));

vi.mock("~/lib/services/deep-search-worker.server", () => ({
  listDeepSearchReports: vi.fn(),
}));

vi.mock("~/lib/services/pro-reports.server", () => ({
  getHisExportStatus: vi.fn(),
  getPatientEducationStatus: vi.fn(),
}));

vi.mock("~/lib/services/molecular-tumor-board.server", () => ({
  listMolecularTumorBoardTasks: vi.fn(),
}));

vi.mock("~/lib/services/trial-matching.worker.server", () => ({
  getLatestTrialMatchingJob: vi.fn(),
}));

vi.mock("~/lib/services/run-all-orchestrator.server", () => ({
  getLatestRunAllPollingStatus: vi.fn(),
}));

vi.mock("~/lib/database/db.server", () => ({
  db: {
    query: {
      documents: {
        findFirst: vi.fn(),
      },
      guidelineJobs: {
        findFirst: vi.fn(),
      },
      secondOpinionReports: {
        findFirst: vi.fn(),
      },
    },
    select: vi.fn(),
  },
}));

vi.mock("~/lib/services/report-pdf.server", () => ({
  parseReportPdfType: vi.fn((value: string | null | undefined) =>
    typeof value === "string" ? value : null,
  ),
  resolveReportPdfRecord: vi.fn(),
  buildReportPdfPollSignature: vi.fn(),
}));

import { db } from "~/lib/database/db.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { fetchGuidelineJobs } from "~/lib/queries/guidelines.server";
import { listDeepSearchReports } from "~/lib/services/deep-search-worker.server";
import { listMolecularTumorBoardTasks } from "~/lib/services/molecular-tumor-board.server";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import { getPatientGuidelineStatus } from "~/lib/services/patient-dashboard.server";
import {
  getHisExportStatus,
  getPatientEducationStatus,
} from "~/lib/services/pro-reports.server";
import {
  buildReportPdfPollSignature,
  resolveReportPdfRecord,
} from "~/lib/services/report-pdf.server";
import { getLatestRunAllPollingStatus } from "~/lib/services/run-all-orchestrator.server";
import { getLatestTrialMatchingJob } from "~/lib/services/trial-matching.worker.server";
import { getUserLanguage } from "~/lib/services/user-language.server";
import { requireUser } from "~/middlewares/auth-guard";
import { loader as documentPollLoader } from "~/routes/api/poll.document-jobs";
import { loader as explorePollLoader } from "~/routes/api/poll.explore-jobs";
import { loader as guidelinePollLoader } from "~/routes/api/poll.guideline-jobs";
import { loader as reportPdfPollLoader } from "~/routes/api/poll.report-pdfs";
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
    vi.mocked(getPatientGuidelineStatus).mockResolvedValue({
      state: "not_started",
      guidelineId: null,
      updatedAt: null,
    } as never);
    vi.mocked(listDeepSearchReports).mockResolvedValue([] as never);
    vi.mocked(getHisExportStatus).mockResolvedValue(null as never);
    vi.mocked(getPatientEducationStatus).mockResolvedValue(null as never);
    vi.mocked(listMolecularTumorBoardTasks).mockResolvedValue([] as never);
    vi.mocked(getLatestTrialMatchingJob).mockResolvedValue(null as never);
    vi.mocked(getLatestRunAllPollingStatus).mockResolvedValue(null as never);
    vi.mocked(db.query.guidelineJobs.findFirst).mockResolvedValue(
      null as never,
    );
    vi.mocked(db.query.secondOpinionReports.findFirst).mockResolvedValue(
      null as never,
    );
    vi.mocked(db.query.documents.findFirst).mockResolvedValue(null as never);
    vi.mocked(db.select).mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          orderBy: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
      }),
    } as never);
    vi.mocked(resolveReportPdfRecord).mockResolvedValue(null as never);
    vi.mocked(buildReportPdfPollSignature).mockReturnValue("missing|signature");
  });

  it("returns document status and latest job state for document polling", async () => {
    vi.mocked(db.query.documents.findFirst).mockResolvedValue({
      id: "document-1",
      patientId: "patient-1",
      status: "processing",
      updatedAt: new Date("2026-03-04T01:00:00.000Z"),
    } as never);
    vi.mocked(db.select).mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          orderBy: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([
              {
                id: "job-1",
                status: "processing",
                currentStage: "gemini_extraction",
                updatedAt: new Date("2026-03-04T01:01:00.000Z"),
                completedAt: null,
                lastError: null,
              },
            ]),
          }),
        }),
      }),
    } as never);

    const request = new Request(
      "https://polaris.test/api/poll/document-jobs?documentId=document-1",
    );
    const response = (await documentPollLoader({ request } as never)) as {
      data: {
        documentStatus: string;
        hasPendingJobs: boolean;
        jobs: Array<{
          id: string;
          status: string;
          currentStage: string | null;
          updatedAt: string | null;
          completedAt: string | null;
          lastError: string | null;
        }>;
      };
    };

    expect(assertPatientCapability).toHaveBeenCalledWith(
      "patient-1",
      "patient-1",
      "document.read",
    );
    expect(response.data).toMatchObject({
      documentStatus: "processing",
      hasPendingJobs: true,
      jobs: [
        {
          id: "job-1",
          status: "processing",
          currentStage: "gemini_extraction",
          updatedAt: "2026-03-04T01:01:00.000Z",
          completedAt: null,
          lastError: null,
        },
      ],
    });
  });

  it("uses session patient context for guideline polling by default", async () => {
    const request = new Request("https://polaris.test/api/poll/guideline-jobs");
    await guidelinePollLoader({ request } as never);

    expect(assertPatientCapability).toHaveBeenCalledWith(
      "patient-1",
      "patient-1",
      "clinical-report.read",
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

    expect(assertPatientCapability).toHaveBeenCalledWith(
      "caregiver-1",
      "proxy-1",
      "clinical-report.read",
    );
    expect(getUserLanguage).toHaveBeenCalledWith("proxy-1");
    expect(fetchGuidelineJobs).toHaveBeenCalledWith("proxy-1", {
      language: "es",
    });
  });

  it("passes caregiver audience for caregiver guideline polling", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    } as never);
    vi.mocked(resolveEffectiveAiLanguageResolution).mockResolvedValue({
      language: "zh",
    } as never);
    vi.mocked(getUserLanguage).mockResolvedValue("es" as never);

    const request = new Request(
      "https://polaris.test/api/poll/guideline-jobs?patientId=proxy-1&audience=caregiver",
    );
    await guidelinePollLoader({ request } as never);

    expect(assertPatientCapability).toHaveBeenCalledWith(
      "caregiver-1",
      "proxy-1",
      "clinical-report.read",
    );
    expect(getUserLanguage).not.toHaveBeenCalled();
    expect(fetchGuidelineJobs).toHaveBeenCalledWith("proxy-1", {
      language: "zh",
      audience: "caregiver",
    });
  });

  it("polls automatic patient jobs and caregiver jobs together with patient authorization", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    } as never);
    vi.mocked(resolveEffectiveAiLanguageResolution).mockResolvedValue({
      language: "zh",
    } as never);
    await guidelinePollLoader({
      request: new Request(
        "https://polaris.test/api/poll/guideline-jobs?patientId=proxy-1&audience=all",
      ),
    } as never);
    expect(assertPatientCapability).toHaveBeenCalledWith(
      "caregiver-1",
      "proxy-1",
      "clinical-report.read",
    );
    expect(fetchGuidelineJobs).toHaveBeenCalledWith("proxy-1", {
      language: "zh",
      audience: "patient",
    });
    expect(fetchGuidelineJobs).toHaveBeenCalledWith("proxy-1", {
      language: "zh",
      audience: "caregiver",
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

    expect(assertPatientCapability).toHaveBeenCalledWith(
      "caregiver-1",
      "proxy-1",
      "clinical-report.read",
    );
    expect(getLatestTrialMatchingJob).toHaveBeenCalledWith("proxy-1");
  });

  it("returns pending state for explore polling and respects proxy patient access", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    } as never);
    vi.mocked(resolveEffectiveAiLanguageResolution).mockResolvedValue({
      language: "zh",
    } as never);
    vi.mocked(getUserLanguage).mockResolvedValue("es" as never);
    vi.mocked(getPatientGuidelineStatus).mockResolvedValue({
      state: "processing",
      guidelineId: "nccn_colon_v2",
      updatedAt: "2026-03-04T01:00:00.000Z",
    } as never);
    vi.mocked(db.query.guidelineJobs.findFirst).mockResolvedValue({
      status: "processing",
      queuedAt: new Date("2026-03-04T01:00:00.000Z"),
      startedAt: new Date("2026-03-04T01:00:05.000Z"),
      updatedAt: new Date("2026-03-04T01:00:10.000Z"),
      completedAt: null,
      id: "second-opinion-job-1",
    } as never);

    const request = new Request(
      "https://polaris.test/api/poll/explore-jobs?patientId=proxy-1&audience=caregiver",
    );
    const response = (await explorePollLoader({ request } as never)) as {
      data: {
        hasPendingJobs: boolean;
        signature: string;
      };
    };

    expect(assertPatientCapability).toHaveBeenCalledWith(
      "caregiver-1",
      "proxy-1",
      "clinical-report.read",
    );
    expect(getUserLanguage).not.toHaveBeenCalled();
    expect(getPatientGuidelineStatus).toHaveBeenCalledWith(
      "proxy-1",
      "zh",
      "caregiver",
    );
    expect(response.data.hasPendingJobs).toBe(true);
    expect(response.data.signature).toContain("processing");
  });

  it.each([
    "planning",
    "waiting_for_recommendation",
    "dispatching",
    "processing",
  ])("treats active run-all parent status %s as pending", async (status) => {
    vi.mocked(getLatestRunAllPollingStatus).mockResolvedValue({
      id: "run-all-1",
      status,
      recommendedGuidelineId: "nccn_nsclc_v1",
      updatedAt: new Date("2026-03-04T01:02:00.000Z"),
    } as never);

    const request = new Request("https://polaris.test/api/poll/explore-jobs");
    const response = (await explorePollLoader({ request } as never)) as {
      data: {
        hasPendingJobs: boolean;
        signature: string;
      };
    };

    expect(getLatestRunAllPollingStatus).toHaveBeenCalledWith("patient-1");
    expect(response.data.hasPendingJobs).toBe(true);
    expect(response.data.signature).toContain(
      `runAll|run-all-1|${status}|2026-03-04T01:02:00.000Z|nccn_nsclc_v1`,
    );
  });

  it("polls both report audiences for managed Explore with viewer language", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    } as never);
    vi.mocked(resolveEffectiveAiLanguageResolution).mockResolvedValue({
      language: "zh",
    } as never);
    vi.mocked(getUserLanguage).mockResolvedValue("es" as never);
    vi.mocked(getPatientGuidelineStatus).mockResolvedValue({
      state: "processing",
      guidelineId: "nccn_colon_v2",
      updatedAt: "2026-03-04T01:00:00.000Z",
    } as never);
    vi.mocked(db.query.guidelineJobs.findFirst).mockResolvedValue({
      status: "processing",
      queuedAt: new Date("2026-03-04T01:00:00.000Z"),
      startedAt: new Date("2026-03-04T01:00:05.000Z"),
      updatedAt: new Date("2026-03-04T01:00:10.000Z"),
      completedAt: null,
      id: "second-opinion-job-1",
    } as never);

    const request = new Request(
      "https://polaris.test/api/poll/explore-jobs?patientId=proxy-1&audience=all",
    );
    const response = (await explorePollLoader({ request } as never)) as {
      data: {
        hasPendingJobs: boolean;
        signature: string;
      };
    };

    expect(assertPatientCapability).toHaveBeenCalledWith(
      "caregiver-1",
      "proxy-1",
      "clinical-report.read",
    );
    expect(getUserLanguage).not.toHaveBeenCalled();
    expect(getPatientGuidelineStatus).toHaveBeenCalledWith(
      "proxy-1",
      "zh",
      "all",
    );
    expect(response.data.hasPendingJobs).toBe(true);
    expect(response.data.signature).toContain("processing");
  });

  it("changes explore polling signature when only run-all parent status changes", async () => {
    vi.mocked(getLatestRunAllPollingStatus)
      .mockResolvedValueOnce({
        id: "run-all-1",
        status: "planning",
        recommendedGuidelineId: null,
        updatedAt: new Date("2026-03-04T01:02:00.000Z"),
      } as never)
      .mockResolvedValueOnce({
        id: "run-all-1",
        status: "dispatching",
        recommendedGuidelineId: null,
        updatedAt: new Date("2026-03-04T01:02:00.000Z"),
      } as never);

    const request = new Request("https://polaris.test/api/poll/explore-jobs");
    const firstResponse = (await explorePollLoader({ request } as never)) as {
      data: { signature: string };
    };
    const secondResponse = (await explorePollLoader({ request } as never)) as {
      data: { signature: string };
    };

    expect(firstResponse.data.signature).not.toBe(
      secondResponse.data.signature,
    );
    expect(firstResponse.data.signature).toContain(
      "runAll|run-all-1|planning|2026-03-04T01:02:00.000Z|",
    );
    expect(secondResponse.data.signature).toContain(
      "runAll|run-all-1|dispatching|2026-03-04T01:02:00.000Z|",
    );
  });

  it("changes the Explore signature when only a child's PDF status changes", async () => {
    const parent = { id: "run", status: "processing", updatedAt: new Date(0) };
    vi.mocked(getLatestRunAllPollingStatus)
      .mockResolvedValueOnce({
        ...parent,
        childSignature: "trials:retrying:pdf_pending:generating",
      } as never)
      .mockResolvedValueOnce({
        ...parent,
        childSignature: "trials:retrying:pdf_pending:failed",
      } as never);
    const request = new Request("https://polaris.test/api/poll/explore-jobs");
    const read = async () => {
      const { data } = await explorePollLoader({ request } as never);
      if (!("signature" in data)) throw new Error("Missing Explore signature");
      return data.signature;
    };
    expect(await read()).not.toBe(await read());
  });

  it("includes professional report status signatures for professional caregivers", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
        isProfessional: true,
      },
    } as never);
    vi.mocked(getUserLanguage).mockResolvedValue("es" as never);
    vi.mocked(getHisExportStatus).mockResolvedValue({
      id: "his-job-1",
      status: "processing",
      resultRef: null,
      lastError: null,
      queuedAt: new Date("2026-03-18T01:00:00.000Z"),
      claimedAt: new Date("2026-03-18T01:01:00.000Z"),
      completedAt: null,
      createdAt: new Date("2026-03-18T01:00:00.000Z"),
      updatedAt: new Date("2026-03-18T01:02:00.000Z"),
    } as never);
    vi.mocked(getPatientEducationStatus).mockResolvedValue({
      id: "edu-job-1",
      status: "completed",
      resultRef: "pro-reports/patient-education/edu-job-1.md",
      lastError: null,
      queuedAt: new Date("2026-03-18T00:00:00.000Z"),
      claimedAt: new Date("2026-03-18T00:01:00.000Z"),
      completedAt: new Date("2026-03-18T00:02:00.000Z"),
      createdAt: new Date("2026-03-18T00:00:00.000Z"),
      updatedAt: new Date("2026-03-18T00:02:00.000Z"),
    } as never);

    const request = new Request(
      "https://polaris.test/api/poll/explore-jobs?patientId=proxy-1",
    );
    const response = (await explorePollLoader({ request } as never)) as {
      data: {
        hasPendingJobs: boolean;
        signature: string;
      };
    };

    expect(getHisExportStatus).toHaveBeenCalledWith("proxy-1");
    expect(getPatientEducationStatus).toHaveBeenCalledWith("proxy-1");
    expect(response.data.hasPendingJobs).toBe(true);
    expect(response.data.signature).toContain("hisExport|his-job-1|processing");
    expect(response.data.signature).toContain(
      "patientEducation|edu-job-1|completed",
    );
  });

  it("returns idle state for explore polling when no jobs are active (self-patient)", async () => {
    const request = new Request("https://polaris.test/api/poll/explore-jobs");
    const response = (await explorePollLoader({ request } as never)) as {
      data: {
        hasPendingJobs: boolean;
        signature: string;
      };
    };

    expect(assertPatientCapability).toHaveBeenCalledWith(
      "patient-1",
      "patient-1",
      "clinical-report.read",
    );
    expect(response.data.hasPendingJobs).toBe(false);
    expect(response.data.signature).toContain("not_started");
  });

  it("returns missing state when polled report does not exist", async () => {
    const request = new Request(
      "https://polaris.test/api/poll/report-pdfs?reportType=guideline&reportId=report-1",
    );

    const response = (await reportPdfPollLoader({ request } as never)) as {
      data: {
        signature: string;
        state: string;
        updatedAt: string | null;
      };
    };

    expect(response.data.state).toBe("missing");
    expect(response.data.signature).toBe("missing|signature");
  });

  it("supports caregiver polling for proxy report pdf state", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    } as never);

    vi.mocked(resolveReportPdfRecord).mockResolvedValue({
      reportType: "guideline",
      reportId: "report-1",
      patientId: "proxy-1",
      pdfKey: "reports/proxy-1/guideline/report-1.pdf",
      state: "ready",
      fileName: "guideline-analysis-report-1.pdf",
      updatedAt: "2026-02-28T00:00:00.000Z",
    } as never);

    vi.mocked(buildReportPdfPollSignature).mockReturnValue("ready|signature");

    const request = new Request(
      "https://polaris.test/api/poll/report-pdfs?reportType=guideline&reportId=report-1",
    );

    const response = (await reportPdfPollLoader({ request } as never)) as {
      data: {
        signature: string;
        state: string;
        updatedAt: string | null;
      };
    };

    expect(assertPatientCapability).toHaveBeenCalledWith(
      "caregiver-1",
      "proxy-1",
      "clinical-report.read",
    );
    expect(response.data.state).toBe("ready");
    expect(response.data.signature).toBe("ready|signature");
    expect(response.data.updatedAt).toBe("2026-02-28T00:00:00.000Z");
  });
});
