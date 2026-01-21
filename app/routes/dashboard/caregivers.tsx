import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  InfoIcon,
  MailPlusIcon,
  ShieldAlertIcon,
  ShieldIcon,
  UserCheckIcon,
  UsersIcon,
  UserXIcon,
} from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import { data, useFetcher, useRevalidator } from "react-router";
import { toast } from "sonner";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { resolveEffectiveAiLanguage } from "~/lib/i18n/effective-language.server";
import { formatTranslation } from "~/lib/i18n/format";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";

function useSupportTeamTranslations() {
  const translations = useTranslations().dashboard.caregivers;
  if (!translations) {
    throw new Error("Missing dashboard.caregivers translations");
  }
  return translations;
}

import { PageHeader } from "~/components/layout/page-header";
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
import { isPatientRole } from "~/lib/constants/roles";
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
export const meta: MetaFunction<typeof loader> = ({ data, matches }) => {
  const fallbackTitle =
    getMetaDictionary(matches).dashboard.caregivers.metaTitle;
  return [{ title: data?.metaTitle ?? fallbackTitle }];
};

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.caregivers.breadcrumb"),
    to: CAREGIVERS_ROUTE,
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(uiLanguage);

  // Only patients can manage their caregivers via this route
  if (!isPatientRole(user.role)) {
    throw new Response(uiCopy.notFound.pageNotFoundDetail, {
      status: 404,
      statusText: uiCopy.errors.boundary.notFoundTitle,
    });
  }

  const [caregivers, manageRequests, auditEntries, auditResourceTypes] =
    await Promise.all([
      getPatientCaregivers(user.id),
      getManageAccessRequests(user.id),
      getPatientAuditEntries(
        user.id,
        { limit: 20 },
        { descriptionCopy: uiCopy.common.auditLog.descriptions },
      ),
      getPatientAuditResourceTypes(user.id),
    ]);

  const language = await resolveEffectiveAiLanguage({ request, user });
  const t = getMergedDictionary(language).dashboard.caregivers;
  const metaTitle = t.metaTitle;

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
  const { user } = await requireUser(request);
  const env = context.cloudflare?.env;

  const formData = await request.formData();
  const intent = formData.get("_intent");
  const language = await resolveEffectiveAiLanguage({ request, user });
  const uiCopy = getMergedDictionary(language);
  const t = uiCopy.dashboard.caregivers;
  const actionsT = t.actions;

  if (intent === "invite-caregiver") {
    if (!isPatientRole(user.role)) {
      return data(
        {
          error: actionsT.inviteErrorRole,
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
      return data({ error: actionsT.emailRequired }, { status: 400 });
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
          error: actionsT.maxInvitesError,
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
            patientName: user.name || t.patientNameFallback,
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
      const message = resolveCaregiverServiceError(
        error,
        uiCopy,
        actionsT.inviteErrorGeneric,
      );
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
      return data({ error: actionsT.invalidRequest }, { status: 400 });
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
            patientName: user.name || t.patientNameFallback,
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
      const message = resolveCaregiverServiceError(
        error,
        uiCopy,
        actionsT.updateError,
      );
      return data({ status: "error", error: message }, { status: 400 });
    }
  }

  if (intent === "revoke-access") {
    const relationshipId = formData.get("relationshipId");
    if (typeof relationshipId !== "string") {
      return data({ error: actionsT.invalidRequest }, { status: 400 });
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
            patientName: user.name || t.patientNameFallback,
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
      const message = resolveCaregiverServiceError(
        error,
        uiCopy,
        actionsT.revokeError,
      );
      return data({ status: "error", error: message }, { status: 400 });
    }
  }

  if (intent === "respond-manage-request") {
    if (!isPatientRole(user.role)) {
      return data(
        {
          error: actionsT.respondErrorRole,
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
      return data({ error: actionsT.invalidRequest }, { status: 400 });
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
      const message = resolveCaregiverServiceError(
        error,
        uiCopy,
        actionsT.respondErrorGeneric,
      );
      return data({ status: "error", error: message }, { status: 400 });
    }
  }

  if (intent === "resend-invitation") {
    if (!isPatientRole(user.role)) {
      return data(
        {
          error: actionsT.resendErrorRole,
        },
        { status: 403 },
      );
    }
    const relationshipId = formData.get("relationshipId");
    if (typeof relationshipId !== "string") {
      return data({ error: actionsT.invalidRequest }, { status: 400 });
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
            patientName: user.name || t.patientNameFallback,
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
      const message = resolveCaregiverServiceError(
        error,
        uiCopy,
        actionsT.resendErrorGeneric,
      );
      return data({ status: "error", error: message }, { status: 400 });
    }
  }

  return data(
    {
      error: actionsT.unsupportedAction,
    },
    { status: 400 },
  );
}

function resolveCaregiverServiceError(
  error: unknown,
  uiCopy: ReturnType<typeof getMergedDictionary>,
  fallback: string,
) {
  if (!(error instanceof Error)) return fallback;
  const t = uiCopy.dashboard.caregivers;

  if (error.message === "email-required") {
    return t.actions.emailRequired;
  }

  if (error.message === "already-invited") {
    return t.invite.validation.alreadyInvited;
  }

  if (
    error.message === "invitation-not-found" ||
    error.message === "invitation-not-pending" ||
    error.message === "relationship-not-found" ||
    error.message === "already-revoked"
  ) {
    return t.actions.invalidRequest;
  }

  if (error.message === "forbidden") {
    return uiCopy.common.messages.forbidden;
  }

  return fallback;
}

export default function SupportTeamRoute({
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
  const t = useSupportTeamTranslations();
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

  const inviteLastData = useRef(inviteFetcher.data);
  const revokeLastData = useRef(revokeFetcher.data);
  const accessLastData = useRef(accessFetcher.data);
  const manageRequestLastData = useRef(manageRequestFetcher.data);
  const resendLastData = useRef(resendFetcher.data);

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
            ? t.invite.validation.alreadyInvited
            : t.invite.validation.alreadyMember;
        setEmailError(message);
        toast.error(message);
        return;
      }
    }

    setEmailError(null);
  };

  useEffect(() => {
    if (inviteFetcher.state !== "idle" || !inviteFetcher.data) return;
    if (inviteFetcher.data === inviteLastData.current) return;
    inviteLastData.current = inviteFetcher.data;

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
    revalidator,
  ]);

  useEffect(() => {
    if (revokeFetcher.state !== "idle" || !revokeFetcher.data) return;
    if (revokeFetcher.data === revokeLastData.current) return;
    revokeLastData.current = revokeFetcher.data;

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
    revalidator,
  ]);

  useEffect(() => {
    if (accessFetcher.state !== "idle" || !accessFetcher.data) return;
    if (accessFetcher.data === accessLastData.current) return;
    accessLastData.current = accessFetcher.data;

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
    revalidator,
  ]);

  useEffect(() => {
    if (manageRequestFetcher.state !== "idle" || !manageRequestFetcher.data) {
      return;
    }
    if (manageRequestFetcher.data === manageRequestLastData.current) return;
    manageRequestLastData.current = manageRequestFetcher.data;

    if (manageRequestFetcher.data.status === "success") {
      toast.success(t.actions.successRequestUpdated);
      revalidator.revalidate();
      setLiveMessage(t.actions.successRequestUpdated);
    } else if (manageRequestFetcher.data.error) {
      toast.error(manageRequestFetcher.data.error);
      setLiveMessage(manageRequestFetcher.data.error);
    }
  }, [
    manageRequestFetcher.data,
    manageRequestFetcher.state,
    revalidator,
    t.actions.successRequestUpdated,
  ]);

  useEffect(() => {
    if (resendFetcher.state !== "idle" || !resendFetcher.data) return;
    if (resendFetcher.data === resendLastData.current) return;
    resendLastData.current = resendFetcher.data;

    if (resendFetcher.data.status === "success") {
      toast.success(t.actions.successResend);
      revalidator.revalidate();
      setLiveMessage(t.actions.successResend);
    } else if (resendFetcher.data.error) {
      toast.error(resendFetcher.data.error);
      setLiveMessage(resendFetcher.data.error);
    }
  }, [
    resendFetcher.data,
    resendFetcher.state,
    revalidator,
    t.actions.successResend,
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
  const activeMembers = caregivers.filter((c) => c.status === "accepted");
  const revokedMembers = caregivers.filter((c) => c.status === "revoked");
  const pendingManageRequests = manageRequests.filter(
    (request) => request.status === "pending",
  );

  useEffect(() => {
    if (pendingManageRequests.length > pendingRequestCountRef.current) {
      toast.message(t.actions.newRequestToast, {
        description: t.actions.newRequestDesc,
      });
      setLiveMessage(t.actions.newRequestToast);
    }
    pendingRequestCountRef.current = pendingManageRequests.length;
  }, [
    pendingManageRequests.length,
    t.actions.newRequestToast,
    t.actions.newRequestDesc,
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div aria-live="assertive" className="sr-only">
        {liveMessage}
      </div>

      <PageHeader
        size="lg"
        title={
          <span className="inline-flex items-center gap-2">
            <UsersIcon className="size-5 text-primary" aria-hidden />
            {t.pageTitle}
          </span>
        }
        description={t.pageDescriptionTemplate.replace(
          "{name}",
          patient.name ?? "",
        )}
      />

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
          {activeMembers.length === 0 &&
          pendingInvites.length === 0 &&
          revokedMembers.length === 0 ? (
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

          {/* Active Members */}
          {activeMembers.length > 0 ? (
            <Card className="border-border/70 bg-background">
              <CardHeader className="flex flex-col gap-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <UserCheckIcon className="size-5 text-primary" aria-hidden />
                  {t.active.title.replace(
                    "{count}",
                    String(activeMembers.length),
                  )}
                </CardTitle>
                <p className="text-muted-foreground text-sm">
                  {t.active.description}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {activeMembers.map((member) => (
                  <SupportMemberCard
                    key={member.id}
                    member={member}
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
                {allPendingInvites.map((member) => (
                  <SupportMemberCard
                    key={member.id}
                    member={member}
                    fetcher={revokeFetcher}
                    accessFetcher={accessFetcher}
                    resendFetcher={resendFetcher}
                    isOptimistic={member.id.startsWith("temp-")}
                  />
                ))}
              </CardContent>
            </Card>
          ) : null}

          {/* Revoked Access */}
          {revokedMembers.length > 0 ? (
            <Card className="border-border/70 bg-muted/10">
              <CardHeader className="flex flex-col gap-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <UserXIcon
                    className="size-5 text-muted-foreground"
                    aria-hidden
                  />
                  {t.revoked.title.replace(
                    "{count}",
                    String(revokedMembers.length),
                  )}
                </CardTitle>
                <p className="text-muted-foreground text-sm">
                  {t.revoked.description}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {revokedMembers.map((member) => (
                  <SupportMemberCard
                    key={member.id}
                    member={member}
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

      {/* Recent Activity from Caregivers */}
      {auditEntries.length > 0 && (
        <RecentActivity
          entries={auditEntries}
          resourceTypes={auditResourceTypes}
          title={t.activity.title}
          emptyMessage={t.activity.emptyMessage}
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
  const t = useSupportTeamTranslations();
  const manageT = t.manageRequests;
  const formatRelative = useRelativeTimeLabel(t.card.pending);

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
          {manageT.title}
          <Badge variant="secondary">{requests.length}</Badge>
        </CardTitle>
        <p className="text-muted-foreground text-sm">{manageT.description}</p>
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
                    {request.caregiverName ?? manageT.caregiverNameFallback}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {request.caregiverEmail ?? manageT.emailPending}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {formatTranslation(manageT.requestedTemplate, {
                      time: formatRelative(request.requestedAt),
                    })}
                  </p>
                </div>
                <Badge variant="secondary">{manageT.pendingReview}</Badge>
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
                    {manageT.actions.grant}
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
                    {manageT.actions.deny}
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

  const msUntilExpiry = expiresAt.getTime() - Date.now();
  if (msUntilExpiry <= 0) return "expired";
  if (msUntilExpiry <= 3 * 24 * 60 * 60 * 1000) return "expiring-soon";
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

function SupportMemberCard({
  member,
  fetcher,
  accessFetcher,
  resendFetcher,
  isOptimistic = false,
}: {
  member: CaregiverRelationshipWithUsers;
  fetcher: ReturnType<typeof useFetcher>;
  accessFetcher: ReturnType<typeof useFetcher>;
  resendFetcher: ReturnType<typeof useFetcher>;
  isOptimistic?: boolean;
}) {
  const t = useSupportTeamTranslations();
  const commonT = useTranslations().common;
  const formatRelative = useRelativeTimeLabel(t.card.pending);
  const isRevoking = fetcher.formData?.get("relationshipId") === member.id;
  const isResending =
    resendFetcher.formData?.get("relationshipId") === member.id;
  const accessForm = accessFetcher.formData;
  const isUpdatingAccess = accessForm?.get("relationshipId") === member.id;
  const requestedAccess = isUpdatingAccess
    ? accessForm?.get("accessLevel")
    : null;
  const effectiveAccessLevel =
    isUpdatingAccess && isCaregiverAccessLevel(requestedAccess)
      ? requestedAccess
      : member.accessLevel;
  const canEdit = effectiveAccessLevel === "edit";
  const accessLabel = canEdit
    ? t.card.permissionsSheet.levels.manage
    : t.card.permissionsSheet.levels.view;
  const memberDisplayName = member.caregiver.name ?? member.caregiver.email;

  const expirationStatus = getInvitationExpirationStatus(
    member.invitationExpiresAt,
    member.status,
  );

  const handleAccessToggle = (nextLevel: CaregiverAccessLevel) => {
    if (!isUpdatingAccess && nextLevel === member.accessLevel) {
      return;
    }

    accessFetcher.submit(
      {
        _intent: "update-access-level",
        relationshipId: member.id,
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
            {member.caregiver.name}
          </p>
          <p className="text-muted-foreground text-xs">
            {member.caregiver.email}
          </p>
          {member.relationship ? (
            <p className="text-muted-foreground text-xs italic">
              {member.relationship}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {member.status !== "revoked" && !isOptimistic && (
            <Badge variant={canEdit ? "default" : "secondary"}>
              {accessLabel}
            </Badge>
          )}
          <StatusBadge status={member.status} pulse={isOptimistic}>
            {t.card.status[member.status] ?? member.status}
          </StatusBadge>
        </div>
      </div>
      {expirationStatus === "expired" && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-destructive/60 bg-destructive/10 px-3 py-2">
          <AlertTriangleIcon className="size-4 text-destructive" />
          <p className="font-medium text-destructive text-sm">
            {formatTranslation(t.card.invitationExpiry.expiredTemplate, {
              time: member.invitationExpiresAt
                ? formatRelative(member.invitationExpiresAt)
                : t.card.pending,
            })}
          </p>
        </div>
      )}
      {expirationStatus === "expiring-soon" && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-500/60 bg-amber-50 px-3 py-2 dark:bg-amber-950/30">
          <AlertTriangleIcon className="size-4 text-amber-600 dark:text-amber-500" />
          <p className="font-medium text-amber-800 text-sm dark:text-amber-200">
            {formatTranslation(t.card.invitationExpiry.expiresTemplate, {
              time: member.invitationExpiresAt
                ? formatRelative(member.invitationExpiresAt)
                : t.card.pending,
            })}
          </p>
        </div>
      )}
      {member.status !== "revoked" && !isOptimistic ? (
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
                    <span className="sr-only">
                      {t.card.permissionsSheet.viewDetailsAria}
                    </span>
                  </Button>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader>
                    <SheetTitle>{t.card.permissionsSheet.title}</SheetTitle>
                    <SheetDescription>
                      {formatTranslation(
                        t.card.permissionsSheet.descriptionTemplate,
                        {
                          name: memberDisplayName,
                          level: accessLabel,
                        },
                      )}
                    </SheetDescription>
                  </SheetHeader>
                  <div className="mt-6 space-y-6">
                    <div>
                      <h4 className="mb-3 font-semibold text-sm">
                        {t.card.permissionsSheet.whatTheyCanDo}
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
                          label={
                            t.card.permissionsSheet.items.viewDocuments.label
                          }
                          description={
                            t.card.permissionsSheet.items.viewDocuments
                              .description
                          }
                        />
                        <PermissionItem
                          icon={
                            canEdit ? (
                              <CheckCircleIcon className="size-5 text-green-600" />
                            ) : (
                              <ShieldAlertIcon className="size-5 text-muted-foreground" />
                            )
                          }
                          label={
                            t.card.permissionsSheet.items.uploadDocuments.label
                          }
                          description={
                            t.card.permissionsSheet.items.uploadDocuments
                              .description
                          }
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
                          label={
                            t.card.permissionsSheet.items.readMessages.label
                          }
                          description={
                            t.card.permissionsSheet.items.readMessages
                              .description
                          }
                        />
                        <PermissionItem
                          icon={
                            canEdit ? (
                              <CheckCircleIcon className="size-5 text-green-600" />
                            ) : (
                              <ShieldAlertIcon className="size-5 text-muted-foreground" />
                            )
                          }
                          label={
                            t.card.permissionsSheet.items.sendMessages.label
                          }
                          description={
                            t.card.permissionsSheet.items.sendMessages
                              .description
                          }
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
                          label={t.card.permissionsSheet.items.viewTasks.label}
                          description={
                            t.card.permissionsSheet.items.viewTasks.description
                          }
                        />
                        <PermissionItem
                          icon={
                            canEdit ? (
                              <CheckCircleIcon className="size-5 text-green-600" />
                            ) : (
                              <ShieldAlertIcon className="size-5 text-muted-foreground" />
                            )
                          }
                          label={
                            t.card.permissionsSheet.items.manageTasks.label
                          }
                          description={
                            t.card.permissionsSheet.items.manageTasks
                              .description
                          }
                          disabled={!canEdit}
                        />
                      </div>
                    </div>
                  </div>
                  <SheetFooter className="mt-6">
                    <SheetClose asChild>
                      <Button variant="outline">{commonT.actions.close}</Button>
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
                      member.caregiver.name ?? "",
                    )
                  : t.card.access.editToggleAriaEnable.replace(
                      "{name}",
                      member.caregiver.name ?? "",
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
            formatRelative(member.invitedAt),
          )}
        </span>
        {member.acceptedAt ? (
          <span>
            {t.card.meta.accepted.replace(
              "{time}",
              formatRelative(member.acceptedAt),
            )}
          </span>
        ) : null}
        {member.revokedAt ? (
          <span>
            {t.card.meta.revoked.replace(
              "{time}",
              formatRelative(member.revokedAt),
            )}
          </span>
        ) : null}
      </div>
      {member.status !== "revoked" && !isOptimistic ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {member.status === "pending" && (
            <resendFetcher.Form method="post">
              <input type="hidden" name="_intent" value="resend-invitation" />
              <input type="hidden" name="relationshipId" value={member.id} />
              <Button
                variant="default"
                size="sm"
                type="submit"
                loading={isResending}
                disabled={isResending}
              >
                {t.card.actions.resendInvitation}
              </Button>
            </resendFetcher.Form>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" disabled={isRevoking}>
                {member.status === "pending"
                  ? t.card.actions.cancelInvitation
                  : t.card.revokeButton}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {member.status === "pending"
                    ? t.card.dialogs.cancelInvitation.title
                    : t.card.dialogs.revokeAccess.title}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {member.status === "pending"
                    ? formatTranslation(
                        t.card.dialogs.cancelInvitation.descriptionTemplate,
                        { name: memberDisplayName },
                      )
                    : formatTranslation(
                        t.card.dialogs.revokeAccess.descriptionTemplate,
                        { name: memberDisplayName },
                      )}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>
                  {member.status === "pending"
                    ? t.card.dialogs.cancelInvitation.cancel
                    : t.card.dialogs.revokeAccess.cancel}
                </AlertDialogCancel>
                <AlertDialogAction asChild>
                  <fetcher.Form method="post">
                    <input type="hidden" name="_intent" value="revoke-access" />
                    <input
                      type="hidden"
                      name="relationshipId"
                      value={member.id}
                    />
                    <Button
                      variant="destructive"
                      size="sm"
                      type="submit"
                      loading={isRevoking}
                    >
                      {member.status === "pending"
                        ? t.card.dialogs.cancelInvitation.confirm
                        : t.card.dialogs.revokeAccess.confirm}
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

function useRelativeTimeLabel(fallback: string) {
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });

  return useCallback(
    (value: string | Date | number | null | undefined) => {
      if (!value) return fallback;

      const formatted = formatRelativeTime(value);
      if (!formatted) return fallback;
      if (typeof value === "string" && formatted === value) return fallback;
      return formatted;
    },
    [fallback, formatRelativeTime],
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";

function isCaregiverAccessLevel(
  value: FormDataEntryValue | null,
): value is CaregiverAccessLevel {
  return value === "view" || value === "edit";
}
