import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  createMemoryRouter,
  Outlet,
  RouterProvider,
  useLoaderData,
} from "react-router";
import { describe, expect, it, vi } from "vitest";
import { DocumentsClient } from "~/components/documents/documents-client";
import { en } from "~/lib/i18n/locales/en";

const state = vi.hoisted(() => ({
  summary: { total: 1, perStatus: { pending: 1, manual_review: 0 } },
  listeners: new Set<() => void>(),
  refetch: vi.fn(),
  loaders: vi.fn(),
  error: null as Error | null,
  loading: false,
}));
vi.mock("~/lib/hooks/use-documents", async () => {
  const { useSyncExternalStore } = await import("react");
  return {
    useInfiniteDocumentsWithStatusSummary: () => {
      const statusSummary = useSyncExternalStore(
        (listener) => {
          state.listeners.add(listener);
          return () => state.listeners.delete(listener);
        },
        () => state.summary,
      );
      return {
        data: [],
        isLoading: state.loading,
        error: state.error,
        refetch: state.refetch,
        hasMore: false,
        loadMore: vi.fn(),
        isLoadingMore: false,
        statusSummary,
        isStatusSummaryLoading: state.loading,
      };
    },
  };
});
vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => en,
  useI18n: () => ({ language: "en", direction: "ltr" }),
}));
vi.mock("~/hooks/use-relative-time", () => ({
  useRelativeTimeFormatter: () => () => "Now",
}));
vi.mock("~/components/ui/virtual-table", () => ({ VirtualTable: () => null }));
vi.mock("~/components/ui/pull-to-refresh", () => ({
  PullToRefresh: ({ children }: { children: React.ReactNode }) => children,
}));

function Layout() {
  const data = useLoaderData() as { attentionCount: number };
  return (
    <>
      <span>Needs attention ({data.attentionCount})</span>
      <Outlet />
    </>
  );
}

describe("document processing refreshes workspace state", () => {
  it("refreshes a previously empty attention count when extraction enters manual review", async () => {
    state.summary = { total: 1, perStatus: { pending: 1, manual_review: 0 } };
    state.loaders.mockClear();
    state.refetch.mockClear();
    const router = createMemoryRouter(
      [
        {
          path: "/",
          loader: () => {
            state.loaders();
            return { attentionCount: state.summary.perStatus.manual_review };
          },
          Component: Layout,
          HydrateFallback: () => null,
          children: [
            {
              path: "documents",
              element: (
                <DocumentsClient patientId="patient" allowUpload={false} />
              ),
            },
          ],
        },
      ],
      { initialEntries: ["/documents"] },
    );
    render(<RouterProvider router={router} />);
    await screen.findByText("Needs attention (0)");
    act(() => {
      state.summary = { total: 1, perStatus: { pending: 0, manual_review: 1 } };
      for (const listener of state.listeners) listener();
    });
    await waitFor(() =>
      expect(screen.getByText("Needs attention (1)")).toBeDefined(),
    );
    expect(state.loaders).toHaveBeenCalledTimes(2);
    expect(state.refetch).not.toHaveBeenCalled();
    act(() => {
      state.summary = { ...state.summary };
      for (const listener of state.listeners) listener();
    });
    expect(state.loaders).toHaveBeenCalledTimes(2);
    expect(state.refetch).not.toHaveBeenCalled();
    router.dispose();
  });
});

it("keeps the same patient's page draft across list loading and errors only", async () => {
  const router = createMemoryRouter([
    { path: "/", element: <DocumentsClient patientId="A" /> },
    { path: "/other", element: <DocumentsClient patientId="B" /> },
  ]);
  const refresh = (loading: boolean, error: Error | null) => {
    act(() => {
      state.loading = loading;
      state.error = error;
      state.summary = { ...state.summary };
      for (const listener of state.listeners) listener();
    });
  };
  try {
    const view = render(<RouterProvider router={router} />);
    fireEvent.click(
      screen.getByRole("button", {
        name: en.dashboard.documents.upload.modes.multipage,
      }),
    );
    const input =
      view.container.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error("Expected upload selector");
    fireEvent.change(input, {
      target: {
        files: [new File(["page"], "draft-A.jpg", { type: "image/jpeg" })],
      },
    });
    expect(screen.getByText("draft-A.jpg")).toBeTruthy();
    refresh(true, null);
    expect(screen.getByText("draft-A.jpg")).toBeTruthy();
    refresh(false, new Error("list unavailable"));
    expect(screen.getByText("draft-A.jpg")).toBeTruthy();
    expect(input.disabled).toBe(true);
    refresh(false, null);
    expect(screen.getByText("draft-A.jpg")).toBeTruthy();
    expect(input.disabled).toBe(false);
    await act(async () => {
      await router.navigate("/other");
    });
    expect(screen.queryByText("draft-A.jpg")).toBeNull();
  } finally {
    state.loading = false;
    state.error = null;
    router.dispose();
  }
});

it("keeps failed requests inside the document panel and retries locally", async () => {
  state.error = new Error("private transport detail");
  state.refetch.mockClear();
  const router = createMemoryRouter([
    {
      path: "/",
      element: <DocumentsClient patientId="patient" allowUpload={false} />,
    },
  ]);
  try {
    render(<RouterProvider router={router} />);
    const retry = await screen.findByRole("button", {
      name: /retry|try again/i,
    });
    expect(screen.queryByText("private transport detail")).toBeNull();
    act(() => retry.click());
    expect(state.refetch).toHaveBeenCalledOnce();
  } finally {
    state.error = null;
    router.dispose();
  }
});
