import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireUser = vi.fn();
const mockGetCreditBalance = vi.fn();
const mockGetTransactionHistory = vi.fn();
const mockUseAuthUser = vi.fn();
const mockCheckoutStatus = vi.fn();

type NavLinkMockProps = {
  children: React.ReactNode;
  className?: string | ((state: { isActive: boolean }) => string);
  to: unknown;
};

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return {
    ...actual,
    href: (path: string) => path,
    NavLink: ({ children, className, to }: NavLinkMockProps) => (
      <a
        href={typeof to === "string" ? to : String(to)}
        className={
          typeof className === "function"
            ? className({ isActive: false })
            : className
        }
      >
        {children}
      </a>
    ),
  };
});

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mockRequireUser,
}));

vi.mock("~/lib/services/credits.server", () => ({
  getCreditBalance: mockGetCreditBalance,
  getTransactionHistory: mockGetTransactionHistory,
}));

vi.mock("~/lib/services/stripe.server", () => ({
  getOwnedCheckoutPaymentStatus: mockCheckoutStatus,
}));

vi.mock("~/hooks/use-auth-user", () => ({
  useAuthUser: () => mockUseAuthUser(),
}));

vi.mock("~/lib/i18n/context", () => ({
  useI18n: () => ({ language: "en" }),
  useTranslations: () => ({
    dashboard: {
      settings: {
        menu: {
          title: "Settings",
          account: "Account",
          credits: "Credits",
          appearance: "Appearance",
          language: "Language",
          connections: "Connections",
          notifications: "Notifications",
          sessions: "Sessions",
          password: "Password",
        },
        pages: {
          credits: {
            title: "Credits",
            description: "Manage your credits",
            addCredits: {
              title: "Add credits",
              description: "Use {provider}",
              helper: "Buy more credits",
              cta: "Buy credits",
            },
            history: {
              title: "History",
              description: "Recent activity",
              empty: "No history yet",
              headers: {
                date: "Date",
                type: "Type",
                description: "Description",
                amount: "Amount",
              },
            },
          },
        },
      },
      billing: {
        transactions: {
          badgeLabels: {
            purchase: "Purchase",
            usage: "Usage",
            reservation: "Reserved",
            refund: "Refund",
            release: "Released",
            freeTrial: "Free trial",
          },
        },
      },
    },
  }),
}));

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("settings credits route", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockGetCreditBalance.mockResolvedValue({
      userId: "user-1",
      balance: 24,
      reservedBalance: 0,
      lifetimePurchased: 45,
      lifetimeUsed: 21,
      freeTrialUsed: 0,
      freeTrialRemaining: 0,
    });
    mockGetTransactionHistory.mockResolvedValue([]);
    mockCheckoutStatus.mockResolvedValue(null);
    mockUseAuthUser.mockReturnValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
      },
    });
  });

  it("allows caregiver users to load credits settings", async () => {
    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
      },
    });

    const { loader } = await import("~/routes/settings/credits");
    const result = (await loader({
      request: new Request("https://polaris.test/settings/credits"),
    } as never)) as {
      data: {
        balance: { balance: number };
        transactions: unknown[];
      };
    };

    expect(result.data.balance.balance).toBe(24);
    expect(result.data.transactions).toEqual([]);
    expect(mockGetCreditBalance).toHaveBeenCalledWith("caregiver-1");
    expect(mockGetTransactionHistory).toHaveBeenCalledWith("caregiver-1", 10);
    expect(mockCheckoutStatus).toHaveBeenCalledWith("caregiver-1", null);
  });

  it("redirects unsupported roles to account settings", async () => {
    mockRequireUser.mockResolvedValue({
      user: {
        id: "admin-1",
        role: "admin",
      },
    });

    const { loader } = await import("~/routes/settings/credits");

    try {
      await loader({
        request: new Request("https://polaris.test/settings/credits"),
      } as never);
      throw new Error("Expected loader to redirect unsupported roles");
    } catch (error) {
      expect(error).toBeInstanceOf(Response);
      const response = error as Response;
      expect(response.status).toBe(302);
      expect(response.headers.get("Location")).toBe("/settings/account");
    }
  });
});

describe("settings menu", () => {
  it("shows the credits tab for caregivers", async () => {
    mockUseAuthUser.mockReturnValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
      },
    });

    const { Menu } = await import("~/components/settings/settings-menu");

    render(<Menu />);

    const creditLink = screen.getByRole("link", { name: "Credits" });
    expect(creditLink.getAttribute("href")).toBe("/settings/credits");
  });
});
