import { eq } from "drizzle-orm";
import type { CSSProperties } from "react";
import { data, href, Outlet } from "react-router";

import { PatientHeader } from "~/components/patient/layout/header";
import { PatientSidebar } from "~/components/patient/layout/sidebar";
import { SidebarInset, SidebarProvider } from "~/components/ui/sidebar";
import { db } from "~/lib/database/db.server";
import { patientProfiles } from "~/lib/database/schema";
import { getAssistantSummary } from "~/lib/services/patient-dashboard.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/layout";

export const middleware = [requireAuth];

export const handle = {
  breadcrumb: () => ({ label: "Patient Hub", to: href("/dashboard") }),
};

export async function loader(_: Route.LoaderArgs) {
  const { user } = requireUser();

  const [profile, assistant] = await Promise.all([
    db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, user.id),
    }),
    getAssistantSummary(user.id),
  ]);

  return data({
    user,
    profile,
    assistant,
  });
}

export default function DashboardLayout({ loaderData }: Route.ComponentProps) {
  const { user, profile, assistant } = loaderData;
  const preferredName = profile?.preferredName ?? user.name ?? "there";

  return (
    <SidebarProvider
      defaultOpen
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 64)",
        } as CSSProperties
      }
    >
      <PatientSidebar profile={profile} />
      <SidebarInset>
        <PatientHeader
          greeting={`Hi, ${preferredName}!`}
          assistantActive={assistant?.active ?? false}
          lastAssistantSession={assistant?.lastSessionAt}
        />
        <div className="flex flex-1 flex-col bg-muted/10">
          <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 sm:px-8">
            <Outlet />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
