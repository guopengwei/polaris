import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useInfiniteDocumentsWithStatusSummary } from "~/lib/hooks/use-documents";
import { queuedJobInterval } from "~/lib/hooks/use-foreground-task";
import MolecularTumorBoardRoute from "~/routes/dashboard/molecular-tumor-board";
import SupportPatientSummaryRoute from "~/routes/dashboard/support.patients.$patientId/summary";

const { refetch, revalidate, submit } = vi.hoisted(() => ({
  refetch: vi.fn(),
  submit: vi.fn(),
  revalidate: vi.fn(),
}));
vi.mock("@tanstack/react-query", async (load) => ({
  ...(await load<typeof import("@tanstack/react-query")>()),
  useQuery: () => ({
    refetch,
    data: { documents: [], statusSummary: { perStatus: { pending: 1 } } },
  }),
}));
vi.mock("~/middlewares/auth-guard", () => ({ requireUser: vi.fn() }));
vi.mock("~/lib/i18n/context", async () => {
  const { en } = await import("~/lib/i18n/locales/en");
  return {
    useTranslations: () => en,
    useI18n: () => ({ language: "en", direction: "ltr" }),
  };
});
vi.mock("~/hooks/use-reduced-motion", () => ({
  useReducedMotion: () => false,
}));
vi.mock("~/hooks/use-auth-user", () => ({
  useAuthUser: () => ({ user: { role: "caregiver" } }),
}));
vi.mock("~/lib/hooks/use-report-pdf-polling", () => ({
  useReportPdfPolling: () => ({}),
}));

vi.mock("react-router", async (load) => ({
  ...(await load<typeof import("react-router")>()),
  useLoaderData: () => ({
    sources: {},
    tasks: [
      {
        taskId: "mtb",
        status: "queued",
        queuedAt: new Date().toISOString(),
        reportMarkdown: null,
      },
    ],
    summary: {},
    observation: {
      url: "/api/poll/support-summary?patientId=fixture",
      signature: "fixture",
    },
    clinicalSummary: { task: { taskId: "summary", status: "queued" } },
  }),
  useRevalidator: () => ({ state: "idle", revalidate }),
  useParams: () => ({}),
  useFetcher: () => ({ state: "idle", submit }),
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

it("pauses summary observation while hidden without running the command loader", async () => {
  vi.useFakeTimers();
  vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  revalidate.mockImplementationOnce(() => new Promise<void>(() => {}));
  const { unmount } = renderHook(() => SupportPatientSummaryRoute());
  await act(() => vi.advanceTimersByTimeAsync(6000));
  expect(revalidate).not.toHaveBeenCalled();
  unmount();
  await act(() => vi.advanceTimersByTimeAsync(2000));
  expect(revalidate).not.toHaveBeenCalled();
});

it("documents wait until online and schedule one refetch five seconds after the prior request finishes", async () => {
  vi.useFakeTimers();
  const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  let finish!: () => void;
  refetch.mockImplementationOnce(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  const { unmount } = renderHook(() =>
    useInfiniteDocumentsWithStatusSummary("patient"),
  );
  await act(() => vi.advanceTimersByTimeAsync(10_000));
  expect(refetch).not.toHaveBeenCalled();
  online.mockReturnValue(true);
  act(() => {
    window.dispatchEvent(new Event("online"));
  });
  await act(() => vi.advanceTimersByTimeAsync(5000));
  expect(refetch).toHaveBeenCalledTimes(1);
  await act(() => vi.advanceTimersByTimeAsync(8000));
  expect(refetch).toHaveBeenCalledTimes(1);
  await act(async () => finish());
  await act(() => vi.advanceTimersByTimeAsync(4999));
  expect(refetch).toHaveBeenCalledTimes(1);
  await act(() => vi.advanceTimersByTimeAsync(1));
  expect(refetch).toHaveBeenCalledTimes(2);
  unmount();
});

it("does not start queue-backed commands until a valid queue time exists", () => {
  vi.useFakeTimers();
  vi.setSystemTime(100_000);
  expect(queuedJobInterval([])).toBeNull();
  expect(queuedJobInterval([{}, { queuedAt: "invalid" }])).toBeNull();
  expect(queuedJobInterval([{ queuedAt: 99_000 }])).toBe(2000);
  expect(queuedJobInterval([{ queuedAt: 60_000 }])).toBe(4000);
  expect(queuedJobInterval([{ queuedAt: 95_000 }, { queuedAt: 5000 }])).toBe(
    8000,
  );
});

it("submits the existing MTB refresh command on the queue cadence", async () => {
  vi.useFakeTimers();
  const { unmount } = renderHook(() => MolecularTumorBoardRoute());
  expect(submit).not.toHaveBeenCalled();
  await act(() => vi.advanceTimersByTimeAsync(2000));
  expect(submit.mock.calls).toEqual([
    [{ intent: "refresh", taskId: "mtb", source: "auto" }, { method: "post" }],
  ]);
  unmount();
});
