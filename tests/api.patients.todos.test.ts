import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireUser = vi.fn();
const mockResolveRequestLanguage = vi.fn();
const mockAssertPatientCapability = vi.fn();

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
  assertPatientCapability: mockAssertPatientCapability,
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
    mockAssertPatientCapability.mockRejectedValue(
      new Response("Forbidden", { status: 403 }),
    );
  });

  it("returns forbidden when a view-only caregiver tries to create a todo", async () => {
    const { action } = await import("~/routes/api/patients.$patientId.todos");

    await expect(
      action({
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
      } as never),
    ).rejects.toMatchObject({ status: 403 });
    expect(mockAssertPatientCapability).toHaveBeenCalledWith(
      "caregiver-1",
      "patient-1",
      "task.write",
      expect.any(String),
    );
  });
});
