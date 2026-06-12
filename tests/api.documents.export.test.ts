import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn().mockResolvedValue({ language: "en" }),
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: () => ({
    dashboard: {
      documents: {
        detail: {
          actionMessages: {
            documentNotFound: "Document not found",
            missingDocumentReference: "Missing document reference",
            unsupportedExportFormat: "Unsupported export format",
          },
        },
      },
    },
  }),
}));

vi.mock("~/lib/services/patient-dashboard.server", () => ({
  getPatientDocumentAuditTrail: vi.fn(),
}));

import { getPatientDocumentAuditTrail } from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import { loader } from "~/routes/api/documents.$documentId.export";

describe("document audit CSV export API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    } as never);
  });

  it("prefixes spreadsheet formulas in exported audit notes", async () => {
    vi.mocked(getPatientDocumentAuditTrail).mockResolvedValue([
      {
        id: "audit-1",
        documentId: "document-1",
        action: "annotation_added",
        actorId: "patient-1",
        notes: '=HYPERLINK("https://example.test","open")',
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ] as never);

    const response = (await loader({
      request: new Request(
        "https://polaris.test/api/documents/document-1/export?format=csv",
      ),
      params: { documentId: "document-1" },
      context: {},
    } as never)) as { data: string };

    expect(response.data).toContain(
      `"'=HYPERLINK(""https://example.test"",""open"")"`,
    );
  });
});
