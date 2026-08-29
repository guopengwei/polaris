import { beforeEach, describe, expect, it, vi } from "vitest";

const { insertMock, insertValuesMock } = vi.hoisted(() => {
  const values = vi.fn();
  return {
    insertValuesMock: values,
    insertMock: vi.fn(() => ({
      values,
    })),
  };
});

vi.mock("~/lib/database/db.server", () => ({
  db: {
    insert: insertMock,
  },
}));

vi.mock("~/lib/database/schema", () => ({
  supportAuditEntries: {},
}));

vi.mock("~/lib/services/support-patient-access.server", () => ({
  canManageSupportPatient: vi.fn(),
}));

vi.mock("~/lib/services/patient-workspace-access-request.server", () => ({
  requirePatientWorkspaceCapability: vi.fn(),
}));

vi.mock("~/lib/services/support-workspace-access.server", () => ({
  requireSupportWorkspaceUser: vi.fn(),
}));

import { withAuditLog } from "~/lib/services/support-workspace-features.server";

describe("support workspace audit logging", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  const options = {
    context: {
      user: { id: "user-1", role: "caregiver_support" as const },
      patientId: "patient-1",
      canManage: true,
    },
    action: "trigger_deep_search",
    resourceType: "deep_search",
    metadata: { query: "EGFR" },
  };

  it("returns the callback result even when the success audit write fails", async () => {
    insertValuesMock.mockRejectedValue(new Error("audit unavailable"));

    await expect(
      withAuditLog(options, async () => ({ reportId: "report-1" })),
    ).resolves.toEqual({ reportId: "report-1" });

    expect(insertMock).toHaveBeenCalledOnce();
    expect(insertValuesMock).toHaveBeenCalledOnce();
  });

  it("preserves the original callback error when the failure audit write also fails", async () => {
    const originalError = new Error("worker enqueue failed");
    insertValuesMock.mockRejectedValue(new Error("audit unavailable"));

    await expect(
      withAuditLog(options, async () => {
        throw originalError;
      }),
    ).rejects.toBe(originalError);

    expect(insertMock).toHaveBeenCalledOnce();
    expect(insertValuesMock).toHaveBeenCalledOnce();
  });
});
