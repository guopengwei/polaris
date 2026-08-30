import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import { SecondOpinionHero } from "~/routes/dashboard/second-opinion";

vi.mock("@workers/shared/bindings", () => ({
  getRuntimeEnv: vi.fn(() => ({})),
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/services/second-opinion-worker.server", () => ({
  scheduleSecondOpinionJob: vi.fn(),
}));

describe("second-opinion request layout", () => {
  it("keeps the request state compact without the clinical-question grid", () => {
    const router = createMemoryRouter(
      [
        {
          path: "/dashboard/second-opinion",
          element: (
            <I18nProvider dictionary={en} language="en">
              <SecondOpinionHero
                report={null}
                jobs={[]}
                selectedGuidelineId="guideline-1"
                latestSnapshotHash="snapshot-1"
                onJobQueued={vi.fn()}
                canRunAdvancedAnalysis
              />
            </I18nProvider>
          ),
        },
      ],
      { initialEntries: ["/dashboard/second-opinion"] },
    );

    render(<RouterProvider router={router} />);

    const heading = screen.getByRole("heading", {
      name: "Independent Second Opinion",
    });
    expect(heading.className).not.toContain("sr-only");
    expect(
      screen.getByRole("button", { name: "Request Second Opinion" }),
    ).toBeTruthy();
    expect(
      screen.getByText("Using your latest records—no prior analysis needed."),
    ).toBeTruthy();
    expect(
      screen.queryByText(
        "Our comprehensive second opinion automatically addresses:",
      ),
    ).toBeNull();
    expect(screen.queryByText("Diagnostic certainty:")).toBeNull();
  });

  it("keeps generation controls out of the patient read-only view", () => {
    const router = createMemoryRouter(
      [
        {
          path: "/dashboard/second-opinion",
          element: (
            <I18nProvider dictionary={en} language="en">
              <SecondOpinionHero
                report={null}
                jobs={[]}
                selectedGuidelineId="guideline-1"
                latestSnapshotHash="snapshot-1"
                onJobQueued={vi.fn()}
                canRunAdvancedAnalysis={false}
              />
            </I18nProvider>
          ),
        },
      ],
      { initialEntries: ["/dashboard/second-opinion"] },
    );

    render(<RouterProvider router={router} />);

    expect(
      screen.getByRole("heading", { name: "Independent Second Opinion" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Request Second Opinion" }),
    ).toBeNull();
  });
});
