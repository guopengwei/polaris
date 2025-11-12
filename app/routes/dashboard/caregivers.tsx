import { formatDistanceToNowStrict, parseISO } from "date-fns";
import {
  ClockIcon,
  MailPlusIcon,
  ShieldIcon,
  UserCheckIcon,
  UsersIcon,
  UserXIcon,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import { data, useFetcher, useRevalidator } from "react-router";
import { toast } from "sonner";
import { useTranslations } from "~/lib/i18n/context";

function useCaregiverTranslations() {
  const translations = useTranslations().dashboard.caregivers;
  if (!translations) {
    throw new Error("Missing dashboard.caregivers translations");
  }
  return translations;
}

import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Separator } from "~/components/ui/separator";
import { StatusBadge } from "~/components/ui/status-badge";
import { Switch } from "~/components/ui/switch";
import { isPatientRole } from "~/lib/constants/roles";
import {
  type CaregiverAccessLevel,
  type CaregiverRelationshipWithUsers,
  getPatientCaregivers,
  inviteCaregiver,
  revokeAccess,
  updateCaregiverAccessLevel,
} from "~/lib/services/caregiver-access.server";
import { requireUser } from "~/middlewares/auth-guard";

type LoaderData = {
  caregivers: CaregiverRelationshipWithUsers[];
  patient: {
    name: string | null;
  };
};

const CAREGIVERS_ROUTE = "/dashboard/caregivers" as const;
export const meta: MetaFunction = () => [{ title: "My Support Team" }];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.caregivers.breadcrumb"),
    to: CAREGIVERS_ROUTE,
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request.headers);

  // Only patients can manage their caregivers via this route
  if (!isPatientRole(user.role)) {
    throw new Response("Not Found", { status: 404 });
  }

  const caregivers = await getPatientCaregivers(user.id);

  return data<LoaderData>({
    caregivers,
    patient: {
      name: user.name ?? null,
    },
  });
}

export async function action({
  request,
  context: _context,
}: ActionFunctionArgs) {
  const { user } = await requireUser(request.headers);

  const formData = await request.formData();
  const intent = formData.get("_intent");

  if (intent === "invite-caregiver") {
    if (!isPatientRole(user.role)) {
      return data(
        { error: "Only patients can invite support team members." },
        { status: 403 },
      );
    }

    const email = formData.get("email");
    const rawRelationship = formData.get("relationship");
    const relationship =
      typeof rawRelationship === "string" && rawRelationship.trim().length > 0
        ? rawRelationship.trim()
        : undefined;

    if (typeof email !== "string") {
      return data({ error: "Email is required." }, { status: 400 });
    }

    try {
      await inviteCaregiver({
        patientId: user.id,
        caregiverEmail: email,
        relationship,
        invitedBy: user.id,
      });
      return data({ status: "success" });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to send invitation.";
      return data({ status: "error", error: message }, { status: 400 });
    }
  }

  if (intent === "update-access-level") {
    const relationshipId = formData.get("relationshipId");
    const accessLevel = formData.get("accessLevel");

    if (
      typeof relationshipId !== "string" ||
      !isCaregiverAccessLevel(accessLevel)
    ) {
      return data({ error: "Invalid request." }, { status: 400 });
    }

    try {
      await updateCaregiverAccessLevel({
        relationshipId,
        actorId: user.id,
        accessLevel,
      });
      return data({ status: "success" });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to update support team permissions.";
      return data({ status: "error", error: message }, { status: 400 });
    }
  }

  if (intent === "revoke-access") {
    const relationshipId = formData.get("relationshipId");
    if (typeof relationshipId !== "string") {
      return data({ error: "Invalid request." }, { status: 400 });
    }

    try {
      await revokeAccess({
        relationshipId,
        actorId: user.id,
      });
      return data({ status: "success" });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to revoke access.";
      return data({ status: "error", error: message }, { status: 400 });
    }
  }

  return data({ error: "Unsupported action." }, { status: 400 });
}

