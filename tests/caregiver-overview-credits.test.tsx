import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

const mockRequireUser = vi.fn();
const mockResolveEffectiveAiLanguage = vi.fn();
const mockGetMergedDictionary = vi.fn();
const mockGetCaregiverPatients = vi.fn();
const mockGetUserThreads = vi.fn();
const mockGetSupportQueue = vi.fn();
const mockGetUpcomingCaregiverTasks = vi.fn();
const mockGetCaregiverAuditEntries = vi.fn();
const mockGetCaregiverAuditResourceTypes = vi.fn();
const mockGetProxyPatientsWithProfiles = vi.fn();
const mockGetCreditBalance = vi.fn();
const mockReportError = vi.fn();

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return {
    ...actual,
    Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
      <a href={to}>{children}</a>
    ),
  };
});

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mockRequireUser,
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguage: mockResolveEffectiveAiLanguage,
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: mockGetMergedDictionary,
}));

vi.mock("~/lib/services/caregiver-access.server", () => ({
  getCaregiverPatients: mockGetCaregiverPatients,
  getUpcomingCaregiverTasks: mockGetUpcomingCaregiverTasks,
}));

vi.mock("~/lib/services/messaging.server", () => ({
  getUserThreads: mockGetUserThreads,
}));

vi.mock("~/lib/services/support-queue.server", () => ({
  getSupportQueue: mockGetSupportQueue,
}));

vi.mock("~/lib/services/patient-audit.server", () => ({
  getCaregiverAuditEntries: mockGetCaregiverAuditEntries,
  getCaregiverAuditResourceTypes: mockGetCaregiverAuditResourceTypes,
}));

vi.mock("~/lib/services/proxy-patient.server", () => ({
  getProxyPatientsWithProfiles: mockGetProxyPatientsWithProfiles,
}));

vi.mock("~/lib/services/credits.server", () => ({
  getCreditBalance: mockGetCreditBalance,
}));

vi.mock("~/lib/utils/error-reporting.server", () => ({
  reportError: mockReportError,
}));

vi.mock("~/components/caregiver/dashboard/priority-inbox", () => ({
  PriorityInbox: () => <div>Priority Inbox</div>,
}));

vi.mock("~/components/caregiver/dashboard/quick-actions", () => ({
  QuickActions: () => <div>Quick Actions</div>,
}));

vi.mock("~/components/caregiver/dashboard/upcoming-tasks", () => ({
  UpcomingTasks: () => <div>Upcoming Tasks</div>,
}));

vi.mock("~/components/caregiver/proxy/create-proxy-patient-dialog", () => ({
  CreateProxyPatientDialog: () => <div>Create Proxy</div>,
}));

vi.mock("~/components/layout/page-header", () => ({
  PageHeader: ({
    description,
    title,
  }: {
    description?: string;
    title: React.ReactNode;
  }) => (
    <div>
      <div>{title}</div>
      <div>{description}</div>
    </div>
  ),
}));

vi.mock("~/components/patient/recent-activity", () => ({
  RecentActivity: () => <div>Recent Activity</div>,
}));

vi.mock("~/components/ui/metric-card", () => ({
  MetricCard: ({ title, value }: { title: string; value: number }) => (
    <div>
      {title}:{value}
    </div>
  ),
}));

