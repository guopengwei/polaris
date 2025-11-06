import { formatDistanceToNowStrict, parseISO } from "date-fns";
import {
  CheckCircle2Icon,
  HeartHandshakeIcon,
  MessageSquareIcon,
  UserIcon,
} from "lucide-react";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { data, Link } from "react-router";

import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Separator } from "~/components/ui/separator";
import { isCaregiverRole } from "~/lib/constants/roles";
import {
  type CaregiverRelationshipWithUsers,
  getCaregiverPatients,
} from "~/lib/services/caregiver-access.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";

export const middleware = [requireAuth];

type LoaderData = {
  patients: CaregiverRelationshipWithUsers[];
  caregiver: {
    name: string | null;
  };
};

const PATIENTS_ROUTE = "/dashboard/patients" as const;

export const meta: MetaFunction = () => [{ title: "My Patients" }];

export const handle = {
  breadcrumb: () => ({
    label: "My Patients",
    to: PATIENTS_ROUTE,
  }),
};

export async function loader(_: LoaderFunctionArgs) {
  const { user } = requireUser();

  // Only caregivers can access this route
  if (!isCaregiverRole(user.role)) {
    throw new Response("Not Found", { status: 404 });
  }

  const patients = await getCaregiverPatients(user.id);

  return data<LoaderData>({
    patients,
    caregiver: {
      name: user.name ?? null,
    },
  });
}

export default function PatientsRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const { patients, caregiver } = loaderData;

  const acceptedPatients = patients.filter((p) => p.status === "accepted");
  const pendingInvites = patients.filter((p) => p.status === "pending");

  return (
    <div className="flex flex-col gap-6">
      <Card className="border-primary/40 bg-primary/5">
        <CardHeader className="space-y-2">
          <CardTitle className="flex items-center gap-2 text-xl">
            <HeartHandshakeIcon className="size-5 text-primary" aria-hidden />
            My Patients
          </CardTitle>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {caregiver.name}, you have secure access to the health data of
            patients who have invited you. You can view their health records and
            communicate via secure messaging.
          </p>
        </CardHeader>
      </Card>

      {acceptedPatients.length === 0 && pendingInvites.length === 0 ? (
        <WorkspaceActionCard
          title="No patients yet"
          description="Wait for a patient to invite you to their support team. Once they accept, you'll see them here."
          icon={<UserIcon className="size-5" aria-hidden />}
        />
      ) : null}

      {/* Accepted Patients */}
      {acceptedPatients.length > 0 ? (
        <Card className="border-border/70 bg-background">
          <CardHeader className="flex flex-col gap-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <CheckCircle2Icon className="size-5 text-primary" aria-hidden />
              Active Patients ({acceptedPatients.length})
            </CardTitle>
            <p className="text-muted-foreground text-sm">
              You have access to these patients' health data and messaging.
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
              Pending Invitations ({pendingInvites.length})
            </CardTitle>
            <p className="text-muted-foreground text-sm">
              These patients have invited you but you haven't accepted yet.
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

function PatientCard({
  relationship,
}: {
  relationship: CaregiverRelationshipWithUsers;
}) {
  const statusVariant = {
    pending: "outline" as const,
    accepted: "default" as const,
    revoked: "secondary" as const,
  }[relationship.status];

  return (
    <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex-1">
          <p className="font-semibold text-foreground text-sm">
            {relationship.patient.name}
          </p>
          <p className="text-muted-foreground text-xs">
            {relationship.patient.email}
          </p>
          {relationship.relationship ? (
            <p className="mt-1 text-muted-foreground text-xs">
              Relationship: {relationship.relationship}
            </p>
          ) : null}
        </div>
        <Badge variant={statusVariant} className="capitalize">
          {relationship.status}
        </Badge>
      </div>

      <Separator className="my-3" />

      <div className="flex flex-wrap items-center gap-3 text-muted-foreground text-xs">
        <span>
          Invited {formatRelative(relationship.invitedAt.toISOString())}
        </span>
        {relationship.acceptedAt ? (
          <span>
            Accepted {formatRelative(relationship.acceptedAt.toISOString())}
          </span>
        ) : null}
      </div>

      {relationship.status === "accepted" ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link
              to={`/dashboard/messages?relationshipId=${relationship.id}`}
              prefetch="intent"
            >
              <MessageSquareIcon className="mr-2 size-4" />
              Message
            </Link>
          </Button>
        </div>
      ) : relationship.status === "pending" ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <form method="post" action="/api/caregivers">
            <input type="hidden" name="action" value="accept" />
            <input
              type="hidden"
              name="relationshipId"
              value={relationship.id}
            />
            <Button type="submit" variant="default" size="sm">
              Accept Invitation
            </Button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function formatRelative(date: string | null) {
  if (!date) return "pending";
  try {
    return formatDistanceToNowStrict(parseISO(date), { addSuffix: true });
  } catch {
    return date;
  }
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
