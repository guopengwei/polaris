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

describe("useTargetedPolling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", vi.fn());
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: false,
    });
  });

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
