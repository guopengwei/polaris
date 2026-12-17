import {
  CheckCircle2Icon,
  FolderOpenIcon,
  HeartHandshakeIcon,
  MessageSquareIcon,
  UserIcon,
} from "lucide-react";
import { useEffect, useRef } from "react";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { data, Link, useFetcher, useRevalidator } from "react-router";
import { toast } from "sonner";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { supportPatientRoutes, supportRoutes, withQuery } from "~/lib/routes";

function usePatientTranslations() {
  const translations = useTranslations().dashboard.patients;
  if (!translations) {
    throw new Error("Missing dashboard.patients translations");
  }
  return translations;
}

import { PageHeader } from "~/components/layout/page-header";
import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Separator } from "~/components/ui/separator";
import { isCaregiverRole } from "~/lib/constants/roles";
import {
  type CaregiverRosterEntry,
  getCaregiverPatients,
} from "~/lib/services/caregiver-access.server";
import { requireUser } from "~/middlewares/auth-guard";

type LoaderData = {
  patients: CaregiverRosterEntry[];
  supportTeam: {
    name: string | null;
  };
};

const PATIENTS_ROUTE = supportRoutes.patients();

export const meta: MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.dashboard?.patients?.pageTitle);

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.patients.breadcrumb"),
    to: PATIENTS_ROUTE,
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);

  // Only caregivers can access this route
  if (!isCaregiverRole(user.role)) {
    const { language } = await resolveRequestLanguage(request);
    throw new Response(getMergedDictionary(language).notFound.title, {
      status: 404,
    });
  }

  const patients = await getCaregiverPatients(user.id);

  return data<LoaderData>({
    patients,
    supportTeam: {
      name: user.name ?? null,
    },
  });
}

export default function PatientsRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const { patients, supportTeam } = loaderData;
  const t = usePatientTranslations();

  const acceptedPatients = patients.filter((p) => p.status === "accepted");
  const pendingInvites = patients.filter((p) => p.status === "pending");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        size="lg"
        title={
          <span className="inline-flex items-center gap-2">
            <HeartHandshakeIcon className="size-5 text-primary" aria-hidden />
            {t.pageTitle}
          </span>
        }
        description={t.pageDescriptionTemplate.replace(
          "{name}",
          supportTeam.name ?? "",
        )}
      />

      {acceptedPatients.length === 0 && pendingInvites.length === 0 ? (
        <WorkspaceActionCard
          title={t.empty.title}
          description={t.empty.description}
          icon={<UserIcon className="size-5" aria-hidden />}
        />
      ) : null}

      {/* Accepted Patients */}
      {acceptedPatients.length > 0 ? (
        <Card className="border-border/70 bg-background">
          <CardHeader className="flex flex-col gap-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <CheckCircle2Icon className="size-5 text-primary" aria-hidden />
              {t.active.title.replace(
                "{count}",
                String(acceptedPatients.length),
              )}
            </CardTitle>
            <p className="text-muted-foreground text-sm">
              {t.active.description}
            </p>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {acceptedPatients.map((relationship) => (
              <PatientCard key={relationship.id} relationship={relationship} />
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Pending Invitations */}
      {pendingInvites.length > 0 ? (
        <Card className="border-border/70 bg-background">
          <CardHeader className="flex flex-col gap-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              {t.pending.title.replace(
                "{count}",
                String(pendingInvites.length),
              )}
            </CardTitle>
            <p className="text-muted-foreground text-sm">
              {t.pending.description}
            </p>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {pendingInvites.map((relationship) => (
              <PatientCard key={relationship.id} relationship={relationship} />
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function PatientCard({ relationship }: { relationship: CaregiverRosterEntry }) {
  const t = usePatientTranslations();
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const fetcher = useFetcher<{ success?: boolean; error?: string }>();
  const revalidator = useRevalidator();
  const statusVariant = {
    pending: "outline" as const,
    accepted: "default" as const,
    revoked: "secondary" as const,
  }[relationship.status];

  const lastDataRef = useRef(fetcher.data);

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) return;
    if (fetcher.data === lastDataRef.current) return;
    lastDataRef.current = fetcher.data;

    if (fetcher.data.success) {
      toast.success(t.toasts.invitationAccepted);
      revalidator.revalidate();
    } else if (fetcher.data.error) {
      toast.error(fetcher.data.error);
    }
  }, [
    fetcher.data,
    fetcher.state,
    revalidator.revalidate,
    t.toasts.invitationAccepted,
  ]);

  return (
    <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex-1">
          <p className="font-semibold text-foreground text-sm">
            {relationship.patient.name}
          </p>
          {relationship.status === "accepted" && (
            <p className="text-muted-foreground text-xs">
              {relationship.patient.email}
            </p>
          )}
          {relationship.status === "accepted" && relationship.relationship ? (
            <p className="mt-1 text-muted-foreground text-xs">
              {t.card.relationshipPrefix.replace(
                "{relationship}",
                relationship.relationship,
              )}
            </p>
          ) : null}
        </div>
        <Badge variant={statusVariant} className="capitalize">
          {t.card.status[relationship.status]}
        </Badge>
      </div>

      <Separator className="my-3" />

      <div className="flex flex-wrap items-center gap-3 text-muted-foreground text-xs">
        <span>
          {t.card.meta.invited.replace(
            "{time}",
            formatRelativeTime(relationship.invitedAt.toISOString()),
          )}
        </span>
        {relationship.status === "accepted" && relationship.acceptedAt ? (
          <span>
            {t.card.meta.accepted.replace(
              "{time}",
              formatRelativeTime(relationship.acceptedAt.toISOString()),
            )}
          </span>
        ) : null}
      </div>

      {relationship.status === "accepted" ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="default" size="sm" asChild>
            <Link
              to={supportPatientRoutes.workspace(relationship.patientId)}
              prefetch="intent"
            >
              <FolderOpenIcon className="me-2 size-4" />
              {t.card.actions.viewWorkspace}
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link
              to={withQuery(
                supportRoutes.messages(),
                new URLSearchParams({ relationshipId: relationship.id }),
              )}
              prefetch="intent"
            >
              <MessageSquareIcon className="me-2 size-4" />
              {t.card.actions.message}
            </Link>
          </Button>
        </div>
      ) : relationship.status === "pending" ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <fetcher.Form method="post" action="/api/caregivers">
            <input type="hidden" name="action" value="accept" />
            <input
              type="hidden"
              name="relationshipId"
              value={relationship.id}
            />
            <Button
              type="submit"
              variant="default"
              size="sm"
              loading={fetcher.state !== "idle"}
            >
              {t.card.actions.acceptInvitation}
            </Button>
          </fetcher.Form>
        </div>
      ) : null}
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
