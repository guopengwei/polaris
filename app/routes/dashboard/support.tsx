import {
  CalendarClockIcon,
  LayoutDashboardIcon,
  MessageSquareIcon,
  PencilIcon,
  UsersIcon,
} from "lucide-react";
import { lazy, Suspense, useMemo, useState } from "react";
import { data, Form, href, Link } from "react-router";
import {
  type CaregiverCreditSummary,
  CreditSummaryCard,
} from "~/components/caregiver/dashboard/credit-summary-card";
import { PriorityInbox } from "~/components/caregiver/dashboard/priority-inbox";
import { QuickActions } from "~/components/caregiver/dashboard/quick-actions";
import { UpcomingTasks } from "~/components/caregiver/dashboard/upcoming-tasks";
import { DeferredProxyPatientProfileForm as ProxyPatientProfileForm } from "~/components/caregiver/proxy/deferred-proxy-patient-profile-form";
import { PageHeader } from "~/components/layout/page-header";
import { DeferredRecentActivity as RecentActivity } from "~/components/patient/deferred-recent-activity";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { MetricCard } from "~/components/ui/metric-card";
import { MetricStrip } from "~/components/ui/metric-strip";
import { Separator } from "~/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import {
  type CaregiverRole,
  getRoleDisplayName,
  isCaregiverRole,
} from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguage } from "~/lib/i18n/effective-language.server";
import { formatTranslation } from "~/lib/i18n/format";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import {
  managedPatientRoutes,
  supportPatientRoutes,
  supportRoutes,
} from "~/lib/routes";
import {
  type CaregiverRelationshipWithUsers,
  getCaregiverPatients,
  getUpcomingCaregiverTasks,
} from "~/lib/services/caregiver-access.server";
import { getCreditBalance } from "~/lib/services/credits.server";
import {
  getUserThreads,
  type MessageThreadWithParticipants,
} from "~/lib/services/messaging.server";
import {
  getCaregiverAuditEntries,
  getCaregiverAuditResourceTypes,
  type PatientAuditEntry,
} from "~/lib/services/patient-audit.server";
import { getProxyPatientsWithProfiles } from "~/lib/services/proxy-patient.server";
import { getSupportQueue } from "~/lib/services/support-queue.server";
import type { PatientQueueItem, SupportTaskItem } from "~/lib/types/support";
import { reportError } from "~/lib/utils/error-reporting.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/support";

const ProfessionalToolsPanel = lazy(() =>
  import("~/components/caregiver/dashboard/professional-tools-panel").then(
    (module) => ({ default: module.ProfessionalToolsPanel }),
  ),
);
const CreateProxyPatientDialog = lazy(() =>
  import("~/components/caregiver/proxy/create-proxy-patient-dialog").then(
    (module) => ({ default: module.CreateProxyPatientDialog }),
  ),
);
type LoaderData = {
  caregiver: {
    id: string;
    name: string;
    email: string;
    isProfessional: boolean;
    role: CaregiverRole;
  };
  patients: CaregiverRelationshipWithUsers[];
  threads: MessageThreadWithParticipants[];
  priorityItems: PatientQueueItem[];
  upcomingTasks: Array<
    SupportTaskItem & { patientId: string; patientName: string }
  >;
  recentActivity: PatientAuditEntry[];
  auditResourceTypes: string[];
  proxyPatients: Awaited<ReturnType<typeof getProxyPatientsWithProfiles>>;
  creditSummary: CaregiverCreditSummary;
  metaTitle: string;
  patientView: "active" | "pending";
};

export const meta: Route.MetaFunction = ({ data, matches }) => {
  const fallbackTitle =
    getMetaDictionary(matches)?.dashboard?.caregiver?.metaTitle;
  return pageTitle(data?.metaTitle ?? fallbackTitle);
};

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.caregiver.breadcrumb"),
    to: supportRoutes.hub(),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);

  if (!isCaregiverRole(user.role)) {
    throw new Response(null, { status: 404 });
  }

  const [
    patients,
    threads,
    queueResult,
    upcomingTasks,
    recentActivity,
    auditResourceTypes,
    proxyPatients,
    creditSummary,
  ] = await Promise.all([
    getCaregiverPatients(user.id),
    getUserThreads({
      userId: user.id,
      userRole: "caregiver",
    }),
    getSupportQueue({
      caregiverId: user.id,
      filter: "high",
      pageSize: 3,
    }),
    getUpcomingCaregiverTasks(user.id, 5),
    getCaregiverAuditEntries(user.id, { limit: 10 }),
    getCaregiverAuditResourceTypes(user.id),
    getProxyPatientsWithProfiles(user.id),
    getCreditBalance(user.id)
      .then((balance) => ({
        status: "ready" as const,
        balance: balance.balance,
        freeTrialRemaining: balance.freeTrialRemaining,
        freeTrialLimit: balance.freeTrialRemaining + balance.freeTrialUsed,
        lifetimeUsed: balance.lifetimeUsed,
      }))
      .catch((error) => {
        reportError("caregiver_overview_credit_summary_failed", error, {
          caregiverId: user.id,
        });
        return { status: "unavailable" as const };
      }),
  ]);

  const language = await resolveEffectiveAiLanguage({ request, user });
  const t = getMergedDictionary(language);
  const metaTitle = t.dashboard.caregiver.metaTitle;

  return data<LoaderData>({
    caregiver: {
      id: user.id,
      name: user.name ?? user.email ?? t.dashboard.caregiver.nameFallback,
      email: user.email ?? "",
      isProfessional: Boolean(user.isProfessional),
      role: user.role,
    },
    patients,
    threads,
    priorityItems: queueResult.items,
    upcomingTasks,
    recentActivity,
    auditResourceTypes,
    proxyPatients,
    creditSummary,
    metaTitle,
    patientView:
      new URL(request.url).searchParams.get("patients") === "pending"
        ? "pending"
        : "active",
  });
}

