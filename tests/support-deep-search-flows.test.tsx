import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  createMemoryRouter,
  type LoaderFunctionArgs,
  RouterProvider,
} from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import type { DeepSearchReportSummary } from "~/lib/services/deep-search-worker.server";
import { loader as readReport } from "~/routes/api/deep-search.reports.$reportId";
import Route from "~/routes/dashboard/support.patients.$patientId/deep-search";

const mock = vi.hoisted(() => ({
  list: vi.fn(),
  access: vi.fn(),
  fetch: vi.fn(),
}));
vi.mock("~/lib/services/deep-search-worker.server", () => ({
  listDeepSearchReports: mock.list,
  getDeepSearchReport: vi.fn(),
}));
vi.mock("~/lib/services/support-workspace-features.server", () => ({
  ensureFeatureAccess: mock.access,
}));
vi.mock("~/lib/services/audit-log.server", () => ({
  logWorkspaceView: vi.fn(),
}));
vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution: vi.fn(),
}));
vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: () => en,
}));
vi.mock("~/lib/i18n/language-observability.server", () => ({
  recordAiLanguageResolution: vi.fn(),
}));
vi.mock("~/hooks/use-auth-user", () => ({
  useAuthUser: () => ({ user: { email: "support@example.invalid" } }),
}));
vi.mock("~/hooks/use-mobile", () => ({ useIsMobile: () => false }));
vi.mock("~/components/reports/report-action-menu", () => ({
  ReportActionMenu: ({ downloadHref }: { downloadHref: string }) => (
    <output data-testid="pdf">{downloadHref}</output>
  ),
}));
vi.mock("~/components/reports/report-email-dialog", () => ({
  ReportEmailDialog: ({ endpoint }: { endpoint: string }) => (
    <output data-testid="email">{endpoint}</output>
  ),
}));
vi.mock("~/components/ui/scroll-area", () => ({
  ScrollArea: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("~/components/ui/markdown", () => ({
  Markdown: ({ children }: { children: React.ReactNode }) => children,
}));
const t = en.dashboard.deepSearch;
function row(id: string, status = "completed"): DeepSearchReportSummary {
  return {
    id,
    userQuery: `Research ${id}`,
    status,
    pdfKey: status === "completed" ? "report.pdf" : null,
    phase: null,
    totalRounds: 3,
    currentRound: 1,
    citationCount: 0,
    startedAt: null,
    completedAt: status === "completed" ? "2026-01-02T01:01:01Z" : null,
    createdAt: "2026-01-02T00:01:01Z",
    updatedAt: "2026-01-02T01:01:01Z",
  };
}
function response(report: DeepSearchReportSummary, patientId = "patient") {
  return Response.json({
    patientId,
    report: { ...report, fullReport: `Answer ${report.id}` },
    rounds: [],
    citations: [],
  });
}
function open(reports: DeepSearchReportSummary[], searchAvailable = true) {
  const loaderData = {
    reports,
    patientId: "patient",
    canManage: true,
    searchAvailable,
  };
  const router = createMemoryRouter(
    [
      {
        id: "case",
        path: "/:patientId",
        Component: Route,
        loader: ({ params }) => ({
          ...loaderData,
          patientId: params.patientId,
        }),
        action: () => ({ success: true, reportId: "new" }),
      },
    ],
    {
      initialEntries: ["/patient"],
      hydrationData: { loaderData: { case: loaderData } },
    },
  );
  render(
    <I18nProvider language="en" dictionary={en}>
      <RouterProvider router={router} />
    </I18nProvider>,
  );
  return router;
}
const view = () =>
  fireEvent.click(screen.getByRole("button", { name: en.common.actions.view }));
const selectB = () =>
  fireEvent.click(screen.getByRole("button", { name: /Research B/ }));
beforeEach(() => {
  mock.fetch.mockReset();
  vi.stubGlobal("fetch", mock.fetch);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("drops a late A after switching to B, shows B load failure, and retries with B document actions", async () => {
  let late!: (r: Response) => void;
  mock.fetch
    .mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          late = resolve;
        }),
    )
    .mockResolvedValueOnce(new Response(null, { status: 500 }))
    .mockResolvedValueOnce(response(row("B")));
  open([row("A"), row("B")]);
  view();
  selectB();
  expect(mock.fetch.mock.calls[0]?.[1].signal.aborted).toBe(true);
  view();
  await act(async () => late(response(row("A"))));
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
  view();
  expect((await screen.findByTestId("pdf")).textContent).toBe(
    "/api/reports/deep-search/B/pdf",
  );
  expect(screen.getByTestId("email").textContent).toBe(
    "/api/reports/deep-search/B/email",
  );
  expect(screen.queryByText("Answer A")).toBeNull();
});

it.each(["patient", "report", "revision"])(
  "rejects stale %s identity",
  async (which) => {
    const valid = row("B");
    const payload =
      which === "report"
        ? row("A")
        : which === "revision"
          ? { ...valid, updatedAt: "old" }
          : valid;
    mock.fetch.mockResolvedValueOnce(
      response(payload, which === "patient" ? "another" : "patient"),
    );
    open([valid]);
    view();
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.queryByTestId("pdf")).toBeNull();
  },
);
it("clears previously opened content when changing patient", async () => {
  mock.fetch.mockResolvedValueOnce(response(row("A")));
  const router = open([row("A")]);
  view();
  expect(await screen.findByTestId("email")).toBeTruthy();
  await act(async () => {
    await router.navigate("/other");
  });
  expect(screen.queryByTestId("email")).toBeNull();
  expect(screen.queryByRole("dialog")).toBeNull();
});
it.each(["completed", "failed"])(
  "observes the admitted report outside the history window until %s",
  async (status) => {
    mock.fetch.mockResolvedValueOnce(response(row("new", status)));
    open([]);
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Synthetic query here" },
    });
    fireEvent.click(screen.getByRole("button", { name: t.newSearch.button }));
    await waitFor(() =>
      expect(mock.fetch).toHaveBeenCalledWith(
        "/api/deep-search/reports/new?patientId=patient&view=summary",
        expect.anything(),
      ),
    );
    if (status === "completed")
      expect(
        await screen.findByRole("button", { name: en.common.actions.view }),
      ).toBeTruthy();
    else
      expect(
        await screen.findByText(en.supportWorkspace.deepSearch.failed.title),
      ).toBeTruthy();
    expect(mock.fetch).toHaveBeenCalledTimes(1);
  },
);
it("switches foreground polling from A to B and stops on B failure", async () => {
  vi.useFakeTimers();
  mock.fetch
    .mockImplementationOnce(() => new Promise(() => {}))
    .mockResolvedValueOnce(response(row("B", "processing")))
    .mockResolvedValueOnce(response(row("B", "failed")));
  open([row("A", "queued"), row("B", "queued")]);
  selectB();
  expect(mock.fetch.mock.calls[0]?.[1].signal.aborted).toBe(true);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(11000);
  });
  expect(
    screen.getByText(en.supportWorkspace.deepSearch.failed.title),
  ).toBeTruthy();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(22000);
  });
  expect(mock.fetch).toHaveBeenCalledTimes(3);
});
it("checks access and binds the private summary response to the named patient and report", async () => {
  mock.list.mockResolvedValueOnce([row("B")]);
  const request = new Request(
    "https://polaris.test/api/deep-search/reports/B?patientId=patient&view=summary",
  );
  const result = await readReport({
    request,
    params: { reportId: "B" },
  } as unknown as LoaderFunctionArgs);
  expect(mock.access).toHaveBeenCalledWith({
    request,
    patientId: "patient",
    feature: "deep-search",
    requireManage: false,
  });
  expect(mock.list).toHaveBeenCalledWith("patient", {
    reportId: "B",
    limit: 1,
  });
  expect(result.data).toEqual({ patientId: "patient", report: row("B") });
  expect(result.init?.headers).toMatchObject({
    "Cache-Control": "private, no-store",
  });
});

it("keeps history available when new external research is disabled", async () => {
  open([], false);
  expect(
    (await screen.findByRole("tab", { name: t.newSearch.title })).hasAttribute(
      "disabled",
    ),
  ).toBe(true);
  expect(
    (
      await screen.findByRole("tab", { name: t.previousSearches.title })
    ).getAttribute("aria-selected"),
  ).toBe("true");
});
