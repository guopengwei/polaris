import { data } from "react-router";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { assertPatientAccess } from "~/lib/services/patient-access.server";
import type { DocumentStatus } from "~/lib/services/patient-dashboard.server";
import { getPatientDocuments } from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.documents";

const ALLOWED_STATUSES: ReadonlySet<DocumentStatus> = new Set([
  "pending",
  "processing",
  "manual_review",
  "ready",
  "failed",
  "archived",
]);

export async function loader({
  params,
  request,
  context: _context,
}: Route.LoaderArgs) {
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

  await assertPatientAccess(
    user.id,
    user.role,
    patientId,
    uiCopy.common.messages.forbidden,
  );

  const url = new URL(request.url);
  const statusParam = url.searchParams.get("status");
  const limitParam = url.searchParams.get("limit");
  const limit = Number.parseInt(limitParam ?? "", 10);

  const status = ALLOWED_STATUSES.has(statusParam as DocumentStatus)
    ? (statusParam as DocumentStatus)
    : undefined;

  const documents = await getPatientDocuments(patientId, {
    status,
    limit: Number.isFinite(limit) ? limit : undefined,
  });

  return data(documents);
}
