import { createAlertDispatcher } from "@workers/shared/alerts";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { createLogger } from "@workers/shared/logger";
import { data } from "react-router";

import { db } from "~/lib/database/db.server";
import { trialAssessmentApiError } from "~/lib/i18n/api-errors.server";
import { assertPatientAccess } from "~/lib/services/patient-access.server";
import {
  isCurrentAssessmentOwnerActivationApproved,
  resolveCurrentAssessmentGenerationAccess,
} from "~/lib/services/trial-candidate-assessment-access.server";
import {
  createAndSaveActiveTrialCandidateAssessment,
  createAndSaveShadowTrialCandidateAssessment,
  type TrialCandidateAssessmentGenerationInput,
} from "~/lib/services/trial-candidate-assessment-generation.server";
import { getLatestAccessibleTrialCandidateAssessmentId } from "~/lib/services/trial-candidate-assessment-read.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.trial-candidate-assessments";

function isGenerationInput(
  value: unknown,
): value is TrialCandidateAssessmentGenerationInput {
  if (!value || typeof value !== "object") return false;
  const input = value as Record<string, unknown>;
  const snapshot = input.snapshot as Record<string, unknown> | undefined;
  return (
    typeof input.assessmentId === "string" &&
    typeof input.createdAt === "string" &&
    typeof input.contractVersion === "string" &&
    typeof input.releasedAssessmentId === "string" &&
    Boolean(input.policyVersions && typeof input.policyVersions === "object") &&
    Boolean(snapshot && typeof snapshot.patientId === "string") &&
    Array.isArray(input.sources)
  );
}

export async function loader({ params, request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const patientId = params.patientId;
  if (!patientId) {
    return trialAssessmentApiError(request, "patient_identifier_required", 400);
  }
  await assertPatientAccess(user.id, user.role, patientId, "Forbidden");
  return data(
    {
      latestAssessmentId: await getLatestAccessibleTrialCandidateAssessmentId({
        patientId,
        actorRole: user.role,
      }),
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}

export async function action({ params, request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return trialAssessmentApiError(request, "method_not_allowed", 405);
  }
  const { user } = await requireUser(request);
  const patientId = params.patientId;
  if (!patientId) {
    return trialAssessmentApiError(request, "patient_identifier_required", 400);
  }
  await assertPatientAccess(user.id, user.role, patientId, "Forbidden");
  if (!resolveCurrentAssessmentGenerationAccess(user.role)) {
    throw new Response(null, { status: 404 });
  }
  if (!request.headers.get("Content-Type")?.includes("application/json")) {
    return trialAssessmentApiError(request, "application_json_required", 415);
  }
  const body: unknown = await request.json();
  if (!isGenerationInput(body) || body.snapshot.patientId !== patientId) {
    return trialAssessmentApiError(
      request,
      "invalid_assessment_generation_input",
      400,
    );
  }
  try {
    const active = isCurrentAssessmentOwnerActivationApproved();
    const alertDispatcher = createAlertDispatcher(
      getRuntimeEnv(),
      createLogger(
        `trial-candidate-assessment-${active ? "active" : "shadow"}`,
      ),
      `trial-candidate-assessment-${active ? "active" : "shadow"}`,
    );
    const result = await (active
      ? createAndSaveActiveTrialCandidateAssessment
      : createAndSaveShadowTrialCandidateAssessment)(db, body, {
      notify: (alert) =>
        alertDispatcher.notify({
          worker: `trial-candidate-assessment-${active ? "active" : "shadow"}`,
          ...alert,
        }),
    });
    return data(
      {
        assessmentId: result.assessment.id,
        lifecycle: result.assessment.lifecycle,
        influenceAllowed: result.influenceAllowed,
        releasedAssessmentId: result.releasedAssessmentId,
        telemetry: result.telemetry,
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE constraint")) {
      return trialAssessmentApiError(request, "assessment_already_exists", 409);
    }
    throw error;
  }
}
