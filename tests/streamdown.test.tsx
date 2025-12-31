import type { ReactTestRenderer } from "react-test-renderer";
import { act, create } from "react-test-renderer";
import { describe, expect, it, vi } from "vitest";

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("~/hooks/use-hydrated", () => ({
  useHydrated: () => false,
}));

function flushPromises() {
  return new Promise<void>((resolve) => {
    setTimeout(() => resolve(), 0);
  });
}

describe("Streamdown", () => {
  it("renders a fallback div for non-markdown content", async () => {
    const { Streamdown } = await import("~/components/ui/streamdown");
    let renderer!: ReactTestRenderer;

    act(() => {
      renderer = create(<Streamdown className="demo">Plain text</Streamdown>);
    });

    const json = renderer.toJSON();

    expect(json).toMatchObject({
      type: "div",
      props: {
        className: expect.stringContaining("demo"),
      },
      children: ["Plain text"],
    });

    expect(json).toMatchObject({
      props: {
        className: expect.stringContaining("whitespace-pre-wrap"),
      },
    });
  });

  it("renders a fallback div for markdown content before hydration", async () => {
    const { Streamdown } = await import("~/components/ui/streamdown");
    let renderer!: ReactTestRenderer;

    await act(async () => {
      renderer = create(<Streamdown className="md">**bold**</Streamdown>);
      await flushPromises();
    });

    expect(renderer.toJSON()).toMatchObject({
      type: "div",
      props: {
        className: expect.stringContaining("md"),
      },
      children: ["**bold**"],
    });
  });
});
