import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

vi.mock("react-router", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("caregiver credit summary card", () => {
  it("renders the analyses remaining and buy link", async () => {
    const { CreditSummaryCard } = await import(
      "~/components/caregiver/dashboard/credit-summary-card"
    );

    render(
      <I18nProvider language="en" dictionary={en}>
        <CreditSummaryCard
          summary={{
            status: "ready",
            balance: 36,
            freeTrialRemaining: 18,
            freeTrialLimit: 200,
            lifetimeUsed: 164,
          }}
          to="/settings/credits"
        />
      </I18nProvider>,
    );

    const buyCreditsLink = screen.getByRole("link", {
      name: en.dashboard.caregiver.creditsCard.cta,
    });

    expect(
      screen.getByText(en.dashboard.caregiver.creditsCard.title),
    ).toBeTruthy();
    // 36 credits / 9 per analysis = 4 analyses remaining
    expect(screen.getByText("4")).toBeTruthy();
    expect(screen.getByText(/analyses remaining/i)).toBeTruthy();
    expect(screen.getByText("18 of 200 free credits remaining")).toBeTruthy();
    expect(buyCreditsLink.getAttribute("href")).toBe("/settings/credits");
  });

  it("renders the unavailable fallback without the free-trial copy", async () => {
    const { CreditSummaryCard } = await import(
      "~/components/caregiver/dashboard/credit-summary-card"
    );

    render(
      <I18nProvider language="en" dictionary={en}>
        <CreditSummaryCard
          summary={{ status: "unavailable" }}
          to="/settings/credits"
        />
      </I18nProvider>,
    );

    expect(
      screen.getByText(en.dashboard.caregiver.creditsCard.unavailable),
    ).toBeTruthy();
    expect(screen.queryByText(/free credits/i)).toBeNull();
  });
});
