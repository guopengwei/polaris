import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useSupportQueueStream } from "~/lib/hooks/use-support-queue-stream";

class FakeStream {
  static CONNECTING = 0;
  static instances: FakeStream[] = [];
  readyState = 1;
  close = vi.fn();
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  constructor(readonly url: string) {
    FakeStream.instances.push(this);
  }
  message() {
    this.onmessage?.({ data: '{"type":"queue:update"}' });
  }
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  FakeStream.instances = [];
});

it("keeps one connection across renders, coalesces updates and catches up on native reconnect", () => {
  vi.stubGlobal("EventSource", FakeStream);
  vi.useFakeTimers();
  const initial = vi.fn();
  const update = vi.fn();
  const { rerender, unmount } = renderHook(
    ({ actor, callback }) => useSupportQueueStream(actor, callback),
    { initialProps: { actor: "first", callback: initial } },
  );
  const [first] = FakeStream.instances;
  if (!first) throw new Error("Missing connection");
  rerender({ actor: "first", callback: update });
  expect(FakeStream.instances).toHaveLength(1);
  act(() => {
    first.onopen?.();
    first.message();
    first.message();
    first.message();
  });
  expect(initial).not.toHaveBeenCalled();
  expect(update).toHaveBeenCalledTimes(1);
  act(() => vi.advanceTimersByTime(800));
  expect(update).toHaveBeenCalledTimes(2);
  act(() => {
    first.readyState = FakeStream.CONNECTING;
    first.onerror?.();
    vi.advanceTimersByTime(2000);
    first.readyState = 1;
    first.onopen?.();
    first.onopen?.();
  });
  expect(first.close).not.toHaveBeenCalled();
  expect(update).toHaveBeenCalledTimes(3);
  first.readyState = 2;
  first.onerror?.();
  act(() => vi.advanceTimersByTime(5000));
  expect(FakeStream.instances).toHaveLength(1);
  rerender({ actor: "second", callback: update });
  expect(first.close).toHaveBeenCalledOnce();
  const second = FakeStream.instances[1];
  expect(second?.url).toBe("/api/caregiver/queue/stream");
  act(() => {
    second?.message();
    second?.message();
  });
  unmount();
  act(() => vi.advanceTimersByTime(2000));
  expect(update).toHaveBeenCalledTimes(4);
  expect(second?.close).toHaveBeenCalledOnce();
});

it("refreshes server data on an explicitly degraded stream", () => {
  vi.stubGlobal("EventSource", FakeStream);
  const update = vi.fn();
  const { unmount } = renderHook(() =>
    useSupportQueueStream("caregiver", update),
  );
  act(() =>
    FakeStream.instances[0]?.onmessage?.({
      data: '{"type":"queue:degraded"}',
    }),
  );
  expect(update).toHaveBeenCalledOnce();
  unmount();
});
