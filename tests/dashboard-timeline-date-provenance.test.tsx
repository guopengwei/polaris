import { render, screen } from "@testing-library/react";
import type React from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";

const mockState = vi.hoisted(() => ({
  loaderData: undefined as unknown,
}));

const timelineCopy = vi.hoisted(() => ({
  actions: {
    exportCsv: "Export CSV",
    print: "Print",
  },
  csv: {
    headers: {
      date: "Date",
      description: "Description",
      documentId: "Document",
      status: "Status",
      title: "Title",
      type: "Type",
    },
  },
  dateUnknown: "Date unknown",
  empty: "No events",
  event: {
    sourceLinked: "Source document",
  },
  eventTypes: {},
  filters: {
    allEvents: "All events",
    label: "Filter",
    placeholder: "Filter",
  },
  group: {
    unscheduled: "Unscheduled",
  },
  mobileSummary: {
    nextStep: "Review timeline",
    text: "Timeline summary",
  },
  pageDescription: "Patient events",
  pageTitle: "Timeline",
  showingCount: "{filtered} of {total}",
  uploadedDateDetailTemplate: "Uploaded {date}",
  views: {
    classic: "Classic",
    enhanced: "Enhanced",
  },
}));

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return {
    ...actual,
    Await: ({
      resolve,
      children,
    }: {
      resolve: unknown;
      children: (value: unknown) => React.ReactNode;
    }) => <>{children(resolve)}</>,
    Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
      <a href={to}>{children}</a>
    ),
    data: (value: unknown) => value,
    href: (path: string) => path,
    redirect: (path: string) => {
      throw new Error(`redirect:${path}`);
    },
    useLoaderData: () => mockState.loaderData,
    useParams: () => ({}),
  };
});

vi.mock("~/components/documents/inline-document-date", () => ({
  DateConfidenceBadge: ({
    label,
    detail,
  }: {
    label: string;
    detail?: string | null;
  }) => (
    <span>
      {label}
      {detail ? ` (${detail})` : ""}
    </span>
  ),
}));

vi.mock("~/components/layout/page-header", () => ({
  PageHeader: ({
    title,
    description,
  }: {
    title: React.ReactNode;
    description?: React.ReactNode;
  }) => (
    <header>
      <h1>{title}</h1>
      {description ? <p>{description}</p> : null}
    </header>
  ),
}));

