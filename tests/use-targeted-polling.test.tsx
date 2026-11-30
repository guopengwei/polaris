import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePollingSignatureRevalidation } from "~/lib/hooks/use-polling-signature-revalidation";
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";

const fetcherLoad = vi.fn();

vi.mock("react-router", () => ({
  useFetcher: () => ({
    data: undefined,
    load: fetcherLoad,
    state: "idle",
  }),
}));

function PollingProbe({
  onData = vi.fn(),
}: {
  onData?: (data: unknown) => void;
}) {
  useTargetedPolling<{ signature: string }>({
    url: "/api/poll/guideline-jobs?patientId=proxy-1&audience=caregiver",
    onData,
  });

  return <div>alive</div>;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", vi.fn());
  Object.defineProperty(document, "hidden", {
    configurable: true,
    value: false,
  });
});

describe("useTargetedPolling", () => {
  it("uses background fetch so non-ok polling responses do not route to error boundaries", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ error: "forbidden" }), { status: 403 }),
    );
    const onData = vi.fn();

    render(<PollingProbe onData={onData} />);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        "/api/poll/guideline-jobs?patientId=proxy-1&audience=caregiver",
        expect.objectContaining({
          headers: expect.objectContaining({
            Accept: "application/json",
          }),
        }),
      );
    });

    expect(fetcherLoad).not.toHaveBeenCalled();
    expect(onData).not.toHaveBeenCalled();
    expect(screen.getByText("alive")).toBeTruthy();
  });

  it("can defer signature revalidation until a terminal polling state", () => {
    const revalidate = vi.fn();
    const { result } = renderHook(() =>
      usePollingSignatureRevalidation({
        isActive: true,
        revalidate,
      }),
    );

    act(() => {
      result.current("processing-signature", {
        revalidateOnlyWhen: () => false,
      });
    });
    act(() => {
      result.current("updated-processing-signature", {
        revalidateOnlyWhen: () => false,
      });
    });
    act(() => {
      result.current("ready-signature", {
        revalidateOnlyWhen: () => true,
      });
    });

    expect(revalidate).toHaveBeenCalledTimes(1);
  });
});

it("keeps an in-flight manual request across automatic ticks and discards it when scope changes", async () => {
  vi.useFakeTimers();
  let finish!: (response: Response) => void;
  const pending = new Promise<Response>((resolve) => {
    finish = resolve;
  });
  const onData = vi.fn();
  const transport = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(Response.json({ id: "initial" }))
    .mockImplementationOnce(() => pending)
    .mockResolvedValue(Response.json({ id: "new" }));
  try {
    const { result, rerender, unmount } = renderHook(
      ({ url }) => useTargetedPolling({ url, onData }),
      { initialProps: { url: "/first" } },
    );
    await act(() => vi.advanceTimersByTimeAsync(0));
    act(() => result.current.load("/alternate"));
    act(() => result.current.load("/alternate"));
    await act(() => vi.advanceTimersByTimeAsync(8000));
    expect(transport.mock.calls.map(([url]) => url)).toEqual([
      "/first",
      "/alternate",
    ]);
    rerender({ url: "/next" });
    expect(transport.mock.calls[1]?.[1]?.signal?.aborted).toBe(true);
    await act(async () => finish(Response.json({ id: "stale" })));
    expect(onData.mock.calls).toEqual([[{ id: "initial" }], [{ id: "new" }]]);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.restoreAllMocks();
    vi.useRealTimers();
  }
});

it("ages a stable queue from two to four to eight second polling", async () => {
  vi.useFakeTimers();
  const start = new Date("2026-01-01T00:00:00Z");
  vi.setSystemTime(start);
  const pendingItems = [{ queuedAt: start }];
  const times: number[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
    times.push((Date.now() - start.getTime()) / 1000);
    return Response.json({});
  });
  try {
    const { unmount } = renderHook(() =>
      useTargetedPolling({ url: "/progress", pendingItems }),
    );
    await act(() => vi.advanceTimersByTimeAsync(98_000));
    expect(times).toEqual([
      0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 34, 38, 42, 46,
      50, 54, 58, 62, 66, 70, 74, 78, 82, 86, 90, 98,
    ]);
    unmount();
  } finally {
    vi.restoreAllMocks();
    vi.useRealTimers();
  }
});

it.each([
  { pendingItems: [{}], expectedMs: 4000 },
  { pendingItems: [], expectedMs: 8000 },
])(
  "uses the documented $expectedMs interval without a known queue time",
  async ({ pendingItems, expectedMs }) => {
    vi.useFakeTimers();
    const transport = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => Response.json({}));
    try {
      const { unmount } = renderHook(() =>
        useTargetedPolling({ url: "/queue", pendingItems }),
      );
      await act(() => vi.advanceTimersByTimeAsync(expectedMs - 1));
      expect(transport).toHaveBeenCalledTimes(1);
      await act(() => vi.advanceTimersByTimeAsync(1));
      expect(transport).toHaveBeenCalledTimes(2);
      unmount();
    } finally {
      vi.restoreAllMocks();
      vi.useRealTimers();
    }
  },
);
