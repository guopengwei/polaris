import { data } from "react-router";

import { isCaregiverRole } from "~/lib/constants/roles";
import { hasCaregiverAccess } from "~/lib/services/caregiver-access.server";

export async function assertPatientAccess(
  userId: string,
  role: string | null | undefined,
  patientId: string,
  forbiddenMessage?: string,
) {
  if (userId === patientId) {
    return;
  }

  if (role === "admin") {
    return;
  }

  if (isCaregiverRole(role)) {
    const allowed = await hasCaregiverAccess({
      patientId,
      caregiverId: userId,
    });
    if (allowed) {
      return;
    }
  }

  throw data({ error: forbiddenMessage ?? "forbidden" }, { status: 403 });
}
