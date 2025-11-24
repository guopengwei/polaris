import { isCaregiverRole } from "~/lib/constants/roles";
import { hasCaregiverAccess } from "~/lib/services/caregiver-access.server";
import { requireUser } from "~/middlewares/auth-guard";

export async function requireSupportWorkspaceUser(
  request: Request,
  patientId: string,
) {
  if (!patientId) {
    throw new Response("Patient ID is required", { status: 400 });
  }

  const { user } = await requireUser(request.headers);

  if (!isCaregiverRole(user.role) && user.role !== "admin") {
    throw new Response("Not Found", { status: 404 });
  }

  if (isCaregiverRole(user.role)) {
    const hasAccess = await hasCaregiverAccess({
      patientId,
      caregiverId: user.id,
    });
    if (!hasAccess) {
      throw new Response("Not Found", { status: 404 });
    }
  }

  return user;
}
