import { data } from "react-router";
import { assertPatientAccess } from "~/lib/services/patient-access.server";
import type { DocumentStatus } from "~/lib/services/patient-dashboard.server";
import { getPatientDocuments } from "~/lib/services/patient-dashboard.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.documents";

export const middleware = [requireAuth];

const ALLOWED_STATUSES: ReadonlySet<DocumentStatus> = new Set([
  "pending",
  "processing",
  "ready",
  "failed",
  "archived",
]);

export async function loader({ params, request }: Route.LoaderArgs) {
  const { user } = requireUser();
  const patientId = params.patientId;
  if (!patientId) {
    return data({ error: "Patient id is required" }, { status: 400 });
  }

  await assertPatientAccess(user.id, user.role, patientId);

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
