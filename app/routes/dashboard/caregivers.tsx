import {
  differenceInDays,
  formatDistanceToNowStrict,
  parseISO,
} from "date-fns";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  InfoIcon,
  MailPlusIcon,
  ShieldIcon,
  UserCheckIcon,
  UsersIcon,
  UserXIcon,
  XCircleIcon,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import { data, useFetcher, useRevalidator } from "react-router";
import { toast } from "sonner";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { useTranslations } from "~/lib/i18n/context";
import { dictionaries } from "~/lib/i18n/dictionaries";
import { resolveEffectiveAiLanguage } from "~/lib/i18n/effective-language.server";

function useCaregiverTranslations() {
  const translations = useTranslations().dashboard.caregivers;
  if (!translations) {
    throw new Error("Missing dashboard.caregivers translations");
  }
  return translations;
}

import { RecentActivity } from "~/components/patient/recent-activity";
import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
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
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Separator } from "~/components/ui/separator";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "~/components/ui/sheet";
import { StatusBadge } from "~/components/ui/status-badge";
import { Switch } from "~/components/ui/switch";
import {
  getCaregiverPermissionConfig,
  isPatientRole,
} from "~/lib/constants/roles";
import {
  type CaregiverAccessLevel,
  type CaregiverRelationshipWithUsers,
  getPatientCaregivers,
  getRelationship,
  inviteCaregiver,
  resendInvitation,
  revokeAccess,
  updateCaregiverAccessLevel,
} from "~/lib/services/caregiver-access.server";
import {
  notifyAccessRevoked,
  notifyInvitationResent,
  notifyInvitationSent,
  notifyPermissionUpdated,
} from "~/lib/services/caregiver-notifications.server";
import {
  getPatientAuditEntries,
  getPatientAuditResourceTypes,
  type PatientAuditEntry,
} from "~/lib/services/patient-audit.server";
import {
  approveSupportManageAccess,
  denySupportManageAccess,
  getManageAccessRequests,
  type ManageAccessRequest,
} from "~/lib/services/support-patient-access.server";
import { requireUser } from "~/middlewares/auth-guard";

type LoaderData = {
  caregivers: CaregiverRelationshipWithUsers[];
  patient: {
    name: string | null;
  };
  manageRequests: ManageAccessRequest[];
  auditEntries: PatientAuditEntry[];
  auditResourceTypes: string[];
  metaTitle: string;
};

const CAREGIVERS_ROUTE = "/dashboard/caregivers" as const;
export const meta: MetaFunction<typeof loader> = ({ data }) => [
  { title: data?.metaTitle ?? "My Support Team" },
];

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

  const [caregivers, manageRequests, auditEntries, auditResourceTypes] =
    await Promise.all([
      getPatientCaregivers(user.id),
      getManageAccessRequests(user.id),
      getPatientAuditEntries(user.id, { limit: 20 }),
      getPatientAuditResourceTypes(user.id),
    ]);

  const language = await resolveEffectiveAiLanguage({ request, user });
  const t =
    dictionaries[language]?.dashboard.caregivers ??
    dictionaries[DEFAULT_LANGUAGE].dashboard.caregivers;
  const metaTitle = t?.metaTitle ?? "My Support Team";

  return data<LoaderData>({
    caregivers,
    patient: {
      name: user.name ?? null,
    },
    manageRequests,
    auditEntries,
    auditResourceTypes,
    metaTitle,
  });
}

