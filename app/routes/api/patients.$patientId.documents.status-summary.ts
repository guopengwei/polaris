import { data } from "react-router";
import { assertPatientAccess } from "~/lib/services/patient-access.server";
import { getDocumentStatusSummary } from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.documents.status-summary";

export async function loader({ params, request }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  const patientId = params.patientId;
  if (!patientId) {
    return data({ error: "Patient id is required" }, { status: 400 });
  }

  await assertPatientAccess(user.id, user.role, patientId);
  const summary = await getDocumentStatusSummary(patientId);
  return data(summary);
}