vi.mock("~/components/ui/button", () => ({
  Button: ({
    children,
    onClick,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
  }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
}));

vi.mock("~/components/ui/card", () => ({
  Card: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CardContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  CardDescription: ({ children }: { children: React.ReactNode }) => (
    <p>{children}</p>
  ),
  CardHeader: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  CardTitle: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}));

vi.mock("~/components/ui/label", () => ({
  Label: ({
    children,
    htmlFor,
  }: {
    children: React.ReactNode;
    htmlFor?: string;
  }) => <label htmlFor={htmlFor}>{children}</label>,
}));

vi.mock("~/components/ui/markdown", () => ({
  Markdown: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("~/components/ui/mobile-page-summary", () => ({
  MobilePageSummary: ({ summary }: { summary: string }) => <p>{summary}</p>,
}));

vi.mock("~/components/ui/pull-to-refresh", () => ({
  PullToRefresh: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("~/components/ui/select", () => ({
  Select: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectItem: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectTrigger: ({ children }: { children: React.ReactNode }) => (
    <button type="button">{children}</button>
  ),
  SelectValue: ({ placeholder }: { placeholder?: string }) => (
    <span>{placeholder}</span>
  ),
}));

vi.mock("~/components/ui/skeleton", () => ({
  Skeleton: () => <div />,
}));

vi.mock("~/components/ui/timeline-visualization", () => ({
  TimelineVisualization: () => <div />,
}));

vi.mock("~/lib/constants/roles", () => ({
  isPatientRole: () => true,
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguage: vi.fn().mockResolvedValue("en"),
}));

vi.mock("~/lib/i18n/meta", () => ({
  getMetaDictionary: () => ({
    dashboard: {
      timeline: {
        pageTitle: "Timeline",
      },
    },
  }),
}));

vi.mock("~/lib/i18n/context", () => ({
  useI18n: () => ({ language: "en" }),
  useTranslations: () => ({
    common: {
      actions: {
        export: "Export",
      },
    },
    dashboard: {
      timeline: timelineCopy,
    },
    supportWorkspace: {
      guidelines: {
        languageToggle: {
          automatedNotice: "Automated translation — unverified.",
        },
      },
      timeline: {
        cardTitle: "Timeline",
        cardDescription: "Patient timeline",
        empty: "No events",
        filters: {
          eventTypeLabel: "Event type",
          viewLabel: "View",
        },
        viewOnly: {
          title: "View only",
          description: "Read-only",
        },
      },
    },
  }),
}));

vi.mock("~/lib/services/audit-log.server", () => ({
  logWorkspaceView: vi.fn(),
}));

vi.mock("~/lib/services/patient-dashboard.server", () => ({
  getPatientTimeline: vi.fn(),
}));

vi.mock("~/lib/services/support-workspace-features.server", () => ({
  ensureFeatureAccess: vi.fn(),
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

type PatientTimelineRouteProps = {
  loaderData: {
    timelinePromise: typeof events;
  };
  matches: unknown[];
  params: Record<string, string>;
};

let PatientTimelineRoute: React.ComponentType<PatientTimelineRouteProps> | null =
  null;
let SupportPatientTimelineRoute: React.ComponentType | null = null;

const events = [
  {
    id: "fallback",
    eventType: "test",
    eventDate: "2026-03-09",
    title: "Fallback-dated upload",
    description: "Uploaded report had no observed date.",
    documentId: null,
    dateSource: "upload_date" as const,
    dateConfidence: "low" as const,
    dateNote: "No body date; using upload date.",
    dateLabel: "Date unknown",
    dateDetail: "Uploaded 2026-03-09",
  },
  {
    id: "known",
    eventType: "scan",
    eventDate: "2025-01-15",
    title: "Confirmed clinical scan",
    description: "Known clinical date from report body.",
    documentId: null,
    dateSource: "entry_date" as const,
    dateConfidence: "high" as const,
    dateNote: null,
    dateLabel: "2025-01-15",
    dateDetail: null,
  },
];

function expectKnownMonthBeforeUnknownBucket() {
  const groupHeadings = screen
    .getAllByRole("heading", { level: 3 })
    .map((heading) => heading.textContent);

  expect(groupHeadings).toEqual(["January 2025", "Date unknown"]);
}

describe("classic dashboard timeline date provenance", () => {
  beforeAll(async () => {
    PatientTimelineRoute = (await import("~/routes/dashboard/timeline"))
      .default as unknown as React.ComponentType<PatientTimelineRouteProps>;
    SupportPatientTimelineRoute = (
      await import("~/routes/dashboard/support.patients.$patientId/timeline")
    ).default as React.ComponentType;
  });

  it("sorts the patient route Date unknown bucket after real clinical month buckets", () => {
    if (!PatientTimelineRoute) {
      throw new Error("Patient timeline route did not load");
    }

    render(
      <PatientTimelineRoute
        loaderData={{
          timelinePromise: events,
        }}
        matches={[]}
        params={{}}
      />,
    );

    expectKnownMonthBeforeUnknownBucket();
  });

  it("sorts the support route Date unknown bucket after real clinical month buckets", () => {
    if (!SupportPatientTimelineRoute) {
      throw new Error("Support timeline route did not load");
    }

    mockState.loaderData = {
      timelinePromise: events,
      canManage: true,
    };

    render(<SupportPatientTimelineRoute />);

    expectKnownMonthBeforeUnknownBucket();
  });
});