export async function action({ request, context }: ActionFunctionArgs) {
  const { user } = await requireUser(request.headers);
  const env = context.cloudflare?.env;

  const formData = await request.formData();
  const intent = formData.get("_intent");
  const language = await resolveEffectiveAiLanguage({ request, user });
  const t =
    dictionaries[language]?.dashboard.caregivers ??
    dictionaries[DEFAULT_LANGUAGE].dashboard.caregivers;
  const actionsT = t?.actions;

  if (intent === "invite-caregiver") {
    if (!isPatientRole(user.role)) {
      return data(
        {
          error:
            actionsT?.inviteErrorRole ??
            "Only patients can invite support team members.",
        },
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
      return data(
        { error: actionsT?.emailRequired ?? "Email is required." },
        { status: 400 },
      );
    }

    // Rate limiting: check pending invitations count
    const allCaregivers = await getPatientCaregivers(user.id);
    const pendingInvitationsCount = allCaregivers.filter(
      (c) => c.status === "pending",
    ).length;

    if (pendingInvitationsCount >= 10) {
      return data(
        {
          status: "error",
          error:
            actionsT?.maxInvitesError ??
            "You have reached the maximum number of pending invitations (10). Please wait for existing invitations to be accepted or cancel them before sending more.",
        },
        { status: 429 },
      );
    }

    try {
      const { relationshipId } = await inviteCaregiver({
        patientId: user.id,
        caregiverEmail: email,
        relationship,
        invitedBy: user.id,
      });

      // Send notification email
      const relationshipData = await getRelationship(relationshipId);
      if (relationshipData) {
        await notifyInvitationSent(
          {
            relationshipId,
            patientId: user.id,
            patientName: user.name || "Patient",
            patientEmail: user.email,
            caregiverId: relationshipData.caregiverId,
            caregiverName: relationshipData.caregiver.name,
            caregiverEmail: relationshipData.caregiver.email,
            timestamp: new Date().toISOString(),
            relationship: relationshipData.relationship || undefined,
            invitationExpiresAt:
              relationshipData.invitationExpiresAt?.toISOString(),
          },
          env,
        );
      }

      return data({ status: "success" });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : (actionsT?.inviteErrorGeneric ?? "Unable to send invitation.");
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
      return data(
        { error: actionsT?.invalidRequest ?? "Invalid request." },
        { status: 400 },
      );
    }

    try {
      // Get current permission before update
      const relationshipData = await getRelationship(relationshipId);
      const previousPermission = relationshipData?.accessLevel;

      await updateCaregiverAccessLevel({
        relationshipId,
        actorId: user.id,
        accessLevel,
      });

      // Send notification email
      const updatedRelationship = await getRelationship(relationshipId);
      if (updatedRelationship && previousPermission) {
        await notifyPermissionUpdated(
          {
            relationshipId,
            patientId: user.id,
            patientName: user.name || "Patient",
            patientEmail: user.email,
            caregiverId: updatedRelationship.caregiverId,
            caregiverName: updatedRelationship.caregiver.name,
            caregiverEmail: updatedRelationship.caregiver.email,
            timestamp: new Date().toISOString(),
            previousPermission,
            newPermission: accessLevel,
            updatedBy: user.id,
          },
          env,
        );
      }

      return data({ status: "success" });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : (actionsT?.updateError ??
            "Unable to update support team permissions.");
      return data({ status: "error", error: message }, { status: 400 });
    }
  }

  if (intent === "revoke-access") {
    const relationshipId = formData.get("relationshipId");
    if (typeof relationshipId !== "string") {
      return data(
        { error: actionsT?.invalidRequest ?? "Invalid request." },
        { status: 400 },
      );
    }

    try {
      // Get relationship data before revoking
      const relationshipData = await getRelationship(relationshipId);

      await revokeAccess({
        relationshipId,
        actorId: user.id,
      });

      // Send notification email
      if (relationshipData) {
        await notifyAccessRevoked(
          {
            relationshipId,
            patientId: user.id,
            patientName: user.name || "Patient",
            patientEmail: user.email,
            caregiverId: relationshipData.caregiverId,
            caregiverName: relationshipData.caregiver.name,
            caregiverEmail: relationshipData.caregiver.email,
            timestamp: new Date().toISOString(),
            revokedAt: new Date().toISOString(),
          },
          env,
        );
      }

      return data({ status: "success" });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : (actionsT?.revokeError ?? "Unable to revoke access.");
      return data({ status: "error", error: message }, { status: 400 });
    }
  }

  if (intent === "respond-manage-request") {
    if (!isPatientRole(user.role)) {
      return data(
        {
          error:
            actionsT?.respondErrorRole ??
            "Only patients can resolve manage access requests.",
        },
        { status: 403 },
      );
    }
    const relationshipId = formData.get("relationshipId");
    const decision = formData.get("decision");
    if (
      typeof relationshipId !== "string" ||
      (decision !== "approve" && decision !== "deny")
    ) {
      return data(
        { error: actionsT?.invalidRequest ?? "Invalid request." },
        { status: 400 },
      );
    }
    try {
      if (decision === "approve") {
        await approveSupportManageAccess({
          patientId: user.id,
          relationshipId,
          actorId: user.id,
          env,
        });
      } else {
        await denySupportManageAccess({
          patientId: user.id,
          relationshipId,
          actorId: user.id,
          env,
        });
      }
      return data({ status: "success" });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : (actionsT?.respondErrorGeneric ??
            "Unable to update this access request.");
      return data({ status: "error", error: message }, { status: 400 });
    }
  }

  if (intent === "resend-invitation") {
    if (!isPatientRole(user.role)) {
      return data(
        {
          error:
            actionsT?.resendErrorRole ??
            "Only patients can resend invitations.",
        },
        { status: 403 },
      );
    }
    const relationshipId = formData.get("relationshipId");
    if (typeof relationshipId !== "string") {
      return data(
        { error: actionsT?.invalidRequest ?? "Invalid request." },
        { status: 400 },
      );
    }
    try {
      await resendInvitation({
        relationshipId,
        patientId: user.id,
      });

      // Send notification email
      const relationshipData = await getRelationship(relationshipId);
      if (relationshipData) {
        await notifyInvitationResent(
          {
            relationshipId,
            patientId: user.id,
            patientName: user.name || "Patient",
            patientEmail: user.email,
            caregiverId: relationshipData.caregiverId,
            caregiverName: relationshipData.caregiver.name,
            caregiverEmail: relationshipData.caregiver.email,
            timestamp: new Date().toISOString(),
            relationship: relationshipData.relationship || undefined,
            invitationExpiresAt:
              relationshipData.invitationExpiresAt?.toISOString(),
          },
          env,
        );
      }

      return data({ status: "success" });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : (actionsT?.resendErrorGeneric ?? "Unable to resend invitation.");
      return data({ status: "error", error: message }, { status: 400 });
    }
  }

  return data(
    {
      error: actionsT?.unsupportedAction ?? "Unsupported action.",
    },
    { status: 400 },
  );
}

export default function CaregiversRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const {
    caregivers,
    patient,
    manageRequests,
    auditEntries,
    auditResourceTypes,
  } = loaderData;
  const t = useCaregiverTranslations();
  const inviteFetcher = useFetcher<{
    status?: "success" | "error";
    error?: string;
  }>();
  const revokeFetcher = useFetcher<{
    status?: "success" | "error";
    error?: string;
  }>();
  const manageRequestFetcher = useFetcher<{
    status?: "success" | "error";
    error?: string;
  }>();
  const accessFetcher = useFetcher<{
    status?: "success" | "error";
    error?: string;
  }>();
  const resendFetcher = useFetcher<{
    status?: "success" | "error";
    error?: string;
  }>();
  const revalidator = useRevalidator();
  const inviteFormRef = useRef<HTMLFormElement>(null);
  const [liveMessage, setLiveMessage] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const emailInputId = useId();
  const relationshipInputId = useId();
  const pendingRequestCountRef = useRef(0);

  const handleInviteSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const formData = new FormData(e.currentTarget);
    const email = formData.get("email");

    if (typeof email === "string") {
      const trimmedEmail = email.trim().toLowerCase();
      const existingCaregiver = caregivers.find(
        (c) =>
          c.caregiver.email.toLowerCase() === trimmedEmail &&
          (c.status === "pending" || c.status === "accepted"),
      );

      if (existingCaregiver) {
        e.preventDefault();
        const message =
          existingCaregiver.status === "pending"
            ? "This person already has a pending invitation."
            : "This person is already part of your support team.";
        setEmailError(message);
        toast.error(message);
        return;
      }
    }

    setEmailError(null);
  };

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
    t.toasts.inviteSent,
    revalidator.revalidate,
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
    revokeFetcher.data,
    revokeFetcher.state,
    t.toasts.accessRevoked,
    revalidator.revalidate,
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
    t.toasts.permissionsUpdated,
    revalidator.revalidate,
  ]);

  useEffect(() => {
    if (manageRequestFetcher.state !== "idle" || !manageRequestFetcher.data) {
      return;
    }
    if (manageRequestFetcher.data.status === "success") {
      toast.success("Access request updated.");
      revalidator.revalidate();
      setLiveMessage("Access request updated.");
    } else if (manageRequestFetcher.data.error) {
      toast.error(manageRequestFetcher.data.error);
      setLiveMessage(manageRequestFetcher.data.error);
    }
  }, [
    manageRequestFetcher.data,
    manageRequestFetcher.state,
    revalidator.revalidate,
  ]);

  useEffect(() => {
    if (resendFetcher.state !== "idle" || !resendFetcher.data) return;
    if (resendFetcher.data.status === "success") {
      toast.success("Invitation resent successfully");
      revalidator.revalidate();
      setLiveMessage("Invitation resent successfully");
    } else if (resendFetcher.data.error) {
      toast.error(resendFetcher.data.error);
      setLiveMessage(resendFetcher.data.error);
    }
  }, [resendFetcher.data, resendFetcher.state, revalidator.revalidate]);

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
        invitationExpiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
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
  const pendingManageRequests = manageRequests.filter(
    (request) => request.status === "pending",
  );

  useEffect(() => {
    if (pendingManageRequests.length > pendingRequestCountRef.current) {
      toast.message("Manage access request received", {
        description: "Review and respond below.",
      });
      setLiveMessage("New manage access request received.");
    }
    pendingRequestCountRef.current = pendingManageRequests.length;
  }, [pendingManageRequests.length]);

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
              onSubmit={handleInviteSubmit}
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
                  aria-invalid={emailError ? "true" : "false"}
                  aria-describedby={
                    emailError ? `${emailInputId}-error` : undefined
                  }
                  onChange={() => setEmailError(null)}
                />
                {emailError && (
                  <p
                    id={`${emailInputId}-error`}
                    className="text-destructive text-sm"
                  >
                    {emailError}
                  </p>
                )}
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

          <ManageRequestsCard
            requests={pendingManageRequests}
            requestFetcher={manageRequestFetcher}
          />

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
                    resendFetcher={resendFetcher}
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
                    resendFetcher={resendFetcher}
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
                    resendFetcher={resendFetcher}
                  />
                ))}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>

      {/* Recent Activity from Support Team */}
      {auditEntries.length > 0 && (
        <RecentActivity
          entries={auditEntries}
          resourceTypes={auditResourceTypes}
          title="Support team activity"
          emptyMessage="Your support team hasn't accessed your workspace yet."
          initialLimit={5}
        />
      )}
    </div>
  );
}

