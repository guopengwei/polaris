import { eq } from "drizzle-orm";
import { CalendarClockIcon, SparklesIcon, UploadCloudIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { createContext, useContext, useMemo } from "react";
import {
  data,
  href,
  Link,
  Outlet,
  redirect,
  type ShouldRevalidateFunctionArgs,
} from "react-router";
import { Container } from "~/components/layout/container";
import { PatientHeader } from "~/components/patient/layout/header";
import { PatientSidebar } from "~/components/patient/layout/sidebar";
import { BottomNavigation } from "~/components/ui/bottom-navigation";
import { SidebarInset, SidebarProvider } from "~/components/ui/sidebar";
import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { patientProfiles } from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/_layout";

export type ProxyLayoutContext = {
  isProxy: true;
  proxyPatientId: string;
  patientId: string;
  caregiverId: string;
  billingUserId: string;
};

const ProxyContext = createContext<ProxyLayoutContext | null>(null);

export function shouldRevalidate({
  formAction,
  formData,
  formMethod,
  currentParams,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  if (
    formMethod?.toUpperCase() === "POST" &&
    formData?.get("intent") === "delete-proxy-patient" &&
    currentParams.proxyPatientId &&
    isDeletingCurrentProxyPatient(formAction, currentParams.proxyPatientId)
  ) {
    return false;
  }

  return defaultShouldRevalidate;
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw redirect("/dashboard");
  }

  const proxyPatientId = params.proxyPatientId;
  if (!proxyPatientId) {
    throw new Response("proxy_patient_id_required", { status: 400 });
  }

  const { proxyPatient, billingUserId } = await resolveProxyContext(
    user.id,
    proxyPatientId,
  );

  const profile = await db.query.patientProfiles.findFirst({
    where: eq(patientProfiles.patientId, proxyPatient.id),
  });

  return data({
    user,
    proxyPatient,
    profile,
    billingUserId,
    userRole: "proxy" as const,
  });
}

export default function ProxyDashboardLayout({
  loaderData,
}: Route.ComponentProps) {
  const { dashboard: t } = useTranslations();
  const { user, proxyPatient, profile, billingUserId } = loaderData;

  const basePath = `/dashboard/managed-patients/${proxyPatient.id}`;
  const displayName =
    profile?.preferredName ?? proxyPatient.name ?? proxyPatient.id;
  const greeting = displayName
    ? formatTranslation(t.greeting, { preferredName: displayName })
    : t.greetingFallback;

  const proxyContextValue = useMemo<ProxyLayoutContext>(
    () => ({
      isProxy: true,
      proxyPatientId: proxyPatient.id,
      patientId: proxyPatient.id,
      caregiverId: user.id,
      billingUserId,
    }),
    [billingUserId, proxyPatient.id, user.id],
  );

  const quickActions = useMemo(
    () => [
      {
        label: t.uploadDocument,
        to: `${basePath}/documents`,
        icon: <UploadCloudIcon className="size-4" aria-hidden />,
      },
      {
        label: t.reviewTimeline,
        to: `${basePath}/timeline`,
        icon: <CalendarClockIcon className="size-4" aria-hidden />,
      },
      {
        label: t.sidebar.items.assistant,
        to: `${basePath}/assistant`,
        icon: <SparklesIcon className="size-4" aria-hidden />,
      },
    ],
    [basePath, t.reviewTimeline, t.sidebar.items.assistant, t.uploadDocument],
  );

  return (
    <ProxyContext.Provider value={proxyContextValue}>
      <SidebarProvider
        defaultOpen
        style={
          {
            "--sidebar-width": "12rem",
            "--sidebar-width-icon": "3.5rem",
          } as CSSProperties
        }
      >
        <PatientSidebar
          profile={profile}
          basePath={basePath}
          hideMessages
          hideCaregivers
          tasksSegment="tasks"
          backTo={{
            label: t.caregiver.proxy.backToOverview,
            to: href("/dashboard/support"),
          }}
        />
        <SidebarInset>
          <PatientHeader
            greeting={greeting}
            careTeamSummary={{ supportTeamMembers: 1 }}
            quickActions={quickActions}
          />
          <div className="flex flex-1 flex-col bg-background md:bg-muted/10">
            <Container
              maxWidth="120rem"
              align="start"
              padding="app"
              className="flex min-w-0 flex-1 flex-col gap-4 py-4 pb-[calc(4rem+env(safe-area-inset-bottom))] text-base md:gap-8 md:py-8 md:pb-8"
            >
              <div className="flex min-h-11 flex-wrap items-center gap-x-2 border-border border-y py-2 text-sm md:rounded-lg md:border md:bg-background md:px-3">
                <span className="font-medium text-foreground">
                  {formatTranslation(t.caregiver.proxy.managingBanner, {
                    patientName: displayName,
                  })}
                </span>
                <span className="text-border/60" aria-hidden>
                  |
                </span>
                <Link
                  to={href("/dashboard/support")}
                  className="font-medium text-primary hover:underline"
                  prefetch="intent"
                >
                  {t.caregiver.proxy.backToOverview}
                </Link>
                <span className="text-border/60" aria-hidden>
                  |
                </span>
                <Link
                  to={href(
                    "/dashboard/managed-patients/:proxyPatientId/settings",
                    {
                      proxyPatientId: proxyPatient.id,
                    },
                  )}
                  className="font-medium text-primary hover:underline"
                  prefetch="intent"
                >
                  {t.caregiver.proxy.settingsTitle}
                </Link>
              </div>
              <Outlet context={proxyContextValue} />
            </Container>
          </div>
          <BottomNavigation userRole="proxy" basePath={basePath} />
        </SidebarInset>
      </SidebarProvider>
    </ProxyContext.Provider>
  );
}

export function useProxyContext() {
  const context = useContext(ProxyContext);
  if (!context) {
    throw new Error("useProxyContext must be used inside a proxy layout");
  }
  return context;
}

function isDeletingCurrentProxyPatient(
  formAction: string | undefined,
  currentProxyPatientId: string,
) {
  if (!formAction) {
    return false;
  }

  try {
    const actionUrl = new URL(formAction, "http://localhost");
    return (
      actionUrl.pathname ===
      `/dashboard/managed-patients/${currentProxyPatientId}/settings`
    );
  } catch {
    return false;
  }
}
