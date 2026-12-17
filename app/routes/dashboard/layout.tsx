import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { CalendarClockIcon, UploadCloudIcon, UsersIcon } from "lucide-react";
import { useMemo } from "react";
import { data, href, Outlet, useLocation } from "react-router";
import { SupportTeamHeader } from "~/components/caregiver/layout/header";
import { SupportTeamSidebar } from "~/components/caregiver/layout/sidebar";
import { DashboardShell } from "~/components/layout/dashboard-shell";
import { WorkspaceAttention } from "~/components/patient/attention/workspace-attention";
import { PatientHeader } from "~/components/patient/layout/header";
import { PatientSidebar } from "~/components/patient/layout/sidebar";
import { BottomNavigation } from "~/components/ui/bottom-navigation";
import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  messageThreads,
  patientCaregivers,
  patientProfiles,
  todo,
  user as userTable,
} from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";
import { resolveRequestLanguage, serializeLanguage } from "~/lib/i18n/server";
import { patientRoutes } from "~/lib/routes";
import { getPatientActions } from "~/lib/services/patient-action-queries.server";
import { getAssistantSummary } from "~/lib/services/patient-dashboard.server";
import { getUserLanguagePreference } from "~/lib/services/user-language.server";
import { pendingTask } from "~/lib/task-state.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/layout";

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.title"),
    to: href("/dashboard"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const [requestLanguageResolution, accountLanguage] = await Promise.all([
    resolveRequestLanguage(request),
    getUserLanguagePreference(user.id),
  ]);

  const responseHeaders = new Headers();
  if (accountLanguage) {
    responseHeaders.append(
      "Set-Cookie",
      await serializeLanguage(accountLanguage),
    );
  } else if (
    requestLanguageResolution.source !== "url" &&
    requestLanguageResolution.setCookie
  ) {
    responseHeaders.append("Set-Cookie", requestLanguageResolution.setCookie);
  }

  // If user is in the caregivers role, load support-team-specific data
  if (isCaregiverRole(user.role)) {
    const [
      patientCount,
      proxyCount,
      recentPatients,
      unreadMessageCount,
      openTodoCount,
    ] = await Promise.all([
      db.query.patientCaregivers.findMany({
        where: and(
          eq(patientCaregivers.caregiverId, user.id),
          isNull(patientCaregivers.revokedAt),
          isNull(patientCaregivers.deletedAt),
        ),
      }),
      db
        .select({ value: sql<number>`COUNT(*)` })
        .from(userTable)
        .where(
          and(
            eq(userTable.isProxy, true),
            eq(userTable.proxyOwnerId, user.id),
            eq(userTable.banned, false),
          ),
        )
        .then((rows) => Number(rows[0]?.value ?? 0)),
      db
        .select({
          id: userTable.id,
          name: userTable.name,
          email: userTable.email,
          diagnosis: patientProfiles.primaryDiagnosis,
          unreadMessages: messageThreads.unreadCountCaregiver,
        })
        .from(patientCaregivers)
        .innerJoin(userTable, eq(patientCaregivers.patientId, userTable.id))
        .leftJoin(
          patientProfiles,
          eq(patientCaregivers.patientId, patientProfiles.patientId),
        )
        .leftJoin(
          messageThreads,
          and(
            eq(patientCaregivers.id, messageThreads.relationshipId),
            eq(patientCaregivers.patientId, messageThreads.patientId),
            eq(patientCaregivers.caregiverId, messageThreads.caregiverId),
          ),
        )
        .where(
          and(
            eq(patientCaregivers.caregiverId, user.id),
            eq(patientCaregivers.status, "accepted"),
            isNull(patientCaregivers.revokedAt),
            isNull(patientCaregivers.deletedAt),
          ),
        )
        .orderBy(desc(patientCaregivers.lastAccessedAt))
        .limit(5),
      db
        .select({
          value: sql<number>`COALESCE(SUM(${messageThreads.unreadCountCaregiver}), 0)`,
        })
        .from(messageThreads)
        .innerJoin(
          patientCaregivers,
          eq(messageThreads.relationshipId, patientCaregivers.id),
        )
        .where(
          and(
            eq(patientCaregivers.caregiverId, user.id),
            eq(patientCaregivers.status, "accepted"),
            isNull(patientCaregivers.revokedAt),
            isNull(patientCaregivers.deletedAt),
          ),
        )
        .then((rows) => Number(rows[0]?.value ?? 0)),
      db
        .select({
          value: sql<number>`COUNT(${todo.id})`,
        })
        .from(todo)
        .innerJoin(
          patientCaregivers,
          eq(todo.patientId, patientCaregivers.patientId),
        )
        .where(
          and(
            eq(patientCaregivers.caregiverId, user.id),
            eq(patientCaregivers.status, "accepted"),
            isNull(patientCaregivers.revokedAt),
            isNull(patientCaregivers.deletedAt),
            pendingTask,
          ),
        )
        .then((rows) => Number(rows[0]?.value ?? 0)),
    ]);

    const payload = {
      user,
      userRole: "caregiver" as const,
      patientCount: patientCount.filter((p) => p.status === "accepted").length,
      proxyCount,
      recentPatients,
      unreadCounts: {
        messages: unreadMessageCount,
        todos: openTodoCount,
      },
    };

    if (responseHeaders.has("Set-Cookie")) {
      return data(payload, { headers: responseHeaders });
    }

    return data(payload);
  }

  // Patient-specific data loading
  const [profile, assistant, careTeam] = await Promise.all([
    db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, user.id),
    }),
    getAssistantSummary(user.id),
    db.query.patientCaregivers.findMany({
      where: and(
        eq(patientCaregivers.patientId, user.id),
        eq(patientCaregivers.status, "accepted"),
        isNull(patientCaregivers.revokedAt),
        isNull(patientCaregivers.deletedAt),
      ),
    }),
  ]);

  const supportTeamMembers = careTeam.length;

  const payload = {
    user,
    userRole: "patient" as const,
    profile,
    assistant,
    patientActions: await getPatientActions(user.id, user.id),
    careTeamSummary: {
      supportTeamMembers,
    },
  };

  if (responseHeaders.has("Set-Cookie")) {
    return data(payload, { headers: responseHeaders });
  }

  return data(payload);
}

