import { and, eq } from "drizzle-orm";
import { ArrowLeftIcon } from "lucide-react";
import {
  data,
  Link,
  Outlet,
  useLoaderData,
  useLocation,
  useOutletContext,
} from "react-router";

import { SupportPatientSidebar } from "~/components/caregiver/workspace/support-patient-sidebar";
import { DashboardShell } from "~/components/layout/dashboard-shell";
import { DashboardTopBar } from "~/components/layout/dashboard-top-bar";
import { Badge } from "~/components/ui/badge";
import { BottomNavigation } from "~/components/ui/bottom-navigation";
import { Button } from "~/components/ui/button";
import { db } from "~/lib/database/db.server";
import {
  messageThreads,
  patientProfiles,
  todo,
  user as users,
} from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { supportPatientRoutes, supportRoutes } from "~/lib/routes";
import { resolvePatientWorkspaceAccess } from "~/lib/services/patient-workspace-access-request.server";
import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";
import type { PatientWorkspaceTab } from "~/lib/types/support";
import type { Route } from "./+types/_layout";

type LoaderData = {
  patient: {
    id: string;
    name: string;
    preferredName: string | null;
    diagnosis: string | null;
  };
  caregiver: {
    id: string;
    name: string | null;
  };
  tabs: PatientWorkspaceTab[];
  unreadCounts: {
    messages: number;
    tasks: number;
  };
};

type PatientWorkspaceContext = LoaderData;

const TAB_SEGMENTS: Record<PatientWorkspaceTab, string | null> = {
  summary: null,
  documents: "documents",
  messages: "messages",
  tasks: "tasks",
  reports: "reports",
  "professional-tools": "professional-tools",
  access: "access",
  "research-contribution": "research-contribution",
  guidelines: "guidelines",
  trials: "trials",
  biomarkers: "biomarkers",
  timeline: "timeline",
  assistant: "assistant",
  "self-reports": "self-reports",
  "deep-search": "deep-search",
  "second-opinion": "second-opinion",
  "molecular-tumor-board": "molecular-tumor-board",
};

export const meta: Route.MetaFunction = ({ data, matches }) => {
  const t = getMetaDictionary(matches).supportWorkspace.layout;
  const suffix = data?.patient?.name
    ? ` – ${data.patient.name}`
    : data?.patient?.id
      ? ` – ${data.patient.id}`
      : "";
  return [{ title: `${t.metaTitle}${suffix}` }];
};

export const handle = {
  breadcrumb: (t: (key: string) => string, loaderData?: LoaderData) => {
    if (!loaderData) return [];
    const displayName =
      loaderData.patient.preferredName ?? loaderData.patient.name;
    return [
      {
        label: t("dashboard.sidebarCaregiver.supportHub"),
        to: supportRoutes.hub(),
      },
      {
        label: displayName,
        to: supportPatientRoutes.workspace(loaderData.patient.id),
      },
    ];
  },
};

export async function loader({ request, params }: Route.LoaderArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response(null, { status: 400 });
  }

  const { language } = await resolveRequestLanguage(request);
  const layoutTranslations =
    getMergedDictionary(language).supportWorkspace.layout;

  const user = await requireSupportWorkspaceUser(request, patientId);
  const workspaceAccess = await resolvePatientWorkspaceAccess(
    request,
    patientId,
  );

  const [patient, profile, thread, taskCount] = await Promise.all([
    db.query.user.findFirst({
      where: eq(users.id, patientId),
    }),
    db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, patientId),
    }),
    db.query.messageThreads.findFirst({
      where: and(
        eq(messageThreads.patientId, patientId),
        eq(messageThreads.caregiverId, user.id),
      ),
    }),
    db.query.todo.findMany({
      where: and(eq(todo.patientId, patientId), eq(todo.completed, false)),
    }),
  ]);

  if (!patient) {
    throw new Response(null, { status: 404 });
  }

  return data<LoaderData>({
    patient: {
      id: patient.id,
      name:
        patient.name ?? patient.email ?? layoutTranslations.fallbackPatientName,
      preferredName: profile?.preferredName ?? null,
      diagnosis: profile?.primaryDiagnosis ?? null,
    },
    caregiver: {
      id: user.id,
      name: user.name ?? null,
    },
    tabs: [
      "summary",
      "documents",
      "messages",
      "tasks",
      "self-reports",
      "timeline",
      "biomarkers",
      "reports",
      ...(workspaceAccess.capabilities["assistant.use"]
        ? (["assistant"] as const)
        : []),
      ...(workspaceAccess.capabilities["professional-report.run"]
        ? (["professional-tools"] as const)
        : []),
      "access",
      "research-contribution",
    ],
    unreadCounts: {
      messages: thread?.unreadCountCaregiver ?? 0,
      tasks: taskCount.length,
    },
  });
}

