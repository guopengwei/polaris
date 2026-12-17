import { act, cleanup, render } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { useVisibleReadReceipts } from "~/components/messaging/use-visible-read-receipts";

const IDS = ["visible", "not-visible"];
function Fixture() {
  const root = useRef<HTMLDivElement>(null);
  useVisibleReadReceipts({ root, threadId: "one", messageIds: IDS });
  return (
    <div ref={root}>
      <div data-read-receipt-id="visible">Visible message</div>
      <div data-read-receipt-id="not-visible">Other message</div>
    </div>
  );
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("posts only visible IDs after foreground dwell and never for hidden or unmounted views", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  let visible = false;
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() =>
    visible ? "visible" : "hidden",
  );
  let observeCallback: IntersectionObserverCallback | undefined;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        observeCallback = callback;
      }
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
  const send = vi.fn(async () =>
    Response.json({ success: true, markedCount: 1 }),
  );
  vi.stubGlobal("fetch", send);
  const view = render(<Fixture />);
  const target = view.getByText("Visible message");
  const bounds = target.getBoundingClientRect();
  const entry: IntersectionObserverEntry = {
    target,
    isIntersecting: true,
    intersectionRatio: 1,
    boundingClientRect: bounds,
    intersectionRect: bounds,
    rootBounds: null,
    time: 0,
  };
  const intersect = () =>
    observeCallback?.([entry], {} as IntersectionObserver);
  await act(async () => {
    intersect();
    await vi.advanceTimersByTimeAsync(500);
  });
  expect(send).not.toHaveBeenCalled();
  visible = true;
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
    intersect();
  });
  await act(async () => vi.advanceTimersByTimeAsync(100));
  expect(send).not.toHaveBeenCalled();
  await act(async () => vi.advanceTimersByTimeAsync(500));
  expect(send).toHaveBeenCalledOnce();
  expect(send).toHaveBeenCalledWith(
    "/api/messages",
    expect.objectContaining({
      method: "POST",
      body: new URLSearchParams({
        action: "mark-read",
        threadId: "one",
        messageId: "visible",
      }),
    }),
  );
  view.unmount();
  intersect();
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(send).toHaveBeenCalledOnce();
});
