import { render, screen } from "@testing-library/react";
import { afterAll, describe, expect, it } from "vitest";

const OriginalResizeObserver = globalThis.ResizeObserver;

class MockResizeObserver {
  constructor(
    private readonly callback: ResizeObserverCallback,
  ) {}

  observe(target: Element) {
    this.callback(
      [
        {
          target,
          contentRect: {
            width: 800,
            height: 400,
            top: 0,
            right: 800,
            bottom: 400,
            left: 0,
            x: 0,
            y: 0,
            toJSON: () => ({}),
          },
        } as ResizeObserverEntry,
      ],
      this as unknown as ResizeObserver,
    );
  }

  disconnect() {}
  unobserve() {}
}

globalThis.ResizeObserver =
  MockResizeObserver as unknown as typeof ResizeObserver;

import { VirtualTable } from "~/components/ui/virtual-table";

describe("VirtualTable accessibility", () => {
  afterAll(() => {
    globalThis.ResizeObserver = OriginalResizeObserver;
  });

  it("exposes table, header, row, and cell semantics", () => {
    render(
      <VirtualTable
        ariaLabel="Documents"
        data={[{ id: "doc-1", title: "Pathology", status: "Ready" }]}
        columns={[
          { key: "title", header: "Document" },
          { key: "status", header: "Status" },
        ]}
      />,
    );

    const table = screen.getByRole("table", { name: "Documents" });
    expect(table.getAttribute("aria-colcount")).toBe("2");
    expect(table.getAttribute("aria-rowcount")).toBe("2");
    expect(screen.getAllByRole("columnheader")).toHaveLength(2);
    expect(screen.getAllByRole("row")).toHaveLength(2);
    expect(screen.getAllByRole("cell")).toHaveLength(2);
  });
});
