import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
