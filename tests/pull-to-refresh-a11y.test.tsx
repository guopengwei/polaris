import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("~/hooks/use-pull-to-refresh", () => ({
  usePullToRefresh: () => ({
    isPulling: false,
    pullDistance: 0,
    isRefreshing: true,
  }),
}));

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    common: { status: { loading: "Loading" } },
  }),
}));

import { PullToRefresh } from "~/components/ui/pull-to-refresh";

describe("PullToRefresh accessibility", () => {
  it("announces refresh progress while keeping its icon decorative", () => {
    render(
      <PullToRefresh>
        <div>Records</div>
      </PullToRefresh>,
    );

    const status = screen.getByRole("status");
    expect(status.textContent).toContain("Loading");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.getAttribute("aria-atomic")).toBe("true");
    expect(status.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
  });
});
