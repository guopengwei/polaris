import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  generate: vi.fn(),
  requireUser: vi.fn(),
  assertAccess: vi.fn(),
  active: vi.fn(),
  allowed: vi.fn(),
}));

vi.mock("@workers/shared/alerts", () => ({
  createAlertDispatcher: () => ({ notify: vi.fn() }),
}));
vi.mock("@workers/shared/bindings", () => ({
  getRuntimeEnv: () => ({ ENVIRONMENT: "test" }),
}));
vi.mock("@workers/shared/logger", () => ({ createLogger: () => ({}) }));
vi.mock("~/lib/database/db.server", () => ({ db: {} }));
vi.mock("~/lib/i18n/api-errors.server", () => ({
  trialAssessmentApiError: async (
    _request: Request,
    code: string,
    status: number,
  ) => Response.json({ code }, { status }),
}));
vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mocks.requireUser,
}));
vi.mock("~/lib/services/patient-access.server", () => ({
  assertPatientCapability: mocks.assertAccess,
}));
vi.mock("~/lib/services/trial-candidate-assessment-access.server", () => ({
  isCurrentAssessmentOwnerActivationApproved: mocks.active,
  resolveCurrentAssessmentGenerationAccess: mocks.allowed,
}));
vi.mock("~/lib/services/trial-candidate-assessment-read.server", () => ({
  getLatestAccessibleTrialCandidateAssessmentId: vi.fn(),
}));
vi.mock("~/lib/services/trial-candidate-assessment-request.server", () => ({
  generateCurrentTrialCandidateAssessmentForPatient: mocks.generate,
}));

import { action } from "~/routes/api/patients.$patientId.trial-candidate-assessments";

function post(body: unknown) {
  return new Request(
    "https://polaris.test/api/patients/patient-1/trial-candidate-assessments",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    },
  );
}

describe("trial candidate assessment request boundary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({
      user: { id: "clinician-1", role: "caregiver_oncologist" },
    });
    mocks.allowed.mockReturnValue(true);
    mocks.active.mockReturnValue(true);
    mocks.generate.mockResolvedValue({
      assessment: { id: "assessment-1", lifecycle: "current" },
      influenceAllowed: false,
      releasedAssessmentId: "assessment-0",
      telemetry: { candidateCount: 1 },
    });
  });

  it.each([
    ["snapshot", { patientId: "patient-1" }],
    ["policyVersions", { ranking: "attacker-policy" }],
    ["sources", [{ source: "attacker" }]],
    ["createdAt", "2000-01-01T00:00:00.000Z"],
    ["assessmentId", "attacker-id"],
    ["modelAssessment", { decision: "eligible" }],
  ])("rejects client-supplied %s", async (field, value) => {
    const response = await action({
      request: post({ [field]: value }),
      params: { patientId: "patient-1" },
      context: {},
    } as never);
    expect(response).toBeInstanceOf(Response);
    if (!(response instanceof Response)) {
      throw new Error("Expected a validation error response");
    }
    expect(response.status).toBe(400);
    expect(mocks.generate).not.toHaveBeenCalled();
  });

  it("passes only the optional expected snapshot to system generation", async () => {
    await action({
      request: post({ expectedSnapshotId: "snapshot-7" }),
      params: { patientId: "patient-1" },
      context: {},
    } as never);
    expect(mocks.generate).toHaveBeenCalledOnce();
    expect(mocks.generate.mock.calls[0]?.[1]).toMatchObject({
      patientId: "patient-1",
      expectedSnapshotId: "snapshot-7",
    });
    expect(mocks.generate.mock.calls[0]?.[1]).not.toHaveProperty("snapshot");
    expect(mocks.generate.mock.calls[0]?.[1]).not.toHaveProperty("sources");
  });

  it.each([
    "current-trial-assessment-snapshot-stale",
    "current-trial-assessment-condition-required",
    "patient-evidence-selected-disease-required",
    "patient-evidence-selected-source-required",
    "eligibility-assessment-registry-required",
    "shadow-released-assessment-required",
  ])("returns 409 for the missing prerequisite %s", async (message) => {
    mocks.generate.mockRejectedValue(new Error(message));
    const response = await action({
      request: post({ expectedSnapshotId: "stale" }),
      params: { patientId: "patient-1" },
      context: {},
    } as never);
    expect(response).toBeInstanceOf(Response);
    if (!(response instanceof Response)) {
      throw new Error("Expected a prerequisite response");
    }
    expect(response.status).toBe(409);
  });
});
