import { isCaregiverRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { hasCaregiverAccess } from "~/lib/services/caregiver-access.server";
import { requireUser } from "~/middlewares/auth-guard";

export async function requireSupportWorkspaceUser(
  request: Request,
  patientId: string,
) {
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  if (!patientId) {
    throw new Response(uiCopy.common.messages.patientIdRequired, {
      status: 400,
    });
  }

  const { user } = await requireUser(request);

  if (!isCaregiverRole(user.role) && user.role !== "admin") {
    throw new Response(uiCopy.notFound.pageNotFoundDetail, { status: 404 });
  }

  if (isCaregiverRole(user.role)) {
    const hasAccess = await hasCaregiverAccess({
      patientId,
      caregiverId: user.id,
    });
    if (!hasAccess) {
      throw new Response(uiCopy.notFound.pageNotFoundDetail, { status: 404 });
    }
  }

  return user;
}
