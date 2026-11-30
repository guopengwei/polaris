import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { requirePatientWorkspaceCapability } from "~/lib/services/patient-workspace-access-request.server";

export async function requireSupportWorkspaceAccess(
  request: Request,
  patientId: string,
) {
  if (!patientId) {
    const { language } = await resolveRequestLanguage(request);
    throw new Response(
      getMergedDictionary(language).common.messages.patientIdRequired,
      { status: 400 },
    );
  }

  const access = await requirePatientWorkspaceCapability(
    request,
    patientId,
    "document.read",
  );
  if (access.actor.mode === "patient") {
    const { language } = await resolveRequestLanguage(request);
    throw new Response(
      getMergedDictionary(language).notFound.pageNotFoundDetail,
      { status: 404 },
    );
  }
  return access;
}

export async function requireSupportWorkspaceUser(
  request: Request,
  patientId: string,
) {
  return (await requireSupportWorkspaceAccess(request, patientId)).actor;
}
