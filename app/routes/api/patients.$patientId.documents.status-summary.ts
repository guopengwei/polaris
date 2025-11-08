import { data } from "react-router";
import { assertPatientAccess } from "~/lib/services/patient-access.server";
import { getDocumentStatusSummary } from "~/lib/services/patient-dashboard.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.documents.status-summary";

export const middleware = [requireAuth];

export async function loader({ params }: Route.LoaderArgs) {
  const { user } = requireUser();
  const patientId = params.patientId;
  if (!patientId) {
    return data({ error: "Patient id is required" }, { status: 400 });
  }

  await assertPatientAccess(user.id, user.role, patientId);
  const summary = await getDocumentStatusSummary(patientId);
  return data(summary);
}