export default function SupportTeamOverviewRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const { caregiver: t } = useTranslations().dashboard;
  const translations = useTranslations();
  const {
    caregiver,
    patients,
    threads,
    priorityItems,
    upcomingTasks,
    recentActivity,
    auditResourceTypes,
    proxyPatients,
    creditSummary,
  } = loaderData;
  const stats = useMemo(
    () => deriveCaregiverStats(patients, threads),
    [patients, threads],
  );

  const supportingLabel =
    stats.activeCount === 1
      ? t.supportingPatient.replace("{count}", "1")
      : t.supportingPatients.replace("{count}", stats.activeCount.toString());
  const overviewDescription = `${supportingLabel} ${t.description}`;

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col gap-6">
        <PageHeader
          size="lg"
          mobilePresentation="content"
          title={
            <span className="inline-flex flex-wrap items-center gap-2">
              <LayoutDashboardIcon
                className="size-5 text-primary"
                aria-hidden
              />
              {t.welcomeBack.replace("{name}", caregiver.name)}
            </span>
          }
          description={overviewDescription}
        />
        <Card className="border-border/60 bg-muted/20">
          <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <p className="font-medium text-sm">
                {t.professionalMembership.title}
              </p>
              <p className="text-muted-foreground text-sm">
                {caregiver.isProfessional
                  ? t.professionalMembership.enabledDescription
                  : t.professionalMembership.disabledDescription}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge
                variant={caregiver.isProfessional ? "default" : "secondary"}
                className="w-fit"
              >
                {caregiver.isProfessional
                  ? t.professionalMembership.enabledBadge
                  : t.professionalMembership.disabledBadge}
              </Badge>
              <Badge variant="outline" className="w-fit">
                {getRoleDisplayName(caregiver.role, translations)}
              </Badge>
            </div>
          </CardContent>
        </Card>
        <QuickActions />
      </div>

      <CreditSummaryCard summary={creditSummary} to="/settings/credits" />

      {caregiver.isProfessional ? (
        <Suspense
          fallback={
            <DeferredPanelFallback label={translations.common.status.loading} />
          }
        >
          <ProfessionalToolsPanel proxyPatients={proxyPatients} />
        </Suspense>
      ) : null}

      <MetricStrip>
        <MetricCard
          title={t.activePatients}
          value={stats.activeCount}
          icon={UsersIcon}
        />
        <MetricCard
          title={t.pendingInvitations}
          value={stats.pendingCount}
          icon={CalendarClockIcon}
        />
        <MetricCard
          title={t.unreadThreads}
          value={stats.unreadThreads}
          icon={MessageSquareIcon}
        />
        <MetricCard
          title={t.upcomingTasks.overdueLabel}
          value={
            upcomingTasks.filter(
              (task) => task.dueDate && new Date(task.dueDate) < new Date(),
            ).length
          }
          icon={CalendarClockIcon}
        />
      </MetricStrip>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <PriorityInbox items={priorityItems} />

          <PatientSections
            accepted={stats.accepted}
            pending={stats.pending}
            unreadThreads={stats.unreadThreadIds}
            initialTab={loaderData.patientView ?? "active"}
          />

          <ProxyPatientsSection proxyPatients={proxyPatients} />
        </div>

        <div className="space-y-8">
          <UpcomingTasks tasks={upcomingTasks} />

          {recentActivity.length > 0 && (
            <Suspense
              fallback={
                <DeferredPanelFallback
                  label={translations.common.status.loading}
                />
              }
            >
              <RecentActivity
                entries={recentActivity}
                resourceTypes={auditResourceTypes}
                title={t.recentActivity}
                initialLimit={5}
              />
            </Suspense>
          )}
        </div>
      </div>
    </div>
  );
}

