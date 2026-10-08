import { data } from "react-router";
import { TrialCandidateAssessmentView } from "~/components/dashboard/trials/trial-candidate-assessment-view";
import { resolvePatientWorkspaceAccess } from "~/lib/services/patient-workspace-access-request.server";
import { ensureFeatureAccess } from "~/lib/services/support-workspace-features.server";
import { loadTrialCandidateAssessmentPresentation } from "~/lib/services/trial-candidate-assessment-read.server";
import { resolveAssessmentPresentationPermissions } from "~/lib/trial-candidate-assessment";
import type { Route } from "./+types/trial-candidate-assessments.$assessmentId";

export async function loader({ request, params }: Route.LoaderArgs) {
  const patientId = params.patientId;
  const assessmentId = params.assessmentId;
  if (!patientId || !assessmentId) throw new Response(null, { status: 400 });
  const context = await ensureFeatureAccess({
    request,
    patientId,
    feature: "trials",
    requireManage: false,
  });
  const workspaceAccess = await resolvePatientWorkspaceAccess(
    request,
    patientId,
  );
  const permissions = resolveAssessmentPresentationPermissions({
    canResolveReview: workspaceAccess.capabilities["review.resolve"],
    role: context.user.role,
    patientId,
  });
  const presentation = await loadTrialCandidateAssessmentPresentation({
    assessmentId,
    patientId,
    actorRole: context.user.role,
    audience: "support",
    canViewSensitiveEvidence: permissions.canViewSensitiveEvidence,
    canAppendDisposition: permissions.canAppendDisposition,
  });
  if (!presentation) throw new Response(null, { status: 404 });
  return data(presentation, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export default function SupportTrialCandidateAssessmentRoute({
  loaderData,
}: Route.ComponentProps) {
  return <TrialCandidateAssessmentView presentation={loaderData} />;
}
