import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  type PatientWorkspaceAccess,
  type PatientWorkspaceCapability,
  recordPatientWorkspaceCapabilityDecision,
  resolvePatientWorkspaceAccessForActor,
} from "~/lib/services/patient-workspace-access.server";
import { requireUser } from "~/middlewares/auth-guard";

export type {
  PatientWorkspaceAccess,
  PatientWorkspaceCapability,
} from "~/lib/services/patient-workspace-access.server";

export async function resolvePatientWorkspaceAccess(
  request: Request,
  patientId: string,
): Promise<PatientWorkspaceAccess> {
  const { user } = await requireUser(request);
  return resolvePatientWorkspaceAccessForActor(user.id, patientId);
}

export async function requirePatientWorkspaceCapability(
  request: Request,
  patientId: string,
  capability: PatientWorkspaceCapability,
): Promise<PatientWorkspaceAccess> {
  const access = await resolvePatientWorkspaceAccess(request, patientId);
  if (access.effectiveAccess === "none") {
    recordPatientWorkspaceCapabilityDecision(access, capability, false);
    const { language } = await resolveRequestLanguage(request);
    throw new Response(
      getMergedDictionary(language).notFound.pageNotFoundDetail,
      { status: 404 },
    );
  }
  if (!access.capabilities[capability]) {
    recordPatientWorkspaceCapabilityDecision(access, capability, false);
    const { language } = await resolveRequestLanguage(request);
    throw new Response(
      getMergedDictionary(language).common.messages.forbidden,
      { status: 403 },
    );
  }
  recordPatientWorkspaceCapabilityDecision(access, capability, true);
  return access;
}
