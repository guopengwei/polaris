import {
  ChevronDown,
  ChevronRight,
  UserCheckIcon,
  UsersIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import { data, useFetcher, useRevalidator } from "react-router";
import { toast } from "sonner";
import { PageHeader } from "~/components/layout/page-header";
import { ActiveCaregiverCard } from "~/components/patient/caregivers/active-caregiver-card";
import { CaregiverActivityLog } from "~/components/patient/caregivers/caregiver-activity-log";
import { CaregiverInviteForm } from "~/components/patient/caregivers/caregiver-invite-form";
import { PendingInvitationCard } from "~/components/patient/caregivers/pending-invitation-card";
import { PermissionRequestCard } from "~/components/patient/caregivers/permission-request-card";
import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { Button } from "~/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import { isPatientRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguage } from "~/lib/i18n/effective-language.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { patientRoutes } from "~/lib/routes";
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

const CAREGIVERS_ROUTE = patientRoutes.caregivers();
export const meta: MetaFunction<typeof loader> = ({ data, matches }) => {
  const fallbackTitle =
    getMetaDictionary(matches)?.dashboard?.caregivers?.metaTitle;
  return pageTitle(data?.metaTitle ?? fallbackTitle);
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

  const translations = useTranslations();
  const t = translations.dashboard.caregivers;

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

  const [liveMessage, setLiveMessage] = useState<string | null>(null);
  const [isInviteOpen, setIsInviteOpen] = useState(caregivers.length === 0);
  const pendingRequestCountRef = useRef(0);

  const inviteLastData = useRef(inviteFetcher.data);
  const revokeLastData = useRef(revokeFetcher.data);
  const accessLastData = useRef(accessFetcher.data);
  const manageRequestLastData = useRef(manageRequestFetcher.data);
  const resendLastData = useRef(resendFetcher.data);

  useEffect(() => {
    if (inviteFetcher.state !== "idle" || !inviteFetcher.data) return;
    if (inviteFetcher.data === inviteLastData.current) return;
    inviteLastData.current = inviteFetcher.data;

    if (inviteFetcher.data.status === "success") {
      toast.success(t.toasts.inviteSent);
      revalidator.revalidate();
      setLiveMessage(t.toasts.inviteSent);
      setIsInviteOpen(false);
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
        permissionRole: "view" as const,
        manageConfirmationState: "not-required" as const,
        manageConfirmedAt: null,
        manageConfirmedBy: null,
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
    <div className="flex flex-col gap-8 pb-10">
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

      <div className="space-y-8">
        {/* Invite Section */}
        <section className="space-y-4">
          <Collapsible open={isInviteOpen} onOpenChange={setIsInviteOpen}>
            <CollapsibleTrigger asChild>
              <Button
                variant="ghost"
                className="flex w-full items-center justify-between p-2 hover:bg-muted/50"
              >
                <span className="flex items-center gap-2 font-semibold text-lg">
                  {t.invite.title}
                </span>
                {isInviteOpen ? (
                  <ChevronDown className="size-4" />
                ) : (
                  <ChevronRight className="size-4" />
                )}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-4">
              <div className="max-w-xl">
                <CaregiverInviteForm
                  fetcher={inviteFetcher}
                  existingCaregivers={caregivers}
                />
              </div>
            </CollapsibleContent>
          </Collapsible>
        </section>

        {/* Pending Requests */}
        {pendingManageRequests.length > 0 && (
          <section className="space-y-4">
            <PermissionRequestCard
              requests={pendingManageRequests}
              fetcher={manageRequestFetcher}
            />
          </section>
        )}

        {/* Active Members */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 px-2">
            <UserCheckIcon className="size-5 text-primary" aria-hidden />
            <h2 className="font-semibold text-lg">
              {t.active.title.replace("{count}", String(activeMembers.length))}
            </h2>
          </div>
          {activeMembers.length === 0 ? (
            <WorkspaceActionCard
              title={t.empty.title}
              description={t.empty.description}
              className="border-dashed bg-muted/10"
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {activeMembers.map((member) => (
                <ActiveCaregiverCard
                  key={member.id}
                  member={member}
                  accessFetcher={accessFetcher}
                  revokeFetcher={revokeFetcher}
                />
              ))}
            </div>
          )}
        </section>

        {/* Pending Invitations */}
        {allPendingInvites.length > 0 && (
          <section className="space-y-4">
            <h2 className="px-2 font-semibold text-lg">
              {t.pending.title.replace(
                "{count}",
                String(allPendingInvites.length),
              )}
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {allPendingInvites.map((member) => (
                <PendingInvitationCard
                  key={member.id}
                  member={member}
                  resendFetcher={resendFetcher}
                  revokeFetcher={revokeFetcher}
                  isOptimistic={member.id.startsWith("temp-")}
                />
              ))}
            </div>
          </section>
        )}

        {/* Revoked Access */}
        {revokedMembers.length > 0 && (
          <section className="space-y-4">
            <h2 className="px-2 font-semibold text-lg text-muted-foreground">
              {t.revoked.title.replace(
                "{count}",
                String(revokedMembers.length),
              )}
            </h2>
            <div className="grid gap-4 opacity-75 md:grid-cols-2">
              {revokedMembers.map((member) => (
                <ActiveCaregiverCard
                  key={member.id}
                  member={member}
                  accessFetcher={accessFetcher}
                  revokeFetcher={revokeFetcher}
                />
              ))}
            </div>
          </section>
        )}

        {/* Activity Log */}
        {auditEntries.length > 0 && (
          <section className="space-y-4 border-border/50 border-t pt-4">
            <CaregiverActivityLog
              entries={auditEntries}
              resourceTypes={auditResourceTypes}
            />
          </section>
        )}
      </div>
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";

function isCaregiverAccessLevel(
  value: FormDataEntryValue | null,
): value is CaregiverAccessLevel {
  return value === "view" || value === "edit";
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
