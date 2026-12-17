import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { toast } from "sonner";
import { useTrialRunSelection } from "~/lib/hooks/use-trial-run-selection";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));
vi.mock("~/lib/i18n/context", () => ({
  useI18n: () => ({
    language: "en",
    dictionary: {
      dashboard: { trials: { actions: { assessError: "Unable to assess" } } },
    },
  }),
}));

import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useTrialAssessmentJob } from "~/lib/hooks/use-trial-assessment-job";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("uses the assessment backoff and notifies completion only once", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(0);
  const fetchTimes: number[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      fetchTimes.push(Date.now());
      return Response.json({
        assessmentId: "assessment",
        status: fetchTimes.length === 5 ? "completed" : "processing",
      });
    }),
  );
  const onCompleted = vi.fn();
  const { result, unmount } = renderHook(() =>
    useTrialAssessmentJob({
      patientId: "patient",
      assessmentId: "assessment",
      onCompleted,
    }),
  );
  for (const delay of [0, 1500, 3000, 5000, 10_000, 20_000]) {
    await act(() => vi.advanceTimersByTimeAsync(delay));
  }
  expect(fetchTimes).toEqual([0, 1500, 4500, 9500, 19500]);
  expect(result.current).toBe("completed");
  expect(onCompleted.mock.calls).toEqual([["assessment"]]);
  unmount();
});

it("ignores a delayed completion from the previous patient and delivers the current failure", async () => {
  let finish!: (response: Response) => void;
  const fetchStatus = vi
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          finish = resolve;
        }),
    )
    .mockResolvedValueOnce(
      Response.json({
        assessmentId: "second",
        status: "failed",
        errorCode: "retry",
      }),
    );
  vi.stubGlobal("fetch", fetchStatus);
  const onCompleted = vi.fn();
  const onFailed = vi.fn();
  const { result, rerender } = renderHook(
    ({ patientId, assessmentId }) =>
      useTrialAssessmentJob({ patientId, assessmentId, onCompleted, onFailed }),
    {
      initialProps: { patientId: "a", assessmentId: "first" },
    },
  );
  rerender({ patientId: "b", assessmentId: "second" });
  expect(fetchStatus.mock.calls[0]?.[1].signal.aborted).toBe(true);
  await act(async () =>
    finish(Response.json({ assessmentId: "first", status: "completed" })),
  );
  expect(onCompleted).not.toHaveBeenCalled();
  expect(onFailed.mock.calls).toEqual([["retry"]]);
  expect(result.current).toBe("failed");
  expect(fetchStatus.mock.calls.map(([url]) => url)).toEqual([
    "/api/patients/a/trial-candidate-assessments/first/status",
    "/api/patients/b/trial-candidate-assessments/second/status",
  ]);
});

it.each(["completed", "failed", "missing"])(
  "retains the prior publication until the selected single-trial operation is %s",
  async (status) => {
    vi.useFakeTimers();
    const fetchStatus = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ assessmentId: "job-new", status: "queued" }),
      )
      .mockResolvedValueOnce(
        status === "missing"
          ? new Response(null, { status: 404 })
          : Response.json({ assessmentId: "job-new", status }),
      );
    vi.stubGlobal("fetch", fetchStatus);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <MemoryRouter
        initialEntries={["/dashboard/trials?trialRun=job-old&cached=1"]}
      >
        {children}
      </MemoryRouter>
    );
    const { result, unmount } = renderHook(
      () => useTrialRunSelection("patient"),
      { wrapper },
    );
    expect(result.current.cachedLabel).toBe("Cached search results");
    await act(async () =>
      result.current.observeTrial("job-new", "trial", "job-old"),
    );
    expect(result.current.pendingTrialId).toBe("trial");
    expect(result.current.suffix).toContain("trialRun=job-old");
    expect(fetchStatus.mock.calls[0]?.[0]).toBe(
      "/api/patients/patient/trial-candidate-assessments/job-new/status?single=1",
    );
    await act(() => vi.advanceTimersByTimeAsync(1500));
    expect(result.current.pendingTrialId).toBeNull();
    if (status === "completed") {
      expect(result.current.suffix).toBe("?trialRun=job-new");
      expect(result.current.cachedLabel).toBeNull();
    } else {
      expect(result.current.suffix).toBe("?trialRun=job-old&cached=1");
      expect(toast.error).toHaveBeenCalledWith("Unable to assess");
    }
    unmount();
  },
);
