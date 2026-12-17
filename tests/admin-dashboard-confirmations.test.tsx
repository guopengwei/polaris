import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

const mockSubmit = vi.fn();
const mockRevalidate = vi.fn();

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/services/admin-rnd-contribution.server", () => ({
  getAdminMarketplaceDashboard: vi.fn(),
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: vi.fn(),
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn(),
}));

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return {
    ...actual,
    useFetcher: () => ({
      data: undefined,
      state: "idle",
      submit: mockSubmit,
    }),
    useRevalidator: () => ({ revalidate: mockRevalidate }),
  };
});

vi.mock("~/hooks/use-auth-user", () => ({
  useAuthAdmin: () => ({ user: { id: "admin-1", name: "Ari Admin" } }),
}));

vi.mock("~/hooks/use-mobile", () => ({
  useIsMobile: () => true,
}));

vi.mock("~/hooks/use-relative-time", () => ({
  useRelativeTimeFormatter: () => () => "moments ago",
}));

vi.mock("~/components/ui/select", () => ({
  Select: ({
    children,
    disabled,
    onValueChange,
    value,
  }: {
    children: ReactNode;
    disabled?: boolean;
    onValueChange?: (value: string) => void;
    value?: string;
  }) => (
    <select
      aria-label="Campaign status"
      disabled={disabled}
      value={value}
      onChange={(event) => onValueChange?.(event.currentTarget.value)}
    >
      {children}
    </select>
  ),
  SelectContent: ({ children }: { children: ReactNode }) => children,
  SelectItem: ({ children, value }: { children: ReactNode; value: string }) => (
    <option value={value}>{children}</option>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
}));

function TestRouter({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter>
      <I18nProvider language="en" dictionary={en}>
        {children}
      </I18nProvider>
    </MemoryRouter>
  );
}

const dashboard = {
  metrics: {
    totalCampaigns: 1,
    activeCampaigns: 1,
    totalConsents: 1,
    pendingExports: 0,
    pendingPayouts: 2,
  },
  platformMetrics: {
    totalAccounts: 12,
    patientAccounts: 8,
    caregiverAccounts: 3,
    restrictedAccounts: 1,
  },
  campaigns: [
    {
      id: "campaign-1",
      title: "Cancer Outcomes Study",
      status: "active",
      organizationName: "Polaris Research",
      requestorType: "researcher",
      usageType: "research",
      rewardAmountCents: 500,
      rewardCurrency: "USD",
      rewardType: "fixed",
      startDate: "2026-08-01T00:00:00.000Z",
      endDate: null,
      activeConsents: 1,
      revokedConsents: 0,
      pendingExports: 0,
      pendingRewards: 2,
      lastExportedAt: null,
    },
  ],
  recentConsents: [
    {
      id: "consent-1",
      revision: "legacy:consent-1",
      patientId: "patient-1",
      patientName: "Pat Patient",
      patientEmail: "pat@example.com",
      campaignId: "campaign-1",
      campaignTitle: "Cancer Outcomes Study",
      consentGiven: true,
      consentDate: "2026-08-02T00:00:00.000Z",
      revokedAt: null,
      revokeReason: null,
      lastUpdatedAt: "2026-08-02T00:00:00.000Z",
    },
  ],
  exportJobs: [],
  paymentBatches: [],
  auditEntries: [],
};

async function renderDashboard() {
  const { default: AdminDashboard } = await import("~/routes/admin/dashboard");
  const routeProps = {
    loaderData: { dashboard },
  } as unknown as ComponentProps<typeof AdminDashboard>;
  render(
    <TestRouter>
      <AdminDashboard {...routeProps} />
    </TestRouter>,
  );
}

function submittedFormData(callIndex = 0) {
  const formData = mockSubmit.mock.calls[callIndex]?.[0];
  if (!(formData instanceof FormData)) {
    throw new Error("expected a FormData submission");
  }
  return formData;
}

function first<T>(items: T[]): T {
  const item = items[0];
  if (!item) throw new Error("expected at least one matching element");
  return item;
}

describe("admin dashboard governed-action confirmations", () => {
  beforeEach(() => {
    mockSubmit.mockClear();
    mockRevalidate.mockClear();
  });

  it("confirms a campaign status change before submitting", async () => {
    const user = userEvent.setup();
    await renderDashboard();

    await user.selectOptions(first(screen.getAllByRole("combobox")), "paused");

    const dialog = screen.getByRole("alertdialog");
    expect(within(dialog).getByText(/Cancer Outcomes Study/)).toBeTruthy();
    expect(mockSubmit).not.toHaveBeenCalled();

    await user.click(
      within(dialog).getByRole("button", {
        name: en.admin.dashboard.confirmations.status.confirm,
      }),
    );

    const formData = submittedFormData();
    expect(formData.get("intent")).toBe("update-campaign-status");
    expect(formData.get("campaignId")).toBe("campaign-1");
    expect(formData.get("status")).toBe("paused");
  });

  it("confirms payout and export requests before submitting", async () => {
    const user = userEvent.setup();
    await renderDashboard();

    await user.click(
      first(
        screen.getAllByRole("button", {
          name: en.admin.dashboard.campaignManagement.queuePayouts.idle,
        }),
      ),
    );
    let dialog = screen.getByRole("alertdialog");
    expect(mockSubmit).not.toHaveBeenCalled();
    await user.click(
      within(dialog).getByRole("button", {
        name: en.admin.dashboard.confirmations.payout.confirm,
      }),
    );
    expect(submittedFormData().get("intent")).toBe("queue-payout");

    await user.click(
      first(
        screen.getAllByRole("button", {
          name: en.admin.dashboard.recentConsents.exportButtons.idle,
        }),
      ),
    );
    dialog = screen.getByRole("alertdialog");
    expect(mockSubmit).toHaveBeenCalledTimes(1);
    await user.click(
      within(dialog).getByRole("button", {
        name: en.admin.dashboard.confirmations.export.confirm,
      }),
    );
    expect(submittedFormData(1).get("intent")).toBe("request-export");
    expect(submittedFormData(1).get("patientId")).toBe("patient-1");
  });
});