function ManageRequestsCard({
  requests,
  requestFetcher,
}: {
  requests: ManageAccessRequest[];
  requestFetcher: ReturnType<typeof useFetcher>;
}) {
  if (requests.length === 0) {
    return null;
  }

  const currentRelationshipId =
    requestFetcher.formData?.get("relationshipId") ?? null;
  const currentDecision = requestFetcher.formData?.get("decision");

  return (
    <Card className="border-border/70 bg-background">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="flex items-center gap-2 text-lg">
          <ShieldIcon className="size-5 text-primary" aria-hidden />
          Manage access requests
          <Badge variant="secondary">{requests.length}</Badge>
        </CardTitle>
        <p className="text-muted-foreground text-sm">
          Caregivers can request manage-level permissions from the Support
          workspace. Approve or deny those requests below.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {requests.map((request) => {
          const isCurrent = currentRelationshipId === request.relationshipId;
          const isGranting = isCurrent && currentDecision === "approve";
          const isDenying = isCurrent && currentDecision === "deny";
          return (
            <div
              key={request.id}
              className="rounded-lg border border-border/60 bg-muted/20 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm">
                    {request.caregiverName ?? "Caregiver"}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {request.caregiverEmail ?? "Email pending"}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    Requested {formatRelative(request.requestedAt)}
                  </p>
                </div>
                <Badge variant="secondary">Pending review</Badge>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <requestFetcher.Form method="post">
                  <input
                    type="hidden"
                    name="_intent"
                    value="respond-manage-request"
                  />
                  <input
                    type="hidden"
                    name="relationshipId"
                    value={request.relationshipId}
                  />
                  <input type="hidden" name="decision" value="approve" />
                  <Button
                    type="submit"
                    size="sm"
                    loading={isGranting}
                    disabled={isGranting}
                  >
                    Grant manage access
                  </Button>
                </requestFetcher.Form>
                <requestFetcher.Form method="post">
                  <input
                    type="hidden"
                    name="_intent"
                    value="respond-manage-request"
                  />
                  <input
                    type="hidden"
                    name="relationshipId"
                    value={request.relationshipId}
                  />
                  <input type="hidden" name="decision" value="deny" />
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    loading={isDenying}
                    disabled={isDenying}
                  >
                    Deny request
                  </Button>
                </requestFetcher.Form>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function getInvitationExpirationStatus(
  expiresAt: Date | null,
  status: string,
): "expired" | "expiring-soon" | "active" | null {
  if (!expiresAt || status !== "pending") return null;

  const now = new Date();
  const daysUntilExpiry = differenceInDays(expiresAt, now);

  if (daysUntilExpiry < 0) return "expired";
  if (daysUntilExpiry <= 3) return "expiring-soon";
  return "active";
}

function PermissionItem({
  icon,
  label,
  description,
  disabled = false,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  disabled?: boolean;
}) {
  return (
    <div
      className={`flex items-start gap-3 ${disabled ? "opacity-60" : "opacity-100"}`}
    >
      <div className="mt-0.5">{icon}</div>
      <div className="flex-1">
        <p className="font-medium text-foreground text-sm">{label}</p>
        <p className="text-muted-foreground text-xs">{description}</p>
      </div>
    </div>
  );
}

function CaregiverCard({
  caregiver,
  fetcher,
  accessFetcher,
  resendFetcher,
  isOptimistic = false,
}: {
  caregiver: CaregiverRelationshipWithUsers;
  fetcher: ReturnType<typeof useFetcher>;
  accessFetcher: ReturnType<typeof useFetcher>;
  resendFetcher: ReturnType<typeof useFetcher>;
  isOptimistic?: boolean;
}) {
  const t = useCaregiverTranslations();
  const isRevoking = fetcher.formData?.get("relationshipId") === caregiver.id;
  const isResending =
    resendFetcher.formData?.get("relationshipId") === caregiver.id;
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

  const expirationStatus = getInvitationExpirationStatus(
    caregiver.invitationExpiresAt,
    caregiver.status,
  );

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
        <div className="flex flex-wrap items-center gap-2">
          {caregiver.status !== "revoked" && !isOptimistic && (
            <Badge variant={canEdit ? "default" : "secondary"}>
              {getCaregiverPermissionConfig(effectiveAccessLevel).label}
            </Badge>
          )}
          <StatusBadge status={caregiver.status} pulse={isOptimistic}>
            {t.card.status[caregiver.status] ?? caregiver.status}
          </StatusBadge>
        </div>
      </div>
      {expirationStatus === "expired" && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-destructive/60 bg-destructive/10 px-3 py-2">
          <AlertTriangleIcon className="size-4 text-destructive" />
          <p className="font-medium text-destructive text-sm">
            Invitation expired{" "}
            {caregiver.invitationExpiresAt &&
              formatRelative(caregiver.invitationExpiresAt.toISOString())}
          </p>
        </div>
      )}
      {expirationStatus === "expiring-soon" && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-500/60 bg-amber-50 px-3 py-2 dark:bg-amber-950/30">
          <AlertTriangleIcon className="size-4 text-amber-600 dark:text-amber-500" />
          <p className="font-medium text-amber-800 text-sm dark:text-amber-200">
            Invitation expires{" "}
            {caregiver.invitationExpiresAt &&
              formatRelative(caregiver.invitationExpiresAt.toISOString())}
          </p>
        </div>
      )}
      {caregiver.status !== "revoked" && !isOptimistic ? (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-border/60 bg-background px-3 py-2">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-foreground text-sm">
                {canEdit
                  ? t.card.access.canEditTitle
                  : t.card.access.viewOnlyTitle}
              </p>
              <Sheet>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto p-0.5 hover:bg-transparent"
                  >
                    <InfoIcon className="size-4 text-muted-foreground hover:text-foreground" />
                    <span className="sr-only">View detailed permissions</span>
                  </Button>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader>
                    <SheetTitle>Permission Details</SheetTitle>
                    <SheetDescription>
                      {caregiver.caregiver.name} has{" "}
                      <strong>
                        {
                          getCaregiverPermissionConfig(effectiveAccessLevel)
                            .label
                        }
                      </strong>{" "}
                      permissions
                    </SheetDescription>
                  </SheetHeader>
                  <div className="mt-6 space-y-6">
                    <div>
                      <h4 className="mb-3 font-semibold text-sm">
                        What they can do:
                      </h4>
                      <div className="space-y-3">
                        <PermissionItem
                          icon={
                            canEdit ? (
                              <CheckCircleIcon className="size-5 text-green-600" />
                            ) : (
                              <CheckCircleIcon className="size-5 text-green-600" />
                            )
                          }
                          label="View documents"
                          description="Can see all uploaded medical documents"
                        />
                        <PermissionItem
                          icon={
                            canEdit ? (
                              <CheckCircleIcon className="size-5 text-green-600" />
                            ) : (
                              <XCircleIcon className="size-5 text-muted-foreground" />
                            )
                          }
                          label="Upload documents"
                          description="Can upload new documents to your record"
                          disabled={!canEdit}
                        />
                        <PermissionItem
                          icon={
                            canEdit ? (
                              <CheckCircleIcon className="size-5 text-green-600" />
                            ) : (
                              <CheckCircleIcon className="size-5 text-green-600" />
                            )
                          }
                          label="Read messages"
                          description="Can view message threads"
                        />
                        <PermissionItem
                          icon={
                            canEdit ? (
                              <CheckCircleIcon className="size-5 text-green-600" />
                            ) : (
                              <XCircleIcon className="size-5 text-muted-foreground" />
                            )
                          }
                          label="Send messages"
                          description="Can send messages to you and your team"
                          disabled={!canEdit}
                        />
                        <PermissionItem
                          icon={
                            canEdit ? (
                              <CheckCircleIcon className="size-5 text-green-600" />
                            ) : (
                              <CheckCircleIcon className="size-5 text-green-600" />
                            )
                          }
                          label="View tasks"
                          description="Can see your to-do list and tasks"
                        />
                        <PermissionItem
                          icon={
                            canEdit ? (
                              <CheckCircleIcon className="size-5 text-green-600" />
                            ) : (
                              <XCircleIcon className="size-5 text-muted-foreground" />
                            )
                          }
                          label="Manage tasks"
                          description="Can create, edit, and complete tasks"
                          disabled={!canEdit}
                        />
                      </div>
                    </div>
                  </div>
                  <SheetFooter className="mt-6">
                    <SheetClose asChild>
                      <Button variant="outline">Close</Button>
                    </SheetClose>
                  </SheetFooter>
                </SheetContent>
              </Sheet>
            </div>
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
          {caregiver.status === "pending" && (
            <resendFetcher.Form method="post">
              <input type="hidden" name="_intent" value="resend-invitation" />
              <input type="hidden" name="relationshipId" value={caregiver.id} />
              <Button
                variant="default"
                size="sm"
                type="submit"
                loading={isResending}
                disabled={isResending}
              >
                Resend Invitation
              </Button>
            </resendFetcher.Form>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" disabled={isRevoking}>
                {caregiver.status === "pending"
                  ? "Cancel Invitation"
                  : t.card.revokeButton}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {caregiver.status === "pending"
                    ? "Cancel invitation?"
                    : "Revoke access?"}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {caregiver.status === "pending" ? (
                    <>
                      Are you sure you want to cancel the invitation for{" "}
                      <strong>{caregiver.caregiver.name}</strong>? They will no
                      longer be able to accept this invitation.
                    </>
                  ) : (
                    <>
                      Are you sure you want to revoke access for{" "}
                      <strong>{caregiver.caregiver.name}</strong>? They will
                      immediately lose access to your health information.
                    </>
                  )}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>
                  Keep{" "}
                  {caregiver.status === "pending" ? "Invitation" : "Access"}
                </AlertDialogCancel>
                <AlertDialogAction asChild>
                  <fetcher.Form method="post">
                    <input type="hidden" name="_intent" value="revoke-access" />
                    <input
                      type="hidden"
                      name="relationshipId"
                      value={caregiver.id}
                    />
                    <Button
                      variant="destructive"
                      size="sm"
                      type="submit"
                      loading={isRevoking}
                    >
                      {caregiver.status === "pending"
                        ? "Yes, Cancel Invitation"
                        : "Yes, Revoke Access"}
                    </Button>
                  </fetcher.Form>
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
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