function PatientSections({
  accepted,
  pending,
  unreadThreads,
  initialTab,
}: {
  accepted: CaregiverRelationshipWithUsers[];
  pending: CaregiverRelationshipWithUsers[];
  unreadThreads: Set<string>;
  initialTab: "active" | "pending";
}) {
  const { caregiver: t } = useTranslations().dashboard;

  return (
    <Tabs value={initialTab} className="w-full">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-semibold text-lg">{t.myPatients}</h2>
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="active" asChild>
            <Link to="?patients=active">
              {formatTranslation(t.activePatientsCount, {
                count: accepted.length,
              })}
            </Link>
          </TabsTrigger>
          <TabsTrigger value="pending" asChild>
            <Link to="?patients=pending">
              {formatTranslation(t.pendingInvitationsCount, {
                count: pending.length,
              })}
            </Link>
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="active" className="mt-0">
        <div className="grid gap-4">
          {accepted.length === 0 ? (
            <EmptyState
              title={t.readyToSupport}
              description={t.readyToSupportDescription}
            />
          ) : (
            accepted.map((relationship) => (
              <PatientRow
                key={relationship.id}
                relationship={relationship}
                unreadThreads={unreadThreads}
              />
            ))
          )}
        </div>
      </TabsContent>

      <TabsContent value="pending" className="mt-0">
        <div className="grid gap-4">
          {pending.length === 0 ? (
            <EmptyState
              title={t.allCaughtUp}
              description={t.noPendingInvitations}
            />
          ) : (
            pending.map((relationship) => (
              <PendingRow key={relationship.id} relationship={relationship} />
            ))
          )}
        </div>
      </TabsContent>
    </Tabs>
  );
}

