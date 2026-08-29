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
        forbidden: "Forbidden",
        patientIdRequired: "Patient id required",
      },
    },
  }),
}));

vi.mock("~/lib/services/patient-access.server", () => ({
  assertPatientCapability: vi.fn(),
}));

vi.mock("~/lib/services/patient-dashboard.server", () => ({
  getDocumentStatusSummary: vi.fn(),
  getPatientDocuments: vi.fn(),
}));

import { assertPatientCapability } from "~/lib/services/patient-access.server";
import {
  getDocumentStatusSummary,
  getPatientDocuments,
} from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import { loader } from "~/routes/api/patients.$patientId.documents";

describe("patient documents API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    } as never);
    vi.mocked(assertPatientCapability).mockResolvedValue(undefined as never);
    vi.mocked(getPatientDocuments).mockResolvedValue([
      {
        id: "document-1",
        title: "Report",
        documentType: "pathology",
        documentDate: null,
        sourceType: "upload",
        pageCount: null,
        status: "ready",
        priority: "standard",
        uploadedAt: "2026-03-04T00:00:00.000Z",
        storageKey: "documents/report.pdf",
        checksum: "checksum",
      },
    ] as never);
    vi.mocked(getDocumentStatusSummary).mockResolvedValue({
      total: 1,
      perStatus: {
        pending: 0,
        processing: 0,
        manual_review: 0,
        ready: 1,
        failed: 0,
        archived: 0,
      },
    } as never);
  });

  it("can include status summary with the document list response", async () => {
    const request = new Request(
      "https://polaris.test/api/patients/patient-1/documents?status=ready&limit=10&includeSummary=1",
    );
    const response = (await loader({
      request,
      params: { patientId: "patient-1" },
      context: {},
    } as never)) as {
      data: {
        documents: unknown[];
        statusSummary: { total: number };
      };
    };

    expect(assertPatientCapability).toHaveBeenCalledWith(
      "patient-1",
      "patient-1",
      "document.read",
      "Forbidden",
    );
    expect(getPatientDocuments).toHaveBeenCalledWith("patient-1", {
      status: "ready",
      limit: 10,
    });
    expect(getDocumentStatusSummary).toHaveBeenCalledWith("patient-1");
    expect(response.data.documents).toHaveLength(1);
    expect(response.data.statusSummary.total).toBe(1);
  });
});