export default function DashboardLayout({ loaderData }: Route.ComponentProps) {
  const { dashboard: t } = useTranslations();
  const { user } = loaderData;
  const { pathname } = useLocation();
  const normalizedPathname = pathname.replace(/\/+$/, "") || "/";

  const quickActions = useMemo(
    () => [
      {
        label: t.uploadDocument,
        to: href("/dashboard/documents"),
        icon: <UploadCloudIcon className="size-4" aria-hidden />,
      },
      {
        label: t.reviewTimeline,
        to: href("/dashboard/timeline"),
        icon: <CalendarClockIcon className="size-4" aria-hidden />,
      },
      {
        label: t.inviteSupportTeam,
        to: patientRoutes.caregivers(),
        icon: <UsersIcon className="size-4" aria-hidden />,
      },
    ],
    [t],
  );

  // Caregivers layout
  if ("userRole" in loaderData && loaderData.userRole === "caregiver") {
    const caregiverData = loaderData as Extract<
      typeof loaderData,
      { userRole: "caregiver" }
    >;
    return (
      <DashboardShell
        navigation={
          <SupportTeamSidebar
            patientCount={caregiverData.patientCount}
            proxyCount={caregiverData.proxyCount}
            recentPatients={caregiverData.recentPatients}
            unreadCounts={caregiverData.unreadCounts}
          />
        }
        topBar={<SupportTeamHeader />}
        bottomNavigation={<BottomNavigation mode="caregiver" />}
      >
        <Outlet />
      </DashboardShell>
    );
  }

  // Patient layout
  const { profile, careTeamSummary } = loaderData as Extract<
    typeof loaderData,
    { userRole: "patient" }
  >;
  const preferredName = profile?.preferredName ?? user.name;
  const greeting = preferredName
    ? formatTranslation(t.greeting, { preferredName })
    : t.greetingFallback;

  return (
    <DashboardShell
      navigation={
        <PatientSidebar
          profile={profile}
          attentionCount={loaderData.patientActions.counts.total}
          hideExplore
          showExploreToolLinks
        />
      }
      topBar={
        <PatientHeader
          greeting={greeting}
          careTeamSummary={careTeamSummary}
          quickActions={normalizedPathname === "/dashboard" ? [] : quickActions}
        />
      }
      bottomNavigation={<BottomNavigation mode="patient" />}
    >
      <WorkspaceAttention
        actions={loaderData.patientActions}
        basePath="/dashboard"
      />
      <Outlet />
    </DashboardShell>
  );
}