export default function CaregiversRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const { caregivers, patient } = loaderData;
  const t = useCaregiverTranslations();
  const inviteFetcher = useFetcher<{
    status?: "success" | "error";
    error?: string;
  }>();
  const revokeFetcher = useFetcher<{
    status?: "success" | "error";
    error?: string;
  }>();
  const accessFetcher = useFetcher<{
    status?: "success" | "error";
    error?: string;
  }>();
  const revalidator = useRevalidator();
  const inviteFormRef = useRef<HTMLFormElement>(null);
  const [liveMessage, setLiveMessage] = useState<string | null>(null);
  const emailInputId = useId();
  const relationshipInputId = useId();

  useEffect(() => {
    if (inviteFetcher.state !== "idle" || !inviteFetcher.data) return;
    if (inviteFetcher.data.status === "success") {
      toast.success(t.toasts.inviteSent);
      inviteFormRef.current?.reset();
      revalidator.revalidate();
      setLiveMessage(t.toasts.inviteSent);
    } else if (inviteFetcher.data.error) {
      toast.error(inviteFetcher.data.error);
      setLiveMessage(inviteFetcher.data.error);
    }
  }, [
    inviteFetcher.data,
    inviteFetcher.state,
    revalidator,
    t.toasts.inviteSent,
  ]);

  useEffect(() => {
    if (revokeFetcher.state !== "idle" || !revokeFetcher.data) return;
    if (revokeFetcher.data.status === "success") {
      toast.success(t.toasts.accessRevoked);
      revalidator.revalidate();
      setLiveMessage(t.toasts.accessRevoked);
    } else if (revokeFetcher.data.error) {
      toast.error(revokeFetcher.data.error);
      setLiveMessage(revokeFetcher.data.error);
    }
  }, [
    revalidator,
    revokeFetcher.data,
    revokeFetcher.state,
    t.toasts.accessRevoked,
  ]);

  useEffect(() => {
    if (accessFetcher.state !== "idle" || !accessFetcher.data) return;
    if (accessFetcher.data.status === "success") {
      toast.success(t.toasts.permissionsUpdated);
      revalidator.revalidate();
      setLiveMessage(t.toasts.permissionsUpdated);
    } else if (accessFetcher.data.error) {
      toast.error(accessFetcher.data.error);
      setLiveMessage(accessFetcher.data.error);
    }
  }, [
    accessFetcher.data,
    accessFetcher.state,
    revalidator,
    t.toasts.permissionsUpdated,
  ]);

  // Optimistic invitation from form data
  const optimisticInvite = inviteFetcher.formData
    ? {
        id: `temp-${Date.now()}`,
        patientId: "", // Will be filled by server
        caregiverId: "temp",
        status: "pending" as const,
        relationship: inviteFetcher.formData.get("relationship") as
          | string
          | null,
        accessLevel: "view" as CaregiverAccessLevel,
        invitedBy: "",
        invitedAt: new Date(),
        acceptedAt: null,
        revokedAt: null,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        caregiver: {
          id: "temp",
          name: inviteFetcher.formData.get("email") as string,
          email: inviteFetcher.formData.get("email") as string,
          role: "caregiver_support" as const,
          emailVerified: false,
          image: null,
          banned: false,
          banReason: null,
          banExpires: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        patient: {
          id: "",
          name: patient.name || "",
          email: "",
          role: "patient" as const,
          emailVerified: false,
          image: null,
          banned: false,
          banReason: null,
          banExpires: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      }
    : null;

  const pendingInvites = caregivers.filter((c) => c.status === "pending");
  const allPendingInvites = optimisticInvite
    ? [optimisticInvite, ...pendingInvites]
    : pendingInvites;
  const activeCaregivers = caregivers.filter((c) => c.status === "accepted");
  const revokedCaregivers = caregivers.filter((c) => c.status === "revoked");

  return (
    <div className="flex flex-col gap-6">
      <div aria-live="assertive" className="sr-only">
        {liveMessage}
      </div>

      <Card className="border-primary/40 bg-primary/5">
        <CardHeader className="space-y-2">
          <CardTitle className="flex items-center gap-2 text-xl">
            <UsersIcon className="size-5 text-primary" aria-hidden />
            {t.pageTitle}
          </CardTitle>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {t.pageDescriptionTemplate.replace("{name}", patient.name ?? "")}
          </p>
        </CardHeader>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[400px,1fr]">
        {/* Invite Form */}
        <Card className="border-border/70 bg-background">
          <CardHeader className="space-y-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <MailPlusIcon className="size-5 text-primary" aria-hidden />
              {t.invite.title}
            </CardTitle>
            <p className="text-muted-foreground text-sm">
              {t.invite.description}
            </p>
          </CardHeader>
          <CardContent>
            <inviteFetcher.Form
              method="post"
              ref={inviteFormRef}
              className="space-y-4"
            >
              <input type="hidden" name="_intent" value="invite-caregiver" />
              <div className="space-y-2">
                <Label htmlFor={emailInputId}>{t.invite.form.emailLabel}</Label>
                <Input
                  id={emailInputId}
                  name="email"
                  type="email"
                  placeholder={t.invite.form.emailPlaceholder}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={relationshipInputId}>
                  {t.invite.form.relationshipLabel}
                </Label>
                <Input
                  id={relationshipInputId}
                  name="relationship"
                  placeholder={t.invite.form.relationshipPlaceholder}
                />
              </div>
              <Button type="submit" loading={inviteFetcher.state !== "idle"}>
                {t.invite.form.sendButton}
              </Button>
            </inviteFetcher.Form>
          </CardContent>
        </Card>

        {/* Caregivers List */}
        <div className="flex flex-col gap-6">
          {activeCaregivers.length === 0 &&
          pendingInvites.length === 0 &&
          revokedCaregivers.length === 0 ? (
            <WorkspaceActionCard
              title={t.empty.title}
              description={t.empty.description}
              icon={<ShieldIcon className="size-5" aria-hidden />}
            />
          ) : null}

          {/* Active Caregivers */}
          {activeCaregivers.length > 0 ? (
            <Card className="border-border/70 bg-background">
              <CardHeader className="flex flex-col gap-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <UserCheckIcon className="size-5 text-primary" aria-hidden />
                  {t.active.title.replace(
                    "{count}",
                    String(activeCaregivers.length),
                  )}
                </CardTitle>
                <p className="text-muted-foreground text-sm">
                  {t.active.description}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {activeCaregivers.map((caregiver) => (
                  <CaregiverCard
                    key={caregiver.id}
                    caregiver={caregiver}
                    fetcher={revokeFetcher}
                    accessFetcher={accessFetcher}
                  />
                ))}
              </CardContent>
            </Card>
          ) : null}

          {/* Pending Invites */}
          {allPendingInvites.length > 0 ? (
            <Card className="border-border/70 bg-background">
              <CardHeader className="flex flex-col gap-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ClockIcon className="size-5 text-primary" aria-hidden />
                  {t.pending.title.replace(
                    "{count}",
                    String(allPendingInvites.length),
                  )}
                </CardTitle>
                <p className="text-muted-foreground text-sm">
                  {t.pending.description}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {allPendingInvites.map((caregiver) => (
                  <CaregiverCard
                    key={caregiver.id}
                    caregiver={caregiver}
                    fetcher={revokeFetcher}
                    accessFetcher={accessFetcher}
                    isOptimistic={caregiver.id.startsWith("temp-")}
                  />
                ))}
              </CardContent>
            </Card>
          ) : null}

          {/* Revoked Access */}
          {revokedCaregivers.length > 0 ? (
            <Card className="border-border/70 bg-muted/10">
              <CardHeader className="flex flex-col gap-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <UserXIcon
                    className="size-5 text-muted-foreground"
                    aria-hidden
                  />
                  {t.revoked.title.replace(
                    "{count}",
                    String(revokedCaregivers.length),
                  )}
                </CardTitle>
                <p className="text-muted-foreground text-sm">
                  {t.revoked.description ??
                    "These support team members no longer have access."}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {revokedCaregivers.map((caregiver) => (
                  <CaregiverCard
                    key={caregiver.id}
                    caregiver={caregiver}
                    fetcher={revokeFetcher}
                    accessFetcher={accessFetcher}
                  />
                ))}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function CaregiverCard({
  caregiver,
  fetcher,
  accessFetcher,
  isOptimistic = false,
}: {
  caregiver: CaregiverRelationshipWithUsers;
  fetcher: ReturnType<typeof useFetcher>;
  accessFetcher: ReturnType<typeof useFetcher>;
  isOptimistic?: boolean;
}) {
  const t = useCaregiverTranslations();
  const isRevoking = fetcher.formData?.get("relationshipId") === caregiver.id;
  const accessForm = accessFetcher.formData;
  const isUpdatingAccess = accessForm?.get("relationshipId") === caregiver.id;
  const requestedAccess = isUpdatingAccess
    ? accessForm?.get("accessLevel")
    : null;
  const effectiveAccessLevel =
    isUpdatingAccess && isCaregiverAccessLevel(requestedAccess)
      ? requestedAccess
      : caregiver.accessLevel;
  const canEdit = effectiveAccessLevel === "edit";

  const handleAccessToggle = (nextLevel: CaregiverAccessLevel) => {
    if (!isUpdatingAccess && nextLevel === caregiver.accessLevel) {
      return;
    }

    accessFetcher.submit(
      {
        _intent: "update-access-level",
        relationshipId: caregiver.id,
        accessLevel: nextLevel,
      },
      { method: "post" },
    );
  };

  return (
    <div
      className={`rounded-xl border border-border/60 bg-muted/20 p-4 transition-opacity ${
        isOptimistic ? "opacity-60" : "opacity-100"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1">
          <p className="font-semibold text-foreground text-sm">
            {caregiver.caregiver.name}
          </p>
          <p className="text-muted-foreground text-xs">
            {caregiver.caregiver.email}
          </p>
          {caregiver.relationship ? (
            <p className="text-muted-foreground text-xs italic">
              {caregiver.relationship}
            </p>
          ) : null}
        </div>
        <StatusBadge status={caregiver.status} pulse={isOptimistic}>
          {t.card.status[caregiver.status] ?? caregiver.status}
        </StatusBadge>
      </div>
      {caregiver.status !== "revoked" && !isOptimistic ? (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-border/60 bg-background px-3 py-2">
          <div className="flex-1">
            <p className="font-semibold text-foreground text-sm">
              {canEdit
                ? t.card.access.canEditTitle
                : t.card.access.viewOnlyTitle}
            </p>
            <p className="text-muted-foreground text-xs">
              {canEdit
                ? t.card.access.canEditDescription
                : t.card.access.viewOnlyDescription}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-xs">
              {t.card.access.editToggleLabel}
            </span>
            <Switch
              checked={canEdit}
              onCheckedChange={(checked) =>
                handleAccessToggle(checked ? "edit" : "view")
              }
              disabled={Boolean(isUpdatingAccess)}
              aria-label={
                canEdit
                  ? t.card.access.editToggleAriaDisable.replace(
                      "{name}",
                      caregiver.caregiver.name ?? "",
                    )
                  : t.card.access.editToggleAriaEnable.replace(
                      "{name}",
                      caregiver.caregiver.name ?? "",
                    )
              }
            />
          </div>
        </div>
      ) : null}
      <Separator className="my-3" />
      <div className="flex flex-wrap items-center gap-3 text-muted-foreground text-xs">
        <span>
          {t.card.meta.invited.replace(
            "{time}",
            formatRelative(caregiver.invitedAt.toISOString()),
          )}
        </span>
        {caregiver.acceptedAt ? (
          <span>
            {t.card.meta.accepted.replace(
              "{time}",
              formatRelative(caregiver.acceptedAt.toISOString()),
            )}
          </span>
        ) : null}
        {caregiver.revokedAt ? (
          <span>
            {t.card.meta.revoked.replace(
              "{time}",
              formatRelative(caregiver.revokedAt.toISOString()),
            )}
          </span>
        ) : null}
      </div>
      {caregiver.status !== "revoked" && !isOptimistic ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <fetcher.Form method="post">
            <input type="hidden" name="_intent" value="revoke-access" />
            <input type="hidden" name="relationshipId" value={caregiver.id} />
            <Button
              variant="outline"
              size="sm"
              type="submit"
              loading={isRevoking}
              disabled={isRevoking}
            >
              {t.card.revokeButton}
            </Button>
          </fetcher.Form>
        </div>
      ) : null}
      {isOptimistic && (
        <p className="mt-3 text-muted-foreground text-xs italic">
          {t.card.sendingInvitation}
        </p>
      )}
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

function isCaregiverAccessLevel(
  value: FormDataEntryValue | null,
): value is CaregiverAccessLevel {
  return value === "view" || value === "edit";
}
