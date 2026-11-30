import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useForegroundTask } from "~/lib/hooks/use-foreground-task";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("runs the current task once at a time and clears timers on scope or visibility changes", async () => {
  vi.useFakeTimers();
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  let finish!: () => void;
  const initial = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  const next = vi.fn();
  const { rerender, unmount } = renderHook<
    void,
    { scope: string | null; run: () => Promise<void> | void }
  >(
    ({
      scope,
      run,
    }: {
      scope: string | null;
      run: () => Promise<void> | void;
    }) =>
      useForegroundTask({ scope, run, intervalMs: 100, runImmediately: true }),
    { initialProps: { scope: "a", run: initial } },
  );
  rerender({ scope: "a", run: next });
  await act(() => vi.advanceTimersByTimeAsync(500));
  expect(initial).toHaveBeenCalledTimes(1);
  expect(next).not.toHaveBeenCalled();
  await act(async () => finish());
  await act(() => vi.advanceTimersByTimeAsync(100));
  expect(next).toHaveBeenCalledTimes(1);

  hidden.mockReturnValue(true);
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  await act(() => vi.advanceTimersByTimeAsync(500));
  expect(next).toHaveBeenCalledTimes(1);
  hidden.mockReturnValue(false);
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  expect(next).toHaveBeenCalledTimes(2);

  rerender({ scope: "b", run: next });
  expect(next).toHaveBeenCalledTimes(3);
  rerender({ scope: null, run: next });
  await act(() => vi.advanceTimersByTimeAsync(500));
  expect(next).toHaveBeenCalledTimes(3);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
