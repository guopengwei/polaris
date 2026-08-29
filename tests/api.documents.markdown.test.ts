import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn().mockResolvedValue({ language: "en" }),
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: () => ({
    common: {
      messages: {
        methodNotAllowed: "Method not allowed",
      },
    },
    dashboard: {
      documents: {
        detail: {
          actionMessages: {
            documentMarkdownUpdated: "Document markdown updated",
            documentNotFound: "Document not found",
            markdownContentRequired: "Markdown content is required",
            missingDocumentReference: "Missing document reference",
            onlyPatientsCanEditDocuments: "Only patients can edit documents",
            requestFailed: "Request failed",
          },
        },
      },
    },
  }),
}));

vi.mock("~/lib/services/patient-dashboard.server", () => ({
  getPatientDocumentText: vi.fn(),
}));

vi.mock("~/lib/services/patient-access.server", () => ({
  assertPatientCapability: vi.fn(),
}));

vi.mock("~/lib/services/document-insights.server", () => {
  class DocumentInsightError extends Error {
    statusCode: number;

    constructor(message: string, statusCode = 400) {
      super(message);
      this.statusCode = statusCode;
    }
  }

  return {
    DocumentInsightError,
    updateDocumentMarkdown: vi.fn(),
  };
});

import {
  DocumentInsightError,
  updateDocumentMarkdown,
} from "~/lib/services/document-insights.server";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import { getPatientDocumentText } from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import { action, loader } from "~/routes/api/documents.$documentId.markdown";

describe("document markdown API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    } as never);
    vi.mocked(getPatientDocumentText).mockResolvedValue({
      documentId: "document-1",
      markdown: "# Full markdown",
      extractedText: "Plain text fallback",
      updatedAt: "2026-01-01T00:00:00.000Z",
    } as never);
    vi.mocked(assertPatientCapability).mockResolvedValue(undefined as never);
    vi.mocked(updateDocumentMarkdown).mockResolvedValue({
      impactedAnalyses: [],
      impactedAnalysisCount: 0,
    } as never);
  });

  it("returns lazy full text for patient document reads", async () => {
    const response = (await loader({
      request: new Request(
        "https://polaris.test/api/documents/document-1/markdown",
      ),
      params: { documentId: "document-1" },
    } as never)) as {
      data: {
        documentId: string;
        markdown: string | null;
        extractedText: string | null;
      };
    };

    expect(getPatientDocumentText).toHaveBeenCalledWith(
      "patient-1",
      "document-1",
    );
    expect(assertPatientCapability).toHaveBeenCalledWith(
      "patient-1",
      "patient-1",
      "document.read",
    );
    expect(response.data).toMatchObject({
      documentId: "document-1",
      markdown: "# Full markdown",
      extractedText: "Plain text fallback",
    });
  });

  it("supports caregiver proxy reads with an explicit patient id", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    } as never);

    await loader({
      request: new Request(
        "https://polaris.test/api/documents/document-1/markdown?patientId=proxy-patient-1",
      ),
      params: { documentId: "document-1" },
    } as never);

    expect(assertPatientCapability).toHaveBeenCalledWith(
      "caregiver-1",
      "proxy-patient-1",
      "document.read",
    );
    expect(getPatientDocumentText).toHaveBeenCalledWith(
      "proxy-patient-1",
      "document-1",
    );
  });

  it("keeps PATCH markdown editing on the same route", async () => {
    vi.mocked(updateDocumentMarkdown).mockResolvedValueOnce({
      impactedAnalyses: [
        {
          patientId: "patient-1",
          contextHash: "snapshot-hash-1",
          analysisType: "guideline_analysis",
          analysisRunId: "guideline-run-1",
          documentIds: ["document-1"],
          documentInsightIds: ["insight-1"],
        },
      ],
      impactedAnalysisCount: 1,
    } as never);
    const request = new Request(
      "https://polaris.test/api/documents/document-1/markdown",
      {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          markdown: "# Reviewed markdown",
          summary: "Reviewed summary",
        }),
      },
    );

    const response = (await action({
      request,
      params: { documentId: "document-1" },
    } as never)) as {
      data: {
        status: "success" | "error";
        documentId?: string;
        impactedAnalysisCount?: number;
      };
    };

    expect(updateDocumentMarkdown).toHaveBeenCalledWith({
      documentId: "document-1",
      patientId: "patient-1",
      actorId: "patient-1",
      markdown: "# Reviewed markdown",
      summary: "Reviewed summary",
      uiLanguage: "en",
    });
    expect(response.data).toMatchObject({
      status: "success",
      documentId: "document-1",
      impactedAnalysisCount: 1,
    });
  });

  it("returns not found when the lazy text selector has no row", async () => {
    vi.mocked(getPatientDocumentText).mockResolvedValueOnce(null as never);

    const response = (await loader({
      request: new Request(
        "https://polaris.test/api/documents/missing-document/markdown",
      ),
      params: { documentId: "missing-document" },
    } as never)) as { init?: { status?: number }; data: { error: string } };

    expect(response.init?.status).toBe(404);
    expect(response.data.error).toBe("document_not_found");
  });

  it("maps document insight errors from PATCH", async () => {
    vi.mocked(updateDocumentMarkdown).mockRejectedValueOnce(
      new DocumentInsightError("Review failed", 422),
    );

    const response = (await action({
      request: new Request(
        "https://polaris.test/api/documents/document-1/markdown",
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ markdown: "# Reviewed markdown" }),
        },
      ),
      params: { documentId: "document-1" },
    } as never)) as { init?: { status?: number }; data: { message: string } };

    expect(response.init?.status).toBe(422);
    expect(response.data.message).toBe("Review failed");
  });
});
