import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireUser = vi.fn();
const mockResolveRequestLanguage = vi.fn();
const mockAssertPatientAccess = vi.fn();
const mockHasCaregiverCapability = vi.fn();

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mockRequireUser,
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: mockResolveRequestLanguage,
}));

vi.mock("~/lib/env.server", () => ({
  env: {
    APP_BASE_URL: "https://polaris.test",
  },
}));

vi.mock("~/lib/services/patient-access.server", () => ({
  assertPatientAccess: mockAssertPatientAccess,
}));

vi.mock("~/lib/services/caregiver-access.server", () => ({
  hasCaregiverCapability: mockHasCaregiverCapability,
}));

describe("patient todo API caregiver capabilities", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();

    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
        name: "Caregiver",
      },
    });
    mockResolveRequestLanguage.mockResolvedValue({
      language: "en",
      source: "default",
    });
    mockAssertPatientAccess.mockResolvedValue(undefined as never);
    mockHasCaregiverCapability.mockResolvedValue(false);
  });

  it("returns forbidden when a view-only caregiver tries to create a todo", async () => {
    const { action } = await import("~/routes/api/patients.$patientId.todos");

    const result = (await action({
      params: { patientId: "patient-1" },
      request: new Request(
        "https://polaris.test/api/patients/patient-1/todos",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ title: "Arrange transportation" }),
        },
      ),
      context: {},
    } as never)) as {
      init?: { status?: number };
      data: { error: string };
    };

    expect(result.init?.status).toBe(403);
    expect(mockAssertPatientAccess).toHaveBeenCalledWith(
      "caregiver-1",
      "caregiver_support",
      "patient-1",
      expect.any(String),
    );
    expect(mockHasCaregiverCapability).toHaveBeenCalledWith({
      patientId: "patient-1",
      caregiverId: "caregiver-1",
      requiredAccessLevel: "edit",
    });
  });
});
