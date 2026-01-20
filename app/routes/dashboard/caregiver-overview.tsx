import {
  ArrowRightIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  LayoutDashboardIcon,
  MessageSquareIcon,
  type UsersIcon,
} from "lucide-react";
import { useMemo } from "react";
import { data, Link } from "react-router";

import { PageHeader } from "~/components/layout/page-header";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Separator } from "~/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { isCaregiverRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { resolveEffectiveAiLanguage } from "~/lib/i18n/effective-language.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
import {
  type CaregiverRelationshipWithUsers,
  getCaregiverPatients,
} from "~/lib/services/caregiver-access.server";
import {
  getUserThreads,
  type MessageThreadWithParticipants,
} from "~/lib/services/messaging.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/caregiver-overview";

type LoaderData = {
  caregiver: {
    id: string;
    name: string;
    email: string;
  };
  patients: CaregiverRelationshipWithUsers[];
  threads: MessageThreadWithParticipants[];
  metaTitle: string;
};

export const meta: Route.MetaFunction = ({ data, matches }) => {
  const fallbackTitle =
    getMetaDictionary(matches).dashboard.caregiver.metaTitle;
  return [{ title: data?.metaTitle ?? fallbackTitle }];
};

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.caregiver.breadcrumb"),
    to: "/dashboard/caregiver/overview",
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);

  if (!isCaregiverRole(user.role)) {
    throw new Response(null, { status: 404 });
  }

  const [patients, threads] = await Promise.all([
    getCaregiverPatients(user.id),
    getUserThreads({
      userId: user.id,
      userRole: "caregiver",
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
    },
    patients,
    threads,
    metaTitle,
  });
}

// ...

export default function SupportTeamOverviewRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const { caregiver: t } = useTranslations().dashboard;
  const { caregiver, patients, threads } = loaderData;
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
    <div className="space-y-6">
      <PageHeader
        size="lg"
        title={
          <span className="inline-flex flex-wrap items-center gap-2">
            <LayoutDashboardIcon className="size-5 text-primary" aria-hidden />
            {t.welcomeBack.replace("{name}", caregiver.name)}
          </span>
        }
        description={overviewDescription}
        actions={
          <Button asChild>
            <Link to="/dashboard/caregiver">
              {t.goToQueue}
              <ArrowRightIcon className="ml-2 size-4" />
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          title={t.activePatients}
          value={stats.activeCount}
          description={t.secureAccess}
          icon={CheckCircle2Icon}
        />
        <MetricCard
          title={t.pendingInvitations}
          value={stats.pendingCount}
          description={t.waitingResponse}
          icon={CalendarClockIcon}
        />
        <MetricCard
          title={t.unreadThreads}
          value={stats.unreadThreads}
          description={t.newMessages}
          icon={MessageSquareIcon}
        />
      </div>

      <PatientSections
        accepted={stats.accepted}
        pending={stats.pending}
        unreadThreads={stats.unreadThreadIds}
      />
    </div>
  );
}

function MetricCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: number;
  description: string;
  icon: typeof UsersIcon;
}) {
  return (
    <Card className="border-border/60 bg-card/80">
      <CardContent className="flex items-center gap-3 py-6">
        <div className="rounded-full border border-primary/50 bg-primary/10 p-2 text-primary">
          <Icon className="size-5" aria-hidden />
        </div>
        <div className="space-y-1">
          <p className="font-medium text-muted-foreground text-sm">{title}</p>
          <p className="font-semibold text-2xl">{value}</p>
          <p className="text-muted-foreground text-xs">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function PatientSections({
  accepted,
  pending,
  unreadThreads,
}: {
  accepted: CaregiverRelationshipWithUsers[];
  pending: CaregiverRelationshipWithUsers[];
  unreadThreads: Set<string>;
}) {
  const { caregiver: t } = useTranslations().dashboard;

  return (
    <Tabs defaultValue="active" className="w-full">
      <TabsList className="grid w-full grid-cols-2 lg:w-[400px]">
        <TabsTrigger value="active">
          {t.activePatientsCount.replace("{count}", accepted.length.toString())}
        </TabsTrigger>
        <TabsTrigger value="pending">
          {t.pendingInvitationsCount.replace(
            "{count}",
            pending.length.toString(),
          )}
        </TabsTrigger>
      </TabsList>

      <TabsContent value="active" className="mt-6">
        <Card className="border-border/70 bg-background">
          <CardHeader className="flex flex-col gap-2">
            <CardTitle className="flex items-center gap-2 font-semibold text-lg">
              {t.activePatients}
            </CardTitle>
            <p className="text-muted-foreground text-sm">
              {t.secureAccessDescription}
            </p>
          </CardHeader>
          <CardContent className="grid gap-4">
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
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="pending" className="mt-6">
        <Card className="border-border/70 bg-background">
          <CardHeader className="flex flex-col gap-2">
            <CardTitle className="flex items-center gap-2 font-semibold text-lg">
              {t.pendingInvitations}
            </CardTitle>
            <p className="text-muted-foreground text-sm">
              {t.acceptInvitations}
            </p>
          </CardHeader>
          <CardContent className="grid gap-4">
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
          </CardContent>
        </Card>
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
    <div className="rounded-lg border border-border/60 bg-muted/20 p-4 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-sm">{relationship.patient.name}</p>
          <p className="text-muted-foreground text-xs">
            {relationship.patient.email}
          </p>
          {relationship.relationship ? (
            <p className="mt-1 text-muted-foreground text-xs">
              {t.relationship} {relationship.relationship}
            </p>
          ) : null}
        </div>
        <Badge variant={hasUnread ? "destructive" : "default"}>
          {hasUnread ? t.unreadMessages : t.upToDate}
        </Badge>
      </div>
      <Separator className="my-3" />
      <div className="flex flex-wrap items-center gap-3 text-muted-foreground text-xs">
        <span>
          {t.joined}{" "}
          {formatRelativeTime(
            relationship.acceptedAt ?? relationship.updatedAt,
          ) || t.justNow}
        </span>
        <span>
          {t.invited} {formatRelativeTime(relationship.invitedAt) || t.justNow}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" asChild>
          <Link
            to={`/dashboard/messages?relationshipId=${relationship.id}`}
            prefetch="intent"
          >
            {t.viewMessages}
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link
            to={`/dashboard/caregiver/${relationship.patientId}`}
            prefetch="intent"
          >
            {patients.card.actions.viewWorkspace}
          </Link>
        </Button>
      </div>
    </div>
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
    <div className="rounded-lg border border-border/60 border-dashed bg-muted/10 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-sm">{relationship.patient.name}</p>
          <p className="text-muted-foreground text-xs">
            {relationship.patient.email}
          </p>
          {relationship.relationship ? (
            <p className="mt-1 text-muted-foreground text-xs">
              {t.relationship} {relationship.relationship}
            </p>
          ) : null}
        </div>
        <Badge variant="outline">{t.invitationPending}</Badge>
      </div>
      <Separator className="my-3" />
      <p className="text-muted-foreground text-xs">
        {t.invited} {formatRelativeTime(relationship.invitedAt) || t.justNow}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="default" size="sm" asChild>
          <Link to={"/dashboard/patients"} prefetch="intent">
            {t.reviewInvitation}
          </Link>
        </Button>
      </div>
    </div>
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
