import { render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const useFetcherMock = vi.fn();

vi.mock("react-router", () => ({
  useFetcher: (...args: unknown[]) => useFetcherMock(...args),
  useRouteLoaderData: () => ({
    ENV: {
      CREDIT_PRICE_CENTS: 100,
    },
  }),
}));

vi.mock("~/lib/i18n/context", () => ({
  useI18n: () => ({ language: "en" }),
  useTranslations: () => ({
    common: {
      actions: {
        close: "Close",
      },
      status: {
        loadingIndicator: "Loading",
      },
    },
    dashboard: {
      billing: {
        purchaseDialog: {
          title: "Buy credits",
          descriptionTemplate:
            "{creditsPerAnalysis} credits per analysis at {pricePerCredit} per credit",
          quickSelectLabel: "Quick select",
          popularBadge: "Popular",
          analysisCount: {
            zero: "0 analyses",
            one: "1 analysis",
            other: "{count} analyses",
          },
          customAmountLabel: "Custom amount",
          customAmountPlaceholder: "Minimum {minCredits}",
          customAmountError: "Minimum {minCredits}",
          summaryLabel: "{count} credits",
          summaryAnalysisTemplate: "{analysisLabel}",
          submit: {
            processing: "Processing",
            defaultTemplate: "Buy {credits} for {price}",
          },
          stripeNote: "Powered by Stripe",
        },
      },
    },
  }),
}));

vi.mock("~/lib/i18n/format", () => ({
  formatCountTranslation: (
    translation: { zero: string; one: string; other: string },
    count: number,
  ) => {
    if (count === 0) return translation.zero;
    if (count === 1) return translation.one;
    return translation.other.replace("{count}", String(count));
  },
  formatTranslation: (
    template: string,
    values: Record<string, string | number>,
  ) =>
    Object.entries(values).reduce(
      (result, [key, value]) => result.replace(`{${key}}`, String(value)),
      template,
    ),
}));

vi.mock("~/lib/i18n/intl", () => ({
  getIntlLocaleTag: () => "en-US",
}));

import { PurchaseCreditsDialog } from "~/components/billing/PurchaseCreditsDialog";

describe("PurchaseCreditsDialog", () => {
  beforeEach(() => {
    useFetcherMock.mockReset();
  });

  it("redirects from an effect so the same checkout url is not reassigned on rerender", async () => {
    const assignMock = vi.fn();
    const originalLocation = window.location;

    Object.defineProperty(window, "location", {
      configurable: true,
      value: {
        ...originalLocation,
        assign: assignMock,
      },
    });

    useFetcherMock.mockReturnValue({
      state: "idle",
      data: {
        url: "https://checkout.stripe.test/session",
      },
      submit: vi.fn(),
    });

    try {
      const { rerender } = render(
        <PurchaseCreditsDialog open onOpenChange={() => undefined} />,
      );

      await waitFor(() =>
        expect(assignMock).toHaveBeenCalledWith(
          "https://checkout.stripe.test/session",
        ),
      );

      rerender(<PurchaseCreditsDialog open onOpenChange={() => undefined} />);

      expect(assignMock).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, "location", {
        configurable: true,
        value: originalLocation,
      });
    }
  });
});
