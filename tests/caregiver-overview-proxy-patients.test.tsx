import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from "react-test-renderer";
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
    Form: ({
      action,
      children,
      method,
      onSubmit,
    }: {
      action?: string;
      children: React.ReactNode;
      method?: string;
      onSubmit?: (event: unknown) => void;
    }) => (
      <form action={action} method={method} onSubmit={onSubmit}>
        {children}
      </form>
    ),
    Link: ({
      children,
      to,
      ...props
    }: {
      children: React.ReactNode;
      to: string;
    }) => (
      <a href={to} {...props}>
        {children}
      </a>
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

describe("caregiver overview proxy patients", () => {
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

  it("renders a direct delete action beside open dashboard for proxy cards", async () => {
    const { default: SupportTeamOverviewRoute } = await import(
      "~/routes/dashboard/caregiver-overview"
    );

    let renderer: ReactTestRenderer | undefined;
    act(() => {
      renderer = create(
        <I18nProvider language="en" dictionary={en}>
          <SupportTeamOverviewRoute
            loaderData={
              {
                caregiver: {
                  id: "caregiver-1",
                  name: "Ari",
                  email: "ari@example.com",
                  isProfessional: false,
                },
                patients: [],
                threads: [],
                priorityItems: [],
                upcomingTasks: [],
                recentActivity: [],
                auditResourceTypes: [],
                metaTitle: "Caregiver Home",
                creditSummary: {
                  status: "ready",
                  balance: 18,
                  freeTrialRemaining: 36,
                  freeTrialLimit: 36,
                  lifetimeUsed: 0,
                },
                proxyPatients: [
                  {
                    id: "proxy-1",
                    name: "Proxy Patient",
                    email: "proxy@example.com",
                    createdAt: new Date("2026-04-10T12:00:00.000Z"),
                    preferredName: "Proxy Patient",
                    dateOfBirth: null,
                    primaryDiagnosis: "Breast Cancer",
                    diagnosisStage: "Stage II",
                  },
                ],
              } as never
            }
          />
        </I18nProvider>,
      );
    });

    if (!renderer) {
      throw new Error("renderer not created");
    }

    const openDashboardLinks = renderer.root.findAll(
      (node: ReactTestInstance) =>
        node.type === "a" &&
        node.props.href === "/dashboard/proxy/proxy-1/documents",
    );

    expect(openDashboardLinks).toHaveLength(1);

    const deleteForms = renderer.root.findAll(
      (node: ReactTestInstance) =>
        node.type === "form" &&
        node.props.action === "/dashboard/proxy/proxy-1/settings" &&
        node.props.method === "post",
    );

    expect(deleteForms).toHaveLength(1);

    const hiddenInputs = renderer.root.findAll(
      (node: ReactTestInstance) =>
        node.type === "input" &&
        node.props.name === "intent" &&
        node.props.value === "delete-proxy-patient",
    );

    expect(hiddenInputs).toHaveLength(1);

    const deleteButtons = deleteForms[0]?.findAll(
      (node: ReactTestInstance) =>
        node.type === "button" && node.props.type === "submit",
    );

    expect(deleteButtons).toHaveLength(1);

    const snapshot = JSON.stringify(renderer.toJSON());
    expect(snapshot).toContain("Open dashboard");
    expect(snapshot).toContain("Delete");
    expect(snapshot).not.toContain("Delete Proxy Patient");
  });
});