export default function SupportPatientWorkspaceLayout() {
  const loaderData = useLoaderData<typeof loader>();
  const { patient, caregiver, tabs, unreadCounts } = loaderData;
  const location = useLocation();
  const translations = useTranslations();
  const t = translations.supportWorkspace.layout;

  const displayName = patient.preferredName ?? patient.name;
  const currentTab = resolveTabFromPath(location.pathname);
  const basePath = supportPatientRoutes.workspace(patient.id);

  const context: PatientWorkspaceContext = loaderData;

  return (
    <DashboardShell
      navigation={
        <SupportPatientSidebar
          patientId={patient.id}
          patientName={displayName}
          currentTab={currentTab}
          tabs={tabs}
          unreadCounts={unreadCounts}
        />
      }
      topBar={
        <DashboardTopBar
          mobileNavigation="menu"
          showTasksAction={false}
          beforeActions={
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="hidden sm:inline-flex"
            >
              <Link to="/dashboard/support" prefetch="intent">
                <ArrowLeftIcon aria-hidden />
                {translations.dashboard.sidebarCaregiver.supportHub}
              </Link>
            </Button>
          }
        />
      }
      bottomNavigation={
        <BottomNavigation mode="support-patient" basePath={basePath} />
      }
    >
      <section className="border-border border-y py-3 md:overflow-hidden md:rounded-xl md:border md:bg-background md:py-0 md:shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between md:gap-6 md:p-6">
          <div className="min-w-0 flex-1 space-y-3">
            <div className="space-y-1">
              <h1 className="break-words font-semibold text-lg tracking-tight md:font-bold md:text-3xl">
                {displayName}
              </h1>
              <div className="flex flex-wrap items-center gap-2.5 text-muted-foreground text-sm">
                <Badge
                  variant="outline"
                  className="h-5 gap-1 rounded-md px-1.5 font-medium font-mono text-[10px] text-muted-foreground uppercase tracking-wider"
                >
                  ID{" "}
                  <span className="text-foreground">
                    {patient.id.slice(0, 8)}
                  </span>
                </Badge>
                {patient.diagnosis && (
                  <>
                    <span className="text-border/60" aria-hidden="true">
                      |
                    </span>
                    <span className="font-medium text-foreground/80">
                      {patient.diagnosis}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="min-h-11 md:min-h-8 md:shadow-sm"
            >
              <Link to={buildTabPath(patient.id, "access")}>
                {t.manageSupportTeam}
              </Link>
            </Button>
          </div>
        </div>
        <div className="mt-3 border-border border-t pt-3 md:mt-0 md:bg-muted/5 md:px-6 md:py-2.5">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <span className="font-medium text-foreground/70">
                {t.preferredNameLabel}:
              </span>
              <span>{patient.preferredName ?? t.preferredNameFallback}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <span className="font-medium text-foreground/70">
                {t.signedInAsLabel}:
              </span>
              <span>{caregiver.name ?? t.signedInAsFallback}</span>
            </div>
          </div>
        </div>
      </section>
      <Outlet context={context} />
    </DashboardShell>
  );
}

export function usePatientWorkspaceContext() {
  return useOutletContext<PatientWorkspaceContext>();
}

function resolveTabFromPath(pathname: string): PatientWorkspaceTab {
  const segments = pathname.split("/").filter(Boolean);
  const patientsIndex = segments.indexOf("patients");
  const patientIndex = patientsIndex >= 0 ? patientsIndex + 1 : -1;
  const tabIndex = patientIndex >= 0 ? patientIndex + 1 : -1;
  const tabSegment =
    tabIndex >= 0 && tabIndex < segments.length ? segments[tabIndex] : null;

  const match = (
    Object.entries(TAB_SEGMENTS) as Array<[PatientWorkspaceTab, string | null]>
  ).find(([, segment]) => segment && segment === tabSegment);

  return match?.[0] ?? "summary";
}

function buildTabPath(patientId: string, tab: PatientWorkspaceTab) {
  const segment = TAB_SEGMENTS[tab];
  if (!segment) {
    return supportPatientRoutes.workspace(patientId);
  }
  return `${supportPatientRoutes.workspace(patientId)}/${segment}`;
}