vi.mock("~/hooks/use-relative-time", () => ({
  useRelativeTimeFormatter: () => () => "moments ago",
}));

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("caregiver overview credits", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
        name: "Ari",
        email: "ari@example.com",
        isProfessional: false,
      },
    });
    mockResolveEffectiveAiLanguage.mockResolvedValue("en");
    mockGetMergedDictionary.mockReturnValue(en);
    mockGetCaregiverPatients.mockResolvedValue([]);
    mockGetUserThreads.mockResolvedValue([]);
    mockGetSupportQueue.mockResolvedValue({ items: [] });
    mockGetUpcomingCaregiverTasks.mockResolvedValue([]);
    mockGetCaregiverAuditEntries.mockResolvedValue([]);
    mockGetCaregiverAuditResourceTypes.mockResolvedValue([]);
    mockGetProxyPatientsWithProfiles.mockResolvedValue([]);
    mockGetCreditBalance.mockResolvedValue({
      userId: "caregiver-1",
      balance: 18,
      reservedBalance: 0,
      lifetimePurchased: 18,
      lifetimeUsed: 0,
      freeTrialUsed: 0,
      freeTrialRemaining: 36,
    });
  });

  it("includes caregiver credit summary in the overview payload", async () => {
    const { loader } = await import("~/routes/dashboard/support");
    const result = (await loader({
      request: new Request(
        "https://polaris.test/dashboard/support?patients=pending",
      ),
    } as never)) as {
      data: {
        creditSummary?: {
          status: string;
          balance?: number;
          freeTrialRemaining?: number;
          freeTrialLimit?: number;
          lifetimeUsed?: number;
        };
        patientView?: string;
      };
    };

    expect(result.data.creditSummary).toEqual({
      status: "ready",
      balance: 18,
      freeTrialRemaining: 36,
      freeTrialLimit: 36,
      lifetimeUsed: 0,
    });
    expect(result.data.patientView).toBe("pending");
  });

  it("includes professional membership in the caregiver overview payload", async () => {
    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
        name: "Ari",
        email: "ari@example.com",
        isProfessional: true,
      },
    });

    const { loader } = await import("~/routes/dashboard/support");
    const result = (await loader({
      request: new Request("https://polaris.test/dashboard/support"),
    } as never)) as {
      data: {
        caregiver?: {
          isProfessional?: boolean;
          role?: string;
        };
      };
    };

    expect(result.data.caregiver?.isProfessional).toBe(true);
    expect(result.data.caregiver?.role).toBe("caregiver_support");
  });

  it("keeps the overview alive when the credit lookup fails", async () => {
    mockGetCreditBalance.mockRejectedValue(new Error("boom"));

    const { loader } = await import("~/routes/dashboard/support");
    const result = (await loader({
      request: new Request("https://polaris.test/dashboard/support"),
    } as never)) as {
      data: {
        creditSummary?: { status: string };
      };
    };

    expect(result.data.creditSummary).toEqual({ status: "unavailable" });
    expect(mockReportError).toHaveBeenCalledWith(
      "caregiver_overview_credit_summary_failed",
      expect.any(Error),
      { caregiverId: "caregiver-1" },
    );
  });

  it("renders a manage credits link on the overview page", async () => {
    const { default: SupportTeamOverviewRoute } = await import(
      "~/routes/dashboard/support"
    );

    render(
      <I18nProvider language="en" dictionary={en}>
        <SupportTeamOverviewRoute
          loaderData={
            {
              caregiver: {
                id: "caregiver-1",
                name: "Ari",
                email: "ari@example.com",
                role: "caregiver_support",
                isProfessional: true,
              },
              patients: [],
              threads: [],
              priorityItems: [],
              upcomingTasks: [],
              recentActivity: [],
              auditResourceTypes: [],
              proxyPatients: [],
              metaTitle: "Caregiver Home",
              creditSummary: {
                status: "ready",
                balance: 18,
                freeTrialRemaining: 36,
                freeTrialLimit: 36,
                lifetimeUsed: 0,
              },
            } as never
          }
        />
      </I18nProvider>,
    );

    const manageCreditsLink = screen.getByRole("link", {
      name: en.dashboard.caregiver.creditsCard.cta,
    });

    expect(manageCreditsLink.getAttribute("href")).toBe("/settings/credits");
    expect(
      screen
        .getByRole("link", {
          name: en.dashboard.caregiver.pendingInvitationsCount.replace(
            "{count}",
            "0",
          ),
        })
        .getAttribute("href"),
    ).toBe("?patients=pending");
    expect(
      screen.getByText(
        en.dashboard.caregiver.professionalMembership.enabledDescription,
      ),
    ).toBeTruthy();
    expect(
      screen.getAllByText(
        en.dashboard.caregiver.professionalMembership.enabledBadge,
      ).length,
    ).toBeGreaterThan(0);
    expect(
      await screen.findByText(en.dashboard.caregiver.professionalTools.title),
    ).toBeTruthy();
    expect(
      screen.getByText(en.dashboard.caregiver.professionalTools.hisExportTitle),
    ).toBeTruthy();
    expect(
      screen.getByText(
        en.dashboard.caregiver.professionalTools.patientEducationTitle,
      ),
    ).toBeTruthy();
  });

  it("hides professional tools for non-professional caregivers", async () => {
    const { default: SupportTeamOverviewRoute } = await import(
      "~/routes/dashboard/support"
    );

    render(
      <I18nProvider language="en" dictionary={en}>
        <SupportTeamOverviewRoute
          loaderData={
            {
              caregiver: {
                id: "caregiver-1",
                name: "Ari",
                email: "ari@example.com",
                role: "caregiver_support",
                isProfessional: false,
              },
              patients: [],
              threads: [],
              priorityItems: [],
              upcomingTasks: [],
              recentActivity: [],
              auditResourceTypes: [],
              proxyPatients: [],
              metaTitle: "Caregiver Home",
              creditSummary: {
                status: "ready",
                balance: 18,
                freeTrialRemaining: 36,
                freeTrialLimit: 36,
                lifetimeUsed: 0,
              },
            } as never
          }
        />
      </I18nProvider>,
    );

    expect(
      screen.queryByText(en.dashboard.caregiver.professionalTools.title),
    ).toBeNull();
  });
});
