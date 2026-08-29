import { createAlertDispatcher } from "@workers/shared/alerts";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { createLogger } from "@workers/shared/logger";
import { data } from "react-router";

import { db } from "~/lib/database/db.server";
import { trialAssessmentApiError } from "~/lib/i18n/api-errors.server";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import {
  isCurrentAssessmentOwnerActivationApproved,
  resolveCurrentAssessmentGenerationAccess,
} from "~/lib/services/trial-candidate-assessment-access.server";
import { getLatestAccessibleTrialCandidateAssessmentId } from "~/lib/services/trial-candidate-assessment-read.server";
import { generateCurrentTrialCandidateAssessmentForPatient } from "~/lib/services/trial-candidate-assessment-request.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.trial-candidate-assessments";

function parseGenerationRequest(
  value: unknown,
): { expectedSnapshotId?: string } | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (Object.keys(input).some((key) => key !== "expectedSnapshotId")) {
    return null;
  }
  if (
    "expectedSnapshotId" in input &&
    (typeof input.expectedSnapshotId !== "string" ||
      input.expectedSnapshotId.trim().length === 0)
  ) {
    return null;
  }
  const expectedSnapshotId = input.expectedSnapshotId;
  return typeof expectedSnapshotId === "string" ? { expectedSnapshotId } : {};
}

const GENERATION_PREREQUISITE_ERRORS = new Set([
  "current-trial-assessment-condition-required",
  "current-trial-assessment-source-admission-required",
  "current-trial-assessment-snapshot-required",
  "current-trial-assessment-snapshot-stale",
  "eligibility-assessment-patient-manifest-required",
  "eligibility-assessment-registry-required",
  "eligibility-assessment-v3-patient-manifest-required",
  "patient-evidence-selected-disease-required",
  "patient-evidence-selected-source-required",
  "shadow-released-assessment-required",
]);

export async function loader({ params, request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const patientId = params.patientId;
  if (!patientId) {
    return trialAssessmentApiError(request, "patient_identifier_required", 400);
  }
  await assertPatientCapability(
    user.id,
    patientId,
    "clinical-report.read",
    "Forbidden",
  );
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
  await assertPatientCapability(
    user.id,
    patientId,
    "analysis.standard.run",
    "Forbidden",
  );
  if (!resolveCurrentAssessmentGenerationAccess(user.role)) {
    throw new Response(null, { status: 404 });
  }
  if (!request.headers.get("Content-Type")?.includes("application/json")) {
    return trialAssessmentApiError(request, "application_json_required", 415);
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return trialAssessmentApiError(
      request,
      "invalid_assessment_generation_input",
      400,
    );
  }
  const generationRequest = parseGenerationRequest(body);
  if (!generationRequest) {
    return trialAssessmentApiError(
      request,
      "invalid_assessment_generation_input",
      400,
    );
  }
  try {
    const active = isCurrentAssessmentOwnerActivationApproved();
    const runtimeEnv = getRuntimeEnv();
    const alertDispatcher = createAlertDispatcher(
      runtimeEnv,
      createLogger(
        `trial-candidate-assessment-${active ? "active" : "shadow"}`,
      ),
      `trial-candidate-assessment-${active ? "active" : "shadow"}`,
    );
    const result = await generateCurrentTrialCandidateAssessmentForPatient(
      db,
      {
        assessmentId: crypto.randomUUID(),
        patientId,
        expectedSnapshotId: generationRequest.expectedSnapshotId,
        createdAt: new Date(),
        runtime: {
          environment: runtimeEnv.ENVIRONMENT,
          v2Flag: runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_V2_STAGING,
          v3Flag: runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_V3_STAGING,
          v4Flag: runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_V4_STAGING,
          v5Flag: runtimeEnv.TRIAL_CANDIDATE_ASSESSMENT_V5_STAGING,
        },
      },
      {
        mode: active ? "active" : "shadow",
        notify: (alert) =>
          alertDispatcher.notify({
            worker: `trial-candidate-assessment-${active ? "active" : "shadow"}`,
            ...alert,
          }),
      },
    );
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
    if (error instanceof Error) {
      if (error.message.includes("UNIQUE constraint")) {
        return trialAssessmentApiError(
          request,
          "assessment_already_exists",
          409,
        );
      }
      if (GENERATION_PREREQUISITE_ERRORS.has(error.message)) {
        return trialAssessmentApiError(
          request,
          "invalid_assessment_generation_input",
          409,
        );
      }
    }
    throw error;
  }
}
