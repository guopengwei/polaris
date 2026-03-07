import { act, create, type ReactTestInstance } from "react-test-renderer";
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
  it("renders the caregiver balance and manage link", async () => {
    const { CreditSummaryCard } = await import(
      "~/components/caregiver/dashboard/credit-summary-card"
    );

    let renderer: ReturnType<typeof create> | undefined;
    act(() => {
      renderer = create(
        <I18nProvider language="en" dictionary={en}>
          <CreditSummaryCard
            summary={{
              status: "ready",
              balance: 36,
              freeTrialRemaining: 18,
            }}
            to="/settings/credits"
          />
        </I18nProvider>,
      );
    });

    if (!renderer) {
      throw new Error("renderer not created");
    }

    const tree = JSON.stringify(renderer.toJSON());
    const links = renderer.root.findAll(
      (node: ReactTestInstance) =>
        node.type === "a" && node.props.href === "/settings/credits",
    );

    expect(tree).toContain("Credits");
    expect(tree).toContain("36");
    expect(tree).toContain("Manage credits");
    expect(tree).toContain("free credits");
    expect(links).toHaveLength(1);
  });

  it("renders the unavailable fallback without the free-trial copy", async () => {
    const { CreditSummaryCard } = await import(
      "~/components/caregiver/dashboard/credit-summary-card"
    );

    let renderer: ReturnType<typeof create> | undefined;
    act(() => {
      renderer = create(
        <I18nProvider language="en" dictionary={en}>
          <CreditSummaryCard
            summary={{ status: "unavailable" }}
            to="/settings/credits"
          />
        </I18nProvider>,
      );
    });

    if (!renderer) {
      throw new Error("renderer not created");
    }

    const tree = JSON.stringify(renderer.toJSON());

    expect(tree).toContain("Credits unavailable");
    expect(tree).not.toContain("free credits");
    expect(tree).toContain("Manage credits");
  });
});
