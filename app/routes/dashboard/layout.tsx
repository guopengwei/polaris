import { and, eq } from "drizzle-orm";
import {
  CalendarClockIcon,
  StethoscopeIcon,
  UploadCloudIcon,
  UsersIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import { useMemo } from "react";
import { data, href, Outlet } from "react-router";

import { SupportTeamHeader } from "~/components/caregiver/layout/header";
import { SupportTeamSidebar } from "~/components/caregiver/layout/sidebar";
import { Container } from "~/components/layout/container";
import { PatientHeader } from "~/components/patient/layout/header";
import { PatientSidebar } from "~/components/patient/layout/sidebar";
import { BottomNavigation } from "~/components/ui/bottom-navigation";
import { SidebarInset, SidebarProvider } from "~/components/ui/sidebar";
import { isCaregiverRole, isPatientRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { patientCaregivers, patientProfiles } from "~/lib/database/schema";
import { isLanguageCode } from "~/lib/i18n/config";
import { useTranslations } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";
import { resolveRequestLanguage, serializeLanguage } from "~/lib/i18n/server";
import { getAssistantSummary } from "~/lib/services/patient-dashboard.server";
import { setPatientLanguage } from "~/lib/services/patient-language.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/layout";

const SECOND_OPINION_ROUTE = "/dashboard/second-opinion" as Parameters<
  typeof href
>[0];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.title"),
    to: href("/dashboard"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);

  // If user is a support team member, load support-team-specific data
  if (isCaregiverRole(user.role)) {
    const patientCount = await db.query.patientCaregivers.findMany({
      where: eq(patientCaregivers.caregiverId, user.id),
    });

    return data({
      user,
      userRole: "caregiver" as const,
      patientCount: patientCount.filter((p) => p.status === "accepted").length,
    });
  }

  const requestLanguageResolution = await resolveRequestLanguage(request);
  const requestLanguage = requestLanguageResolution.language;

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
      ),
    }),
  ]);

  const supportTeamMembers = careTeam.length;

  let storedPreference =
    profile?.preferredLanguage && isLanguageCode(profile.preferredLanguage)
      ? profile.preferredLanguage
      : null;

  const responseHeaders = new Headers();

  if (requestLanguageResolution.setCookie) {
    responseHeaders.append("Set-Cookie", requestLanguageResolution.setCookie);
  }

  if (isPatientRole(user.role)) {
    if (
      !storedPreference &&
      (requestLanguageResolution.source === "header" ||
        requestLanguageResolution.source === "default")
    ) {
      await setPatientLanguage(user.id, requestLanguage);
      storedPreference = requestLanguage;
    }

    if (
      storedPreference &&
      requestLanguageResolution.source !== "cookie" &&
      requestLanguageResolution.source !== "url"
    ) {
      responseHeaders.append(
        "Set-Cookie",
        await serializeLanguage(storedPreference),
      );
    }
  }

  const payload = {
    user,
    userRole: "patient" as const,
    profile,
    assistant,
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
        to: href("/dashboard/caregivers"),
        icon: <UsersIcon className="size-4" aria-hidden />,
      },
      {
        label: t.getSecondOpinion,
        to: href(SECOND_OPINION_ROUTE),
        icon: <StethoscopeIcon className="size-4" aria-hidden />,
      },
    ],
    [t],
  );

  // Support team layout
  if ("userRole" in loaderData && loaderData.userRole === "caregiver") {
    return (
      <SidebarProvider
        defaultOpen
        style={
          {
            "--sidebar-width": "14rem",
            "--sidebar-width-icon": "3.5rem",
          } as CSSProperties
        }
      >
        <SupportTeamSidebar
          patientCount={
            "patientCount" in loaderData ? loaderData.patientCount : 0
          }
        />
        <SidebarInset>
          <SupportTeamHeader />
          <div className="flex flex-1 flex-col bg-muted/10">
            <Container
              maxWidth="120rem"
              align="start"
              className="flex min-w-0 flex-1 flex-col gap-8 py-8"
            >
              <Outlet />
            </Container>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  // Patient layout
  const { profile, assistant, careTeamSummary } = loaderData as Extract<
    typeof loaderData,
    { userRole: "patient" }
  >;
  const preferredName = profile?.preferredName ?? user.name;
  const greeting = preferredName
    ? formatTranslation(t.greeting, { preferredName })
    : t.greetingFallback;

  return (
    <SidebarProvider
      defaultOpen
      style={
        {
          "--sidebar-width": "12rem",
          "--sidebar-width-icon": "3.5rem",
        } as CSSProperties
      }
    >
      <PatientSidebar profile={profile} />
      <SidebarInset>
        <PatientHeader
          greeting={greeting}
          assistantActive={assistant?.active ?? false}
          lastAssistantSession={assistant?.lastSessionAt}
          assistantPrompts={assistant?.promptsThisWeek ?? 0}
          assistantResponses={assistant?.responsesThisWeek ?? 0}
          careTeamSummary={careTeamSummary}
          quickActions={quickActions}
        />
        <div className="flex flex-1 flex-col bg-muted/10">
          <Container
            maxWidth="120rem"
            align="start"
            className="flex min-w-0 flex-1 flex-col gap-8 py-8 pb-20 md:pb-8"
          >
            <Outlet />
          </Container>
        </div>
        <BottomNavigation />
      </SidebarInset>
    </SidebarProvider>
  );
}
