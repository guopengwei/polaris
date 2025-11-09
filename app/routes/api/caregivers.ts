import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data } from "react-router";

import { isCaregiverRole, isPatientRole } from "~/lib/constants/roles";
import { assertPatient } from "~/lib/guards/caregiver-guards.server";
import {
  acceptInvitation,
  getCaregiverPatients,
  getPatientCaregivers,
  inviteCaregiver,
  revokeAccess,
} from "~/lib/services/caregiver-access.server";
import { requireUser } from "~/middlewares/auth-guard";

/**
 * Caregiver API endpoints
 * - POST with action=invite: Invite a caregiver (patient only)
 * - POST with action=accept: Accept an invitation (caregiver only)
 * - POST with action=revoke: Revoke access (patient or caregiver)
 * - GET: List caregivers for patient or patients for caregiver
 */
export async function action({
  request,
  context: _context,
}: ActionFunctionArgs) {
  const { user } = await requireUser(request.headers);

  const formData = await request.formData();
  const actionType = formData.get("action");

  if (actionType === "invite") {
    // Only patients can invite caregivers
    assertPatient(user);

    const caregiverEmail = formData.get("caregiverEmail");
    const relationship = formData.get("relationship");

    if (typeof caregiverEmail !== "string") {
      return data(
        { error: "Support team member email is required." },
        { status: 400 },
      );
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

      return data({
        success: true,
        relationshipId: result.relationshipId,
        isNewCaregiver: result.isNewCaregiver,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to invite support team member.";
      return data({ error: message }, { status: 400 });
    }
  }

  if (actionType === "accept") {
    // Only caregivers can accept invitations
    if (!isCaregiverRole(user.role)) {
      return data(
        { error: "Only support team members can accept invitations." },
        { status: 403 },
      );
    }

    const relationshipId = formData.get("relationshipId");

    if (typeof relationshipId !== "string") {
      return data({ error: "Relationship ID is required." }, { status: 400 });
    }

    try {
      await acceptInvitation({
        relationshipId,
        caregiverId: user.id,
      });

      return data({ success: true });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to accept invitation.";
      return data({ error: message }, { status: 400 });
    }
  }

  if (actionType === "revoke") {
    const relationshipId = formData.get("relationshipId");

    if (typeof relationshipId !== "string") {
      return data({ error: "Relationship ID is required." }, { status: 400 });
    }

    try {
      await revokeAccess({
        relationshipId,
        actorId: user.id,
      });

      return data({ success: true });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to revoke access.";
      return data({ error: message }, { status: 400 });
    }
  }

  return data({ error: "Invalid action." }, { status: 400 });
}

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request.headers);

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
