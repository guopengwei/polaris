import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import {
  VirtualScroll,
  type VirtualScrollItem,
} from "~/components/ui/virtual-scroll";

describe("VirtualScroll", () => {
  beforeEach(() => {
    globalThis.ResizeObserver = class ResizeObserver {
      private readonly callback: ResizeObserverCallback;

      constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
      }

      observe(target: Element) {
        this.callback(
          [
            {
              contentRect: {
                height: 100,
              },
              target,
            } as ResizeObserverEntry,
          ],
          this,
        );
      }

      disconnect() {}

      unobserve() {}
    };
  });

  it("renders only the tail slice near the end of the list", async () => {
    const items: VirtualScrollItem[] = Array.from(
      { length: 10 },
      (_, index) => ({
        id: index,
        data: `item-${index}`,
      }),
    );

    const { container } = render(
      <VirtualScroll
        items={items}
        itemHeight={50}
        height={100}
        overscan={0}
        renderItem={(item) => <div>{String(item.data)}</div>}
      />,
    );

    const scroller = container.firstChild as HTMLDivElement;
    scroller.scrollTop = 450;
    fireEvent.scroll(scroller);

    await waitFor(() => expect(screen.getByText("item-9")).toBeDefined());
    expect(screen.queryByText("item-0")).toBeNull();
    expect(screen.queryByText("item-8")).toBeNull();
  });
});

it("repositions following rows when wrapped content grows or shrinks", async () => {
  const observers = new Map<Element, ResizeObserverCallback>();
  globalThis.ResizeObserver = class ResizeObserver {
    constructor(private callback: ResizeObserverCallback) {}
    observe(target: Element) {
      observers.set(target, this.callback);
    }
    disconnect() {}
    unobserve() {}
  };
  const { container } = render(
    <VirtualScroll
      items={[
        { id: "review", data: "Review" },
        { id: "ready", data: "Ready" },
      ]}
      itemHeight={80}
      measureItems
      height={400}
      renderItem={(item) => <div>{item.data}</div>}
    />,
  );
  const resize = async (element: Element, height: number) => {
    act(() =>
      observers.get(element)?.(
        [{ target: element, contentRect: { height } } as ResizeObserverEntry],
        {} as ResizeObserver,
      ),
    );
  };
  const scroller = container.firstElementChild;
  if (!scroller) throw new Error("Missing scroller");
  await resize(scroller, 400);
  const review = screen.getByText("Review").parentElement;
  const ready = screen.getByText("Ready").parentElement;
  if (!review || !ready) throw new Error("Missing row wrappers");
  await resize(review, 145);
  expect(ready.style.top).toBe("145px");
  expect(review.style.height).toBe("");
  await resize(review, 69);
  expect(ready.style.top).toBe("69px");
});
