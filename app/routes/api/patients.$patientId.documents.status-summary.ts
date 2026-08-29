import { data } from "react-router";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import { getDocumentStatusSummary } from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.documents.status-summary";

export async function loader({ params, request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const patientId = params.patientId;
  if (!patientId) {
    return data(
      { error: uiCopy.common.messages.patientIdRequired },
      { status: 400 },
    );
  }

  await assertPatientCapability(
    user.id,
    patientId,
    "document.read",
    uiCopy.common.messages.forbidden,
  );
  const summary = await getDocumentStatusSummary(patientId);
  return data(summary);
}
