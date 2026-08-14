import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, PropsWithChildren } from "react";
import { describe, expect, it, vi } from "vitest";

const fetcherLoad = vi.fn();
const fetcherSubmit = vi.fn();

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return {
    ...actual,
    Link: ({ children, to }: PropsWithChildren<{ to: string }>) => (
      <a href={to}>{children}</a>
    ),
    useFetcher: () => ({
      Form: (props: ComponentProps<"form">) => <form {...props} />,
      data: undefined,
      formData: undefined,
      load: fetcherLoad,
      state: "idle" as const,
      submit: fetcherSubmit,
    }),
    useNavigate: () => vi.fn(),
    useParams: () => ({ proxyPatientId: "proxy-patient-1" }),
    useRevalidator: () => ({ revalidate: vi.fn(), state: "idle" as const }),
  };
});

vi.mock("~/components/layout/page-header", () => ({
  PageHeader: ({ title }: { title: React.ReactNode }) => <div>{title}</div>,
}));

vi.mock("~/components/reports/ReportMedicalNotice", () => ({
  ReportMedicalNotice: () => <div>Medical notice</div>,
}));

vi.mock("~/components/ui/markdown", () => ({
  Markdown: ({ children }: PropsWithChildren) => <div>{children}</div>,
}));

vi.mock("~/components/ui/tabs", () => ({
  Tabs: ({ children }: PropsWithChildren) => <div>{children}</div>,
  TabsContent: ({ children }: PropsWithChildren) => <div>{children}</div>,
  TabsList: ({ children }: PropsWithChildren) => <div>{children}</div>,
  TabsTrigger: ({ children }: PropsWithChildren) => (
    <button type="button" role="tab">
      {children}
    </button>
  ),
}));

vi.mock("~/lib/hooks/use-polling-signature-revalidation", () => ({
  usePollingSignatureRevalidation: () => vi.fn(),
}));

vi.mock("~/lib/hooks/use-targeted-polling", () => ({
  useTargetedPolling: () => undefined,
}));

vi.mock("~/hooks/use-relative-time", () => ({
  useRelativeTimeFormatter: () => (value: string) => value,
}));

vi.mock("~/lib/i18n/context", async () => {
  const { en } = await import("~/lib/i18n/locales/en");
  return {
    useI18n: () => ({ language: "en" }),
    useTranslations: () => en,
  };
});

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution: vi.fn(),
}));

vi.mock("~/lib/i18n/language-observability.server", () => ({
  recordAiLanguageResolution: vi.fn(),
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", async () => {
  const { en } = await import("~/lib/i18n/locales/en");
  return { getMergedDictionary: () => en };
});

vi.mock("~/lib/i18n/meta", () => ({
  getMetaDictionary: () => ({
    dashboard: {
      documents: {
        detail: { metaTitle: "Record", metaTitleDocument: "Records" },
      },
    },
  }),
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn(),
}));

vi.mock("~/lib/services/document-actions.server", () => {
  class DocumentActionError extends Error {
    statusCode = 400;
  }
  return {
    DocumentActionError,
    enqueueDocumentRetry: vi.fn(),
    updateDocumentPriority: vi.fn(),
  };
});

vi.mock("~/lib/services/document-annotations.server", () => {
  class DocumentAnnotationError extends Error {
    statusCode = 400;
  }
  return {
    DocumentAnnotationError,
    createDocumentAnnotation: vi.fn(),
  };
});

vi.mock("~/lib/services/document-insights.server", () => {
  class DocumentInsightError extends Error {
    statusCode = 400;
  }
  return {
    DocumentInsightError,
    updateDocumentMarkdown: vi.fn(),
  };
});

vi.mock("~/lib/services/patient-dashboard.server", () => ({
  getPatientDocumentDetail: vi.fn(),
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

import DocumentDetailRoute from "~/routes/dashboard/documents.$documentId";

describe("document manual review UI", () => {
  it("gives a managed-patient caregiver a review editor and completion action", async () => {
    const user = userEvent.setup();
    const props = {
      loaderData: {
        document: {
          id: "document-1",
          patientId: "proxy-patient-1",
          title: "Large report.pdf",
          documentType: "application/pdf",
          documentDate: null,
          documentDateSource: null,
          documentDateConfidence: null,
          documentDateNote: null,
          sourceType: "upload",
          storageKey: "documents/proxy-patient-1/document-1.pdf",
          checksum: "checksum",
          contentType: "application/pdf",
          sizeBytes: 31_998_421,
          language: "en",
          status: "manual_review",
          statusVersion: 2,
          priority: "standard",
          version: 1,
          uploadedBy: "caregiver-1",
          uploadedAt: "2026-08-14T14:36:53.000Z",
          archivedAt: null,
          metadata: null,
          createdAt: "2026-08-14T14:36:53.000Z",
          updatedAt: "2026-08-14T14:37:03.000Z",
        },
        jobs: [
          {
            id: "job-1",
            status: "needs_manual_review",
            currentStage: "content_ingestion",
            jobType: "ingest",
            priority: "standard",
            queuedAt: "2026-08-14T14:36:53.000Z",
            startedAt: "2026-08-14T14:36:57.000Z",
            completedAt: null,
            attempts: 1,
            lastError: "Gemini content generation failed",
          },
        ],
        insight: {
          documentId: "document-1",
          summary:
            "Large report.pdf: automatic extraction requires manual review.",
          highlights: [],
          tokenCount: 0,
          extractionMethod: "gemini_pdf",
          extractionMetadata: {
            schemaVersion: 1,
            error: "Gemini content generation failed",
          },
          insightMetadata: {
            schemaVersion: 1,
            needsManualReview: true,
            manualReviewReason: "extraction_error",
          },
          clinicalImplications: null,
          reviewedAt: null,
          reviewedBy: null,
          createdAt: "2026-08-14T14:37:03.000Z",
          updatedAt: "2026-08-14T14:37:03.000Z",
        },
        annotations: [],
      },
    } as unknown as ComponentProps<typeof DocumentDetailRoute>;

    render(<DocumentDetailRoute {...props} />);

    expect(screen.getByRole("tab", { name: "Review" })).toBeTruthy();
    const editor = screen.getByRole("textbox", { name: "Review" });
    const completeButton = screen.getByRole("button", {
      name: "Mark as reviewed",
    });
    expect(editor).toBeTruthy();
    expect((completeButton as HTMLButtonElement).disabled).toBe(true);

    await user.type(editor, "# Reviewed findings");

    expect(
      (
        screen.getByRole("button", {
          name: "Mark as reviewed",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);
  });
});
