import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireUser = vi.fn();
const mockResolveRequestLanguage = vi.fn();
const mockGetMergedDictionary = vi.fn();
const mockResolveProxyContext = vi.fn();
const mockDeleteProxyPatient = vi.fn();
const mockGetProxyPatientName = vi.fn();
const mockUpdateProxyPatientProfile = vi.fn();
const mockFindFirstProfile = vi.fn();

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mockRequireUser,
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: mockResolveRequestLanguage,
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: mockGetMergedDictionary,
}));

vi.mock("~/lib/services/proxy-patient.server", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("~/lib/services/proxy-patient.server")
    >();
  return {
    ...actual,
    deleteProxyPatient: mockDeleteProxyPatient,
    resolveProxyContext: mockResolveProxyContext,
    getProxyPatientName: mockGetProxyPatientName,
    updateProxyPatientProfile: mockUpdateProxyPatientProfile,
  };
});

vi.mock("~/lib/database/db.server", () => ({
  db: {
    query: {
      patientProfiles: {
        findFirst: mockFindFirstProfile,
      },
    },
  },
}));

describe("proxy settings route", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockResolveProxyContext.mockResolvedValue({
      proxyPatient: {
        id: "proxy-1",
        name: "Proxy Patient",
        role: "patient",
        isProxy: true,
        proxyOwnerId: "caregiver-1",
      },
      billingUserId: "caregiver-1",
    });

    mockResolveRequestLanguage.mockResolvedValue({
      language: "en",
      source: "default",
    });

    mockGetMergedDictionary.mockReturnValue({
      common: {
        messages: {
          invalidRequest: "Invalid request",
        },
      },
    });

    mockFindFirstProfile.mockResolvedValue(null);
    mockGetProxyPatientName.mockResolvedValue("Proxy Patient");
  });

  it("loads proxy settings for the owning caregiver", async () => {
    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
      },
    });

    mockGetProxyPatientName.mockResolvedValue("Proxy Patient");

    mockFindFirstProfile.mockResolvedValue({
      preferredName: "Proxy Patient",
      dateOfBirth: "1980-01-02",
      primaryDiagnosis: "Breast Cancer",
      diagnosisStage: "Stage II",
    });

    const { loader } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/settings"
    );

    const result = (await loader({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy-1/settings",
      ),
      params: { proxyPatientId: "proxy-1" },
    } as never)) as {
      data: {
        proxyPatient: { id: string };
        profile: { primaryDiagnosis: string } | null;
      };
    };

    expect(mockGetProxyPatientName).toHaveBeenCalledWith("proxy-1");
    expect(mockResolveProxyContext).toHaveBeenCalledWith(
      "caregiver-1",
      "proxy-1",
    );
    expect(result.data.proxyPatient.id).toBe("proxy-1");
    expect(result.data.profile?.primaryDiagnosis).toBe("Breast Cancer");
  });

  it("does not read proxy PHI when the child loader is invoked directly without ownership", async () => {
    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-2",
        role: "caregiver_support",
      },
    });
    mockResolveProxyContext.mockRejectedValue(
      new Response("proxy_patient_access_denied", { status: 403 }),
    );

    const { loader } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/settings"
    );

    await expect(
      loader({
        request: new Request(
          "https://polaris.test/dashboard/managed-patients/proxy-1/settings",
        ),
        params: { proxyPatientId: "proxy-1" },
      } as never),
    ).rejects.toMatchObject({ status: 403 });

    expect(mockFindFirstProfile).not.toHaveBeenCalled();
    expect(mockGetProxyPatientName).not.toHaveBeenCalled();
  });

  it("rejects non-caregiver users", async () => {
    mockRequireUser.mockResolvedValue({
      user: {
        id: "patient-1",
        role: "patient",
      },
    });

    const { loader } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/settings"
    );

    try {
      await loader({
        request: new Request(
          "https://polaris.test/dashboard/managed-patients/proxy-1/settings",
        ),
        params: { proxyPatientId: "proxy-1" },
      } as never);
      throw new Error("Expected loader to throw a redirect response");
    } catch (error) {
      expect(error).toBeInstanceOf(Response);
      const response = error as Response;
      expect(response.status).toBe(302);
      expect(response.headers.get("Location")).toBe("/dashboard/support");
    }
  });

  it("throws 400 when proxy patient id is missing", async () => {
    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
      },
    });

    const { loader } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/settings"
    );

    try {
      await loader({
        request: new Request(
          "https://polaris.test/dashboard/managed-patients/settings",
        ),
        params: {},
      } as never);
      throw new Error("Expected loader to throw a 400 response");
    } catch (error) {
      expect(error).toBeInstanceOf(Response);
      const response = error as Response;
      expect(response.status).toBe(400);
      await expect(response.text()).resolves.toBe("Invalid request");
    }
  });

  it("deletes a proxy patient and redirects to caregiver overview", async () => {
    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
      },
    });

    mockDeleteProxyPatient.mockResolvedValue(undefined);

    const { action } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/settings"
    );

    const formData = new FormData();
    formData.set("intent", "delete-proxy-patient");

    const result = (await action({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy-1/settings",
        {
          method: "POST",
          body: formData,
        },
      ),
      params: { proxyPatientId: "proxy-1" },
    } as never)) as Response;

    expect(mockDeleteProxyPatient).toHaveBeenCalledWith(
      "caregiver-1",
      "proxy-1",
    );
    expect(result.status).toBe(302);
    expect(result.headers.get("Location")).toBe("/dashboard/support");
  });

  it("updates proxy patient profile fields and returns to overview", async () => {
    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
      },
    });

    mockUpdateProxyPatientProfile.mockResolvedValue(undefined);

    const { action } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/settings"
    );

    const formData = new FormData();
    formData.set("intent", "update-proxy-patient-profile");
    formData.set("name", " Updated Patient ");
    formData.set("dateOfBirth", "1975-04-15");
    formData.set("primaryDiagnosis", " Lung Cancer ");
    formData.set("diagnosisStage", " Stage III ");
    formData.set("returnTo", "/dashboard/support");

    const result = (await action({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy-1/settings",
        {
          method: "POST",
          body: formData,
        },
      ),
      params: { proxyPatientId: "proxy-1" },
    } as never)) as Response;

    expect(mockUpdateProxyPatientProfile).toHaveBeenCalledWith({
      caregiverId: "caregiver-1",
      proxyPatientId: "proxy-1",
      name: "Updated Patient",
      dateOfBirth: "1975-04-15",
      primaryDiagnosis: "Lung Cancer",
      diagnosisStage: "Stage III",
    });
    expect(result.status).toBe(302);
    expect(result.headers.get("Location")).toBe("/dashboard/support");
  });

  it("returns 400 action data for invalid intents", async () => {
    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
      },
    });

    const { action } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/settings"
    );

    const formData = new FormData();
    formData.set("intent", "not-supported");

    const result = (await action({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy-1/settings",
        {
          method: "POST",
          body: formData,
        },
      ),
      params: { proxyPatientId: "proxy-1" },
    } as never)) as {
      init?: { status?: number };
      data: { error: string };
    };

    expect(result.init?.status).toBe(400);
    expect(result.data.error).toBe("Invalid request");
    expect(mockDeleteProxyPatient).not.toHaveBeenCalled();
  });

  it("skips proxy layout revalidation when deleting the active proxy patient", async () => {
    const route = (await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/_layout"
    )) as {
      shouldRevalidate?: (args: {
        currentUrl: URL;
        currentParams: { proxyPatientId?: string };
        nextUrl: URL;
        nextParams: { proxyPatientId?: string };
        formMethod?: string;
        formAction?: string;
        formData?: FormData;
        defaultShouldRevalidate: boolean;
      }) => boolean;
    };

    const formData = new FormData();
    formData.set("intent", "delete-proxy-patient");

    expect(
      route.shouldRevalidate?.({
        currentUrl: new URL(
          "https://polaris.test/dashboard/managed-patients/proxy-1/settings",
        ),
        currentParams: { proxyPatientId: "proxy-1" },
        nextUrl: new URL("https://polaris.test/dashboard/support"),
        nextParams: {},
        formMethod: "POST",
        formAction:
          "https://polaris.test/dashboard/managed-patients/proxy-1/settings",
        formData,
        defaultShouldRevalidate: true,
      }),
    ).toBe(false);
  });
});
