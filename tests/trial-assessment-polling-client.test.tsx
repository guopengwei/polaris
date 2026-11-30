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
