import { useQueryClient } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();

  return {
    ...actual,
    useRevalidator: () => ({
      revalidate: vi.fn(),
      state: "idle" as const,
    }),
  };
});

vi.mock("~/components/billing/PurchaseCreditsDialog", () => ({
  PurchaseCreditsDialog: () => <div data-testid="purchase-dialog" />,
}));

vi.mock("~/components/caregiver/proxy/patient-upload-link-card", () => ({
  PatientUploadLinkCard: () => <div data-testid="patient-upload-link-card" />,
}));

vi.mock("~/components/layout/page-header", () => ({
  PageHeader: ({ title }: { title: string }) => <div>{title}</div>,
}));

vi.mock("~/components/ui/mobile-page-summary", () => ({
  MobilePageSummary: ({ summary }: { summary: string }) => <div>{summary}</div>,
}));

vi.mock("~/components/ui/scroll-to-top", () => ({
  ScrollToTop: () => <div data-testid="scroll-to-top" />,
}));

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    dashboard: {
      documents: {
        pageTitle: "Documents",
        pageDescription: "Manage uploaded documents.",
        mobileSummary: {
          text: "Upload and review documents.",
          nextStep: "Upload document",
        },
      },
    },
  }),
}));

vi.mock("~/lib/i18n/meta", () => ({
  getMetaDictionary: () => ({
    dashboard: {
      documents: {
        breadcrumb: "Documents",
      },
    },
  }),
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/components/documents/documents-client", () => ({
  DocumentsClient: ({
    patientId,
    documentsBasePath,
  }: {
    patientId: string;
    documentsBasePath?: string;
  }) => {
    useQueryClient();

    return (
      <div data-testid="documents-client">
        {patientId}:{documentsBasePath ?? "/dashboard/documents"}
      </div>
    );
  },
}));

import DocumentsRoute from "~/routes/dashboard/documents/index";
import ProxyDocumentsRoute from "~/routes/dashboard/managed-patients.$proxyPatientId/documents";

describe("documents route query provider boundaries", () => {
  it("wraps the patient documents route in a query client provider", () => {
    const props = {
      loaderData: { patientId: "patient-1", initialStatus: "all" },
    } as unknown as ComponentProps<typeof DocumentsRoute>;

    render(<DocumentsRoute {...props} />);

    expect(screen.getByTestId("documents-client").textContent).toBe(
      "patient-1:/dashboard/documents",
    );
  });

  it("wraps the proxy documents route in a query client provider", () => {
    const props = {
      loaderData: {
        patientId: "patient-2",
        proxyPatientId: "proxy-1",
        initialStatus: "ready",
      },
    } as unknown as ComponentProps<typeof ProxyDocumentsRoute>;

    render(<ProxyDocumentsRoute {...props} />);

    expect(screen.getByTestId("documents-client").textContent).toBe(
      "patient-2:/dashboard/managed-patients/proxy-1/documents",
    );
  });
});
