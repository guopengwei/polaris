import { eq } from "drizzle-orm";
import { CalendarClockIcon, UploadCloudIcon, UsersIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { useMemo, useState } from "react";
import { data, href, Outlet } from "react-router";

import { CaregiverSidebar } from "~/components/caregiver/layout/sidebar";
import { PatientHeader } from "~/components/patient/layout/header";
import { PatientSidebar } from "~/components/patient/layout/sidebar";
import { SidebarInset, SidebarProvider } from "~/components/ui/sidebar";
import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  careTeamMembers,
  patientCaregivers,
  patientProfiles,
} from "~/lib/database/schema";
import { getAssistantSummary } from "~/lib/services/patient-dashboard.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/layout";

export const middleware = [requireAuth];

export const handle = {
  breadcrumb: () => ({ label: "Dashboard", to: href("/dashboard") }),
};

export async function loader(_: Route.LoaderArgs) {
  const { user } = requireUser();

  // If user is a caregiver, load caregiver-specific data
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

  // Patient-specific data loading
  const [profile, assistant, careTeam] = await Promise.all([
    db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, user.id),
    }),
    getAssistantSummary(user.id),
    db.query.careTeamMembers.findMany({
      where: eq(careTeamMembers.patientId, user.id),
    }),
  ]);

  const caregivers = careTeam.filter(
    (member) => member.role === "caregiver" && member.status === "active",
  ).length;
  const supportTeam = careTeam.filter(
    (member) => member.role === "support" && member.status === "active",
  ).length;

  return data({
    user,
    userRole: "patient" as const,
    profile,
    assistant,
    careTeamSummary: {
      caregivers,
      supportTeam,
    },
  });
}

export default function DashboardLayout({ loaderData }: Route.ComponentProps) {
  const { user } = loaderData;
  const [careMode, setCareMode] = useState<"patient" | "caregiver">("patient");

  const quickActions = useMemo(
    () => [
      {
        label: "Upload document",
        to: href("/dashboard/documents"),
        icon: <UploadCloudIcon className="size-4" aria-hidden />,
      },
      {
        label: "Review timeline",
        to: href("/dashboard/timeline"),
        icon: <CalendarClockIcon className="size-4" aria-hidden />,
      },
      {
        label: "Invite support team member",
        to: href("/settings/account"),
        icon: <UsersIcon className="size-4" aria-hidden />,
      },
    ],
    [],
  );

  // Caregiver layout
  if ("userRole" in loaderData && loaderData.userRole === "caregiver") {
    return (
      <SidebarProvider
        defaultOpen
        style={
          {
            "--sidebar-width": "18rem",
            "--sidebar-width-icon": "3.5rem",
          } as CSSProperties
        }
      >
        <CaregiverSidebar
          patientCount={
            "patientCount" in loaderData ? loaderData.patientCount : 0
          }
        />
        <SidebarInset>
          <div className="flex flex-1 flex-col bg-muted/10">
            <div className="flex w-full flex-1 flex-col gap-8 px-4 py-8 sm:px-8 lg:px-12 xl:px-16">
              <Outlet />
            </div>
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
  const preferredName = profile?.preferredName ?? user.name ?? "there";

  return (
    <SidebarProvider
      defaultOpen
      style={
        {
          "--sidebar-width": "18rem",
          "--sidebar-width-icon": "3.5rem",
        } as CSSProperties
      }
    >
      <PatientSidebar profile={profile} />
      <SidebarInset>
        <PatientHeader
          greeting={`Hi, ${preferredName}!`}
          assistantActive={assistant?.active ?? false}
          lastAssistantSession={assistant?.lastSessionAt}
          assistantPrompts={assistant?.promptsThisWeek ?? 0}
          assistantResponses={assistant?.responsesThisWeek ?? 0}
          careMode={careMode}
          onCareModeChange={setCareMode}
          careTeamSummary={careTeamSummary}
          quickActions={quickActions}
        />
        <div className="flex flex-1 flex-col bg-muted/10">
          <div className="flex w-full flex-1 flex-col gap-8 px-4 py-8 sm:px-8 lg:px-12 xl:px-16">
            <Outlet />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
