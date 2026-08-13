import { getRuntimeEnv } from "@workers/shared/bindings";
import { data } from "react-router";

import { db } from "~/lib/database/db.server";
import { assertPatientAccess } from "~/lib/services/patient-access.server";
import {
  getTrialCandidateAssessment,
  parseAssessmentReleaseState,
  resolveAssessmentBoundaryAccess,
} from "~/lib/trial-candidate-assessment";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.trial-candidate-assessments.$assessmentId";

export async function loader({ params, request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const patientId = params.patientId;
  const assessmentId = params.assessmentId;
  if (!patientId || !assessmentId) {
    return data({ error: "assessment identifier required" }, { status: 400 });
  }
  await assertPatientAccess(user.id, user.role, patientId, "Forbidden");

  const env = getRuntimeEnv() as Env & Record<string, string | undefined>;
  const enabled = resolveAssessmentBoundaryAccess({
    environment: env.ENVIRONMENT ?? "production",
    releaseState: parseAssessmentReleaseState(
      env.TRIAL_CANDIDATE_ASSESSMENT_RELEASE_STATE,
    ),
    actorRole: user.role,
    patientInLimitedCohort: false,
    releaseEvidenceVerified:
      env.TRIAL_CANDIDATE_ASSESSMENT_RELEASE_EVIDENCE_VERIFIED === "true",
  });
  if (!enabled) throw new Response(null, { status: 404 });

  const assessment = await getTrialCandidateAssessment(db, {
    assessmentId,
    patientId,
    enabled: true,
  });
  if (!assessment) throw new Response(null, { status: 404 });
  return data(assessment, {
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
