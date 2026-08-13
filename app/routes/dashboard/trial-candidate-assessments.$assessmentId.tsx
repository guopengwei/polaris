import { data, redirect } from "react-router";

import { TrialCandidateAssessmentView } from "~/components/dashboard/trials/trial-candidate-assessment-view";
import { isPatientRole } from "~/lib/constants/roles";
import { loadTrialCandidateAssessmentPresentation } from "~/lib/services/trial-candidate-assessment-read.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/trial-candidate-assessments.$assessmentId";

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) throw redirect("/dashboard/support");
  const assessmentId = params.assessmentId;
  if (!assessmentId) throw new Response(null, { status: 400 });
  const presentation = await loadTrialCandidateAssessmentPresentation({
    assessmentId,
    patientId: user.id,
    actorRole: user.role,
    audience: "patient",
    canViewSensitiveEvidence: false,
    canAppendDisposition: false,
  });
  if (!presentation) throw new Response(null, { status: 404 });
  return data(presentation, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export default function TrialCandidateAssessmentRoute({
  loaderData,
}: Route.ComponentProps) {
  return <TrialCandidateAssessmentView presentation={loaderData} />;
}
