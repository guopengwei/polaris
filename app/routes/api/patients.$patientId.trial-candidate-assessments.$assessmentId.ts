import { data } from "react-router";

import { assertPatientAccess } from "~/lib/services/patient-access.server";
import { loadTrialCandidateAssessmentPresentation } from "~/lib/services/trial-candidate-assessment-read.server";
import { resolveAssessmentPresentationPermissions } from "~/lib/trial-candidate-assessment";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.trial-candidate-assessments.$assessmentId";

export async function loader({ params, request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const patientId = params.patientId;
  const assessmentId = params.assessmentId;
  if (!patientId || !assessmentId) {
    return data({ error: "assessment_identifier_required" }, { status: 400 });
  }
  await assertPatientAccess(user.id, user.role, patientId, "Forbidden");

  const permissions = resolveAssessmentPresentationPermissions({
    role: user.role,
    patientId,
  });
  const assessment = await loadTrialCandidateAssessmentPresentation({
    assessmentId,
    patientId,
    actorRole: user.role,
    audience: permissions.audience,
    canViewSensitiveEvidence: permissions.canViewSensitiveEvidence,
    canAppendDisposition: permissions.canAppendDisposition,
  });
  if (!assessment) throw new Response(null, { status: 404 });
  return data(assessment, {
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
