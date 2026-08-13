import { data } from "react-router";

import { TrialCandidateAssessmentView } from "~/components/dashboard/trials/trial-candidate-assessment-view";
import { isCaregiverRole } from "~/lib/constants/roles";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { loadTrialCandidateAssessmentPresentation } from "~/lib/services/trial-candidate-assessment-read.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/trial-candidate-assessments.$assessmentId";

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) throw new Response(null, { status: 403 });
  const proxyPatientId = params.proxyPatientId;
  const assessmentId = params.assessmentId;
  if (!proxyPatientId || !assessmentId) {
    throw new Response(null, { status: 400 });
  }
  const { proxyPatient } = await resolveProxyContext(user.id, proxyPatientId);
  const presentation = await loadTrialCandidateAssessmentPresentation({
    assessmentId,
    patientId: proxyPatient.id,
    actorRole: user.role,
    audience: "managed-patient",
    canViewSensitiveEvidence: user.role === "caregiver_oncologist",
    canAppendDisposition: false,
  });
  if (!presentation) throw new Response(null, { status: 404 });
  return data(presentation, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export default function ManagedTrialCandidateAssessmentRoute({
  loaderData,
}: Route.ComponentProps) {
  return <TrialCandidateAssessmentView presentation={loaderData} />;
}
