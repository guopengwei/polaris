import { beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "~/lib/i18n/locales/en";

const mockRequireUser = vi.fn();
const mockResolveRequestLanguage = vi.fn();
const mockGetMergedDictionary = vi.fn();
const mockUpdateAdminCaregiver = vi.fn();

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mockRequireUser,
  ensureFreshSession: mockRequireUser,
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: mockResolveRequestLanguage,
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: mockGetMergedDictionary,
}));

vi.mock("~/lib/services/admin-caregivers.server", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("~/lib/services/admin-caregivers.server")
    >();
  return {
    ...actual,
    updateAdminCaregiver: mockUpdateAdminCaregiver,
  };
});

describe("admin caregivers route action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUser.mockResolvedValue({
      user: { id: "admin-1", role: "admin" },
    });
    mockResolveRequestLanguage.mockResolvedValue({ language: "en" });
    mockGetMergedDictionary.mockReturnValue(en);
    mockUpdateAdminCaregiver.mockResolvedValue({ id: "caregiver-1" });
  });

  it("updates professional membership from the caregivers list route", async () => {
    const formData = new FormData();
    formData.append("intent", "admin:caregiver:update");
    formData.append("caregiverId", "caregiver-1");
    formData.append("isProfessional", "true");

    const { action } = await import("~/routes/admin/caregivers");
    const result = (await action({
      request: new Request("https://polaris.test/admin/caregivers", {
        method: "POST",
        body: formData,
      }),
    } as never)) as { data: { status: string } };

    expect(mockUpdateAdminCaregiver).toHaveBeenCalledWith({
      caregiverId: "caregiver-1",
      adminId: "admin-1",
      isProfessional: true,
    });
    expect(result.data.status).toBe("success");
  });

  it("returns the localized update error when membership update fails", async () => {
    mockUpdateAdminCaregiver.mockRejectedValue(
      new Error("caregiver-not-found"),
    );

    const formData = new FormData();
    formData.append("intent", "admin:caregiver:update");
    formData.append("caregiverId", "missing-caregiver");
    formData.append("isProfessional", "false");

    const { action } = await import("~/routes/admin/caregivers");
    const result = (await action({
      request: new Request("https://polaris.test/admin/caregivers", {
        method: "POST",
        body: formData,
      }),
    } as never)) as {
      data: { status: string; message?: string };
    };

    expect(result.data.status).toBe("error");
    expect(result.data.message).toBe(
      en.admin.caregivers.apiErrors["caregiver-not-found"],
    );
  });
});
