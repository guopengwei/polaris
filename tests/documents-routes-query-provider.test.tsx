import {
  QueryClient,
  QueryClientProvider,
  useQueryClient,
} from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

import {
  useDocumentsWithStatusSummary,
  useInfiniteDocumentsWithStatusSummary,
} from "~/lib/hooks/use-documents";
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

function DocumentsWithSummaryProbe() {
  const { data } = useDocumentsWithStatusSummary("patient-1", {
    status: "ready",
    limit: 10,
  });

  return (
    <div data-testid="documents-with-summary">
      {data
        ? `${data.documents.length}:${data.statusSummary?.total ?? "missing"}`
        : "loading"}
    </div>
  );
}

function InfiniteDocumentsWithSummaryProbe() {
  const { data = [], statusSummary } = useInfiniteDocumentsWithStatusSummary(
    "patient-1",
    "ready",
  );

  return (
    <div data-testid="infinite-documents-with-summary">
      {statusSummary ? `${data.length}:${statusSummary.total}` : "loading"}
    </div>
  );
}

function InfiniteDocumentsLoadMoreProbe() {
  const {
    data = [],
    hasMore,
    loadMore,
    statusSummary,
  } = useInfiniteDocumentsWithStatusSummary("patient-1", "ready");

  return (
    <button type="button" onClick={() => void loadMore()}>
      {statusSummary
        ? `${data.length}:${statusSummary.total}:${hasMore}`
        : "loading"}
    </button>
  );
}

describe("document query hooks", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            documents: [{ id: "document-1", status: "ready" }],
            statusSummary: { total: 1, perStatus: { ready: 1 } },
          }),
          { status: 200 },
        ),
      ),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches documents and status summary with one request", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <DocumentsWithSummaryProbe />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("documents-with-summary").textContent).toBe(
        "1:1",
      );
    });

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(
      "/api/patients/patient-1/documents?status=ready&limit=10&includeSummary=1",
    );
  });

  it("fetches infinite documents and status summary with one request", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <InfiniteDocumentsWithSummaryProbe />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("infinite-documents-with-summary").textContent,
      ).toBe("1:1");
    });

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(
      "/api/patients/patient-1/documents?status=ready&limit=20&includeSummary=1",
    );
  });

  it("loads more combined documents by increasing the requested limit", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = new URL(String(input), "https://polaris.test");
      const limit = Number(url.searchParams.get("limit") ?? "20");
      return new Response(
        JSON.stringify({
          documents: Array.from({ length: limit }, (_, index) => ({
            id: `document-${index + 1}`,
            status: "ready",
          })),
          statusSummary: { total: 120, perStatus: { ready: 120 } },
        }),
        { status: 200 },
      );
    });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <InfiniteDocumentsLoadMoreProbe />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole("button").textContent).toBe("20:120:true");
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenLastCalledWith(
      "/api/patients/patient-1/documents?status=ready&limit=20&includeSummary=1",
    );

    await user.click(screen.getByRole("button"));

    await waitFor(() => {
      expect(screen.getByRole("button").textContent).toBe("40:120:true");
    });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch).toHaveBeenLastCalledWith(
      "/api/patients/patient-1/documents?status=ready&limit=40&includeSummary=1",
    );
  });
});