function PatientRow({
  relationship,
  unreadThreads,
}: {
  relationship: CaregiverRelationshipWithUsers;
  unreadThreads: Set<string>;
}) {
  const { caregiver: t, patients } = useTranslations().dashboard;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const hasUnread = unreadThreads.has(relationship.id);

  return (
    <Card className="border-border/60 bg-card/50 transition-colors hover:bg-card">
      <CardContent className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-semibold text-sm">{relationship.patient.name}</p>
            <p className="text-muted-foreground text-xs">
              {relationship.patient.email}
            </p>
            {relationship.relationship ? (
              <p className="mt-1 text-muted-foreground text-xs italic">
                {relationship.relationship}
              </p>
            ) : null}
          </div>
          <Badge
            variant={hasUnread ? "destructive" : "secondary"}
            className="font-normal text-[10px] uppercase"
          >
            {hasUnread ? t.unreadMessages : t.upToDate}
          </Badge>
        </div>
        <Separator className="my-3 opacity-50" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-3 font-medium text-[10px] text-muted-foreground uppercase">
            <span>
              {t.joined}{" "}
              {formatRelativeTime(
                relationship.acceptedAt ?? relationship.updatedAt,
              ) || t.justNow}
            </span>
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="min-h-11 text-xs md:min-h-8"
              asChild
            >
              <Link
                to={supportPatientRoutes.messages(relationship.patientId)}
                prefetch="intent"
              >
                {t.viewMessages}
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 text-xs md:min-h-8"
              asChild
            >
              <Link
                to={supportPatientRoutes.workspace(relationship.patientId)}
                prefetch="intent"
              >
                {patients.card.actions.viewWorkspace}
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function PendingRow({
  relationship,
}: {
  relationship: CaregiverRelationshipWithUsers;
}) {
  const { caregiver: t } = useTranslations().dashboard;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  return (
    <Card className="border-border/60 border-dashed bg-muted/10">
      <CardContent className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-semibold text-sm">{relationship.patient.name}</p>
            <p className="text-muted-foreground text-xs">
              {relationship.patient.email}
            </p>
          </div>
          <Badge
            variant="outline"
            className="font-normal text-[10px] uppercase"
          >
            {t.invitationPending}
          </Badge>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <p className="text-muted-foreground text-xs">
            {t.invited}{" "}
            {formatRelativeTime(relationship.invitedAt) || t.justNow}
          </p>
          <Button
            variant="default"
            size="sm"
            className="min-h-11 text-xs md:min-h-8"
            asChild
          >
            <Link to={supportRoutes.patients()} prefetch="intent">
              {t.reviewInvitation}
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-muted/10 p-6 text-center">
      <p className="font-medium text-sm">{title}</p>
      <p className="mt-1 text-muted-foreground text-xs">{description}</p>
    </div>
  );
}

type ProxyPatientListItem = Awaited<
  ReturnType<typeof getProxyPatientsWithProfiles>
>[number];

function ProxyPatientsSection({
  proxyPatients,
}: {
  proxyPatients: ProxyPatientListItem[];
}) {
  const { common, dashboard } = useTranslations();
  const { caregiver: t } = dashboard;
  const proxyT = t.proxy;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "auto" });

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="inline-flex items-center gap-2 font-semibold text-lg">
          {proxyT.sectionTitle}
          <Badge variant="secondary">{proxyPatients.length}</Badge>
        </h2>
        <Suspense
          fallback={
            <DeferredPanelFallback label={common.status.loading} compact />
          }
        >
          <CreateProxyPatientDialog />
        </Suspense>
      </div>

      {proxyPatients.length === 0 ? (
        <EmptyState
          title={proxyT.sectionTitle}
          description={proxyT.emptyState}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {proxyPatients.map((proxyPatient) => (
            <ProxyPatientCard
              key={proxyPatient.id}
              proxyPatient={proxyPatient}
              formatRelativeTime={formatRelativeTime}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function ProxyPatientCard({
  proxyPatient,
  formatRelativeTime,
}: {
  proxyPatient: ProxyPatientListItem;
  formatRelativeTime: ReturnType<typeof useRelativeTimeFormatter>;
}) {
  const { common, dashboard } = useTranslations();
  const { caregiver: t } = dashboard;
  const proxyT = t.proxy;
  const [isEditing, setIsEditing] = useState(false);

  const displayName =
    proxyPatient.preferredName ?? proxyPatient.name ?? proxyPatient.email;
  const diagnosisSummary = [
    proxyPatient.primaryDiagnosis,
    proxyPatient.diagnosisStage,
  ]
    .filter(Boolean)
    .join(" • ");
  const settingsAction = href(
    "/dashboard/managed-patients/:proxyPatientId/settings",
    { proxyPatientId: proxyPatient.id },
  );

  return (
    <Card className="border-border/60 bg-card/50 transition-colors hover:bg-card">
      <CardContent className="space-y-3 p-4">
        <div className="space-y-1">
          <p className="font-semibold text-sm">{displayName}</p>
          <p className="text-muted-foreground text-xs">
            {diagnosisSummary || proxyPatient.email}
          </p>
          <p className="text-muted-foreground text-xs">
            {t.joined} {formatRelativeTime(proxyPatient.createdAt) || t.justNow}
          </p>
        </div>

        {isEditing ? (
          <Suspense
            fallback={<DeferredPanelFallback label={common.status.loading} />}
          >
            <ProxyPatientProfileForm
              action={settingsAction}
              formId={`proxy-patient-profile-${proxyPatient.id}`}
              returnTo={href("/dashboard/support")}
              values={{
                name: displayName,
                dateOfBirth: proxyPatient.dateOfBirth,
                primaryDiagnosis: proxyPatient.primaryDiagnosis,
                diagnosisStage: proxyPatient.diagnosisStage,
              }}
              onCancel={() => setIsEditing(false)}
            />
          </Suspense>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="outline"
              className="h-11 w-full text-xs sm:flex-1 sm:text-sm"
              asChild
            >
              <Link
                to={managedPatientRoutes.documents(proxyPatient.id)}
                prefetch="intent"
              >
                {proxyT.settings}
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full px-4 text-sm sm:w-auto md:h-9"
              onClick={() => setIsEditing(true)}
            >
              <PencilIcon className="me-2 size-4" aria-hidden />
              {common.actions.edit}
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="destructive"
                  className="h-11 w-full px-4 text-sm sm:w-auto md:h-9"
                >
                  {common.actions.delete}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{proxyT.deleteButton}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {proxyT.deleteConfirm}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{common.actions.cancel}</AlertDialogCancel>
                  <Form method="post" action={settingsAction}>
                    <input
                      type="hidden"
                      name="intent"
                      value="delete-proxy-patient"
                    />
                    <AlertDialogAction
                      type="submit"
                      className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90 sm:w-auto"
                    >
                      {common.actions.delete}
                    </AlertDialogAction>
                  </Form>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function deriveCaregiverStats(
  patients: CaregiverRelationshipWithUsers[],
  threads: MessageThreadWithParticipants[],
) {
  const accepted = patients.filter((p) => p.status === "accepted");
  const pending = patients.filter((p) => p.status === "pending");
  const unreadThreadIds = new Set(
    threads
      .filter((thread) => thread.unreadCountCaregiver > 0)
      .map((thread) => thread.relationshipId),
  );

  return {
    activeCount: accepted.length,
    pendingCount: pending.length,
    unreadThreads: unreadThreadIds.size,
    unreadThreadIds,
    accepted,
    pending,
  };
}

function DeferredPanelFallback({
  label,
  compact = false,
}: {
  label: string;
  compact?: boolean;
}) {
  return (
    <div
      className={
        compact
          ? "min-h-11 text-muted-foreground text-sm"
          : "min-h-24 rounded-lg border p-4 text-muted-foreground text-sm"
      }
      role="status"
    >
      {label}
    </div>
  );
}
