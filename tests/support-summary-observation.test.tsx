import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useSupportObservation } from "~/lib/hooks/use-support-observation";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it("waits for an online foreground tab, revalidates only on change, and ignores old patient responses", async () => {
  vi.useFakeTimers();
  vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  let complete: (response: Response) => void = () => {
    throw new Error("missing request");
  };
  const fetchStatus = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ signature: "same" }))
    .mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          complete = resolve;
        }),
    )
    .mockResolvedValueOnce(Response.json({ signature: "changed" }));
  vi.stubGlobal("fetch", fetchStatus);
  const revalidate = vi.fn().mockResolvedValue(undefined);
  const { rerender, unmount } = renderHook(
    ({ url }) => useSupportObservation(url, "same", 2000, revalidate),
    { initialProps: { url: "/patient-A" } },
  );
  await act(() => vi.advanceTimersByTimeAsync(5000));
  expect(fetchStatus).not.toHaveBeenCalled();
  online.mockReturnValue(true);
  await act(async () => {
    window.dispatchEvent(new Event("online"));
  });
  expect(fetchStatus).toHaveBeenCalledTimes(1);
  expect(revalidate).not.toHaveBeenCalled();
  await act(() => vi.advanceTimersByTimeAsync(2000));
  rerender({ url: "/patient-B" });
  await act(async () => {
    complete(Response.json({ signature: "late" }));
  });
  expect(revalidate).not.toHaveBeenCalled();
  await act(() => vi.advanceTimersByTimeAsync(2000));
  expect(revalidate).toHaveBeenCalledOnce();
  unmount();
});
