import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data } from "react-router";

import { isCaregiverRole, isPatientRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  acceptInvitation,
  getCaregiverPatients,
  getPatientCaregivers,
  inviteCaregiver,
  revokeAccess,
} from "~/lib/services/caregiver-access.server";
import { notifyPendingInvitation } from "~/lib/services/caregiver-notifications.server";
import { requireUser } from "~/middlewares/auth-guard";

/**
 * Caregiver API endpoints
 * - POST with action=invite: Invite a caregiver (patient only)
 * - POST with action=accept: Accept an invitation (caregiver only)
 * - POST with action=revoke: Revoke access (patient or caregiver)
 * - GET: List caregivers for patient or patients for caregiver
 */
export async function action({ request, context }: ActionFunctionArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const { actions: actionsT, apiErrors: errorsT } = uiCopy.dashboard.caregivers;

  const formData = await request.formData();
  const actionType = formData.get("action");

  if (actionType === "invite") {
    // Only patients can invite caregivers
    if (!isPatientRole(user.role)) {
      return data({ error: actionsT.inviteErrorRole }, { status: 403 });
    }

    const caregiverEmail = formData.get("caregiverEmail");
    const relationship = formData.get("relationship");

    if (typeof caregiverEmail !== "string") {
      return data({ error: actionsT.emailRequired }, { status: 400 });
    }

    try {
      const result = await inviteCaregiver({
        patientId: user.id,
        caregiverEmail,
        relationship:
          typeof relationship === "string" && relationship.trim()
            ? relationship.trim()
            : undefined,
        invitedBy: user.id,
      });

      const delivery = await notifyPendingInvitation(
        result.relationshipId,
        user.id,
        context.cloudflare?.env,
      );
      if (delivery === "failed")
        return data(
          { error: actionsT.inviteErrorGeneric, delivery },
          { status: 503 },
        );
      return data({
        success: true,
        delivery,
        relationshipId: result.relationshipId,
        isNewCaregiver: result.isNewCaregiver,
      });
    } catch (error) {
      const message = resolveCaregiverActionErrorMessage(
        error,
        uiCopy,
        actionsT.inviteErrorGeneric,
      );
      return data({ error: message }, { status: 400 });
    }
  }

  if (actionType === "accept") {
    // Only caregivers can accept invitations
    if (!isCaregiverRole(user.role)) {
      return data({ error: errorsT.acceptRoleRequired }, { status: 403 });
    }

    const relationshipId = formData.get("relationshipId");

    if (typeof relationshipId !== "string") {
      return data({ error: errorsT.relationshipIdRequired }, { status: 400 });
    }

    try {
      await acceptInvitation({
        relationshipId,
        caregiverId: user.id,
      });

      return data({ success: true });
    } catch (error) {
      const message = resolveCaregiverActionErrorMessage(
        error,
        uiCopy,
        errorsT.acceptFailed,
      );
      return data({ error: message }, { status: 400 });
    }
  }

  if (actionType === "revoke") {
    const relationshipId = formData.get("relationshipId");

    if (typeof relationshipId !== "string") {
      return data({ error: errorsT.relationshipIdRequired }, { status: 400 });
    }

    try {
      await revokeAccess({
        relationshipId,
        actorId: user.id,
      });

      return data({ success: true });
    } catch (error) {
      const message = resolveCaregiverActionErrorMessage(
        error,
        uiCopy,
        errorsT.revokeFailed,
      );
      return data({ error: message }, { status: 400 });
    }
  }

  return data({ error: uiCopy.common.messages.invalidAction }, { status: 400 });
}

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);

  if (isPatientRole(user.role)) {
    // Return list of caregivers for this patient
    const caregivers = await getPatientCaregivers(user.id);
    return data({ caregivers, patients: [] });
  }

  if (isCaregiverRole(user.role)) {
    // Return list of patients this caregiver has access to
    const patients = await getCaregiverPatients(user.id);
    return data({ caregivers: [], patients });
  }

  // Admins get an empty list for now
  return data({ caregivers: [], patients: [] });
}

function resolveCaregiverActionErrorMessage(
  error: unknown,
  uiCopy: ReturnType<typeof getMergedDictionary>,
  fallback: string,
) {
  if (!(error instanceof Error)) return fallback;

  if (error.message === "forbidden") {
    return uiCopy.common.messages.forbidden;
  }

  if (error.message === "email-required") {
    return uiCopy.dashboard.caregivers.actions.emailRequired;
  }

  if (error.message === "already-invited") {
    return uiCopy.dashboard.caregivers.invite.validation.alreadyInvited;
  }

  return fallback;
}
