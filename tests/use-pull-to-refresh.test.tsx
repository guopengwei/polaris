import { act, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRevalidate = vi.fn();
const mockRevalidator = {
  state: "idle" as "idle" | "loading",
  revalidate: mockRevalidate,
};

vi.mock("react-router", () => ({
  useRevalidator: () => mockRevalidator,
}));

import { usePullToRefresh } from "~/hooks/use-pull-to-refresh";

function Harness({
  onRefresh,
  threshold = 80,
}: {
  onRefresh?: () => void | Promise<void>;
  threshold?: number;
}) {
  usePullToRefresh({ onRefresh, threshold });
  return <div data-testid="pull-target">content</div>;
}

function dispatchTouchEvent(
  type: "touchstart" | "touchmove" | "touchend",
  target: HTMLElement,
  clientY?: number,
) {
  const event = new Event(type, {
    bubbles: true,
    cancelable: true,
  }) as TouchEvent;

  Object.defineProperty(event, "touches", {
    configurable: true,
    value:
      clientY === undefined
        ? []
        : [
            {
              clientY,
            },
          ],
  });

  target.dispatchEvent(event);
}

describe("usePullToRefresh", () => {
  beforeEach(() => {
    mockRevalidate.mockReset();
    mockRevalidator.state = "idle";

    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockReturnValue({ matches: true }),
    });

    Object.defineProperty(window, "scrollY", {
      configurable: true,
      value: 0,
    });
  });

  it("uses the latest pull distance on touchend even before the RAF state update flushes", async () => {
    const onRefresh = vi.fn();
    let queuedFrame: FrameRequestCallback | undefined;

    window.requestAnimationFrame = vi.fn((callback: FrameRequestCallback) => {
      queuedFrame = callback;
      return 1;
    });
    window.cancelAnimationFrame = vi.fn();

    const { getByTestId } = render(<Harness onRefresh={onRefresh} />);

    const target = getByTestId("pull-target");
    act(() => {
      dispatchTouchEvent("touchstart", target, 0);
      dispatchTouchEvent("touchmove", target, 200);
      dispatchTouchEvent("touchend", target);
    });

    await waitFor(() => expect(onRefresh).toHaveBeenCalledTimes(1));
    expect(queuedFrame).toBeTypeOf("function");
  });

  it("does not churn document touch listeners when threshold changes or pull state updates", async () => {
    window.requestAnimationFrame = vi.fn((callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });
    window.cancelAnimationFrame = vi.fn();

    const addEventListenerSpy = vi.spyOn(document, "addEventListener");
    const removeEventListenerSpy = vi.spyOn(document, "removeEventListener");

    try {
      const { getByTestId, rerender } = render(<Harness threshold={80} />);

      rerender(<Harness threshold={120} />);

      const target = getByTestId("pull-target");
      act(() => {
        dispatchTouchEvent("touchstart", target, 0);
        dispatchTouchEvent("touchmove", target, 120);
      });

      await waitFor(() => {
        const touchStartAdds = addEventListenerSpy.mock.calls.filter(
          ([eventName]) => eventName === "touchstart",
        );
        const touchMoveAdds = addEventListenerSpy.mock.calls.filter(
          ([eventName]) => eventName === "touchmove",
        );
        const touchEndAdds = addEventListenerSpy.mock.calls.filter(
          ([eventName]) => eventName === "touchend",
        );

        expect(touchStartAdds).toHaveLength(1);
        expect(touchMoveAdds).toHaveLength(1);
        expect(touchEndAdds).toHaveLength(1);
      });

      expect(
        removeEventListenerSpy.mock.calls.filter(
          ([eventName]) =>
            eventName === "touchstart" ||
            eventName === "touchmove" ||
            eventName === "touchend",
        ),
      ).toHaveLength(0);
    } finally {
      addEventListenerSpy.mockRestore();
      removeEventListenerSpy.mockRestore();
    }
  });
});
