import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
      replace: _replace,
      ...props
    }: {
      children: React.ReactNode;
      to: string;
      replace?: boolean;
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

  it("confirms proxy deletion in an accessible dialog", async () => {
    const user = userEvent.setup();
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

    const openDashboardLink = screen.getByRole("link", {
      name: en.dashboard.caregiver.proxy.settings,
    });
    expect(openDashboardLink.getAttribute("href")).toBe(
      "/dashboard/managed-patients/proxy-1/documents",
    );

    await user.click(
      screen.getByRole("button", { name: en.common.actions.delete }),
    );

    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(
      screen.getByText(en.dashboard.caregiver.proxy.deleteConfirm),
    ).toBeTruthy();

    const deleteForm = document.querySelector(
      'form[action="/dashboard/managed-patients/proxy-1/settings"][method="post"]',
    );

    if (!(deleteForm instanceof HTMLFormElement)) {
      throw new Error("delete form not found");
    }

    const hiddenInput = deleteForm.querySelector(
      'input[name="intent"][value="delete-proxy-patient"]',
    );
    expect(hiddenInput).toBeTruthy();

    const deleteButton = within(deleteForm).getByRole("button", {
      name: en.common.actions.delete,
    });

    expect(deleteButton.getAttribute("type")).toBe("submit");
  });

  it("lets caregivers edit proxy patient details inline", async () => {
    const user = userEvent.setup();
    const { default: SupportTeamOverviewRoute } = await import(
      "~/routes/dashboard/support"
    );

    const { container } = render(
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
                  dateOfBirth: "1980-01-02",
                  primaryDiagnosis: "Breast Cancer",
                  diagnosisStage: "Stage II",
                },
              ],
            } as never
          }
        />
      </I18nProvider>,
    );

    await user.click(
      screen.getByRole("button", { name: en.common.actions.edit }),
    );

    expect(
      ((await screen.findByLabelText("Full name")) as HTMLInputElement).value,
    ).toBe("Proxy Patient");
    expect(
      (screen.getByLabelText("Date of birth") as HTMLInputElement).value,
    ).toBe("1980-01-02");
    expect(
      (screen.getByLabelText("Primary diagnosis") as HTMLInputElement).value,
    ).toBe("Breast Cancer");
    expect(
      (screen.getByLabelText("Diagnosis stage") as HTMLInputElement).value,
    ).toBe("Stage II");

    const editForm = container.querySelector(
      'form[action="/dashboard/managed-patients/proxy-1/settings"][method="post"]',
    );

    if (!(editForm instanceof HTMLFormElement)) {
      throw new Error("edit form not found");
    }

    expect(
      editForm.querySelector(
        'input[name="intent"][value="update-proxy-patient-profile"]',
      ),
    ).toBeTruthy();
    expect(
      editForm.querySelector(
        'input[name="returnTo"][value="/dashboard/support"]',
      ),
    ).toBeTruthy();
    expect(
      within(editForm)
        .getByRole("button", { name: en.common.actions.save })
        .getAttribute("type"),
    ).toBe("submit");
    expect(
      within(editForm)
        .getByRole("button", { name: en.common.actions.cancel })
        .getAttribute("type"),
    ).toBe("button");
  });
});
