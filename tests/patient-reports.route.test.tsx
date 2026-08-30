import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireUser = vi.fn();
const mockRequireCapability = vi.fn();
const mockGetReportIndex = vi.fn();

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mockRequireUser,
}));

vi.mock("~/lib/services/patient-workspace-access-request.server", () => ({
  requirePatientWorkspaceCapability: mockRequireCapability,
}));

vi.mock("~/lib/services/report-index.server", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("~/lib/services/report-index.server")>();
  return { ...actual, getReportIndex: mockGetReportIndex };
});

describe("patient report index", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetReportIndex.mockResolvedValue({
      families: [],
      artifacts: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });
  });

  it("requires patient-owned clinical report access", async () => {
    mockRequireUser.mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    });
    mockRequireCapability.mockResolvedValue({});
    const { loader } = await import("~/routes/dashboard/reports");
    const request = new Request("https://polaris.test/dashboard/reports");

    await loader({ request, params: {}, context: {} } as never);

    expect(mockRequireCapability).toHaveBeenCalledWith(
      request,
      "patient-1",
      "clinical-report.read",
    );
  });

  it("does not expose the patient report index to caregiver sessions", async () => {
    mockRequireUser.mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    });
    const { loader } = await import("~/routes/dashboard/reports");

    await expect(
      loader({
        request: new Request("https://polaris.test/dashboard/reports"),
        params: {},
        context: {},
      } as never),
    ).rejects.toMatchObject({ status: 404 });
    expect(mockRequireCapability).not.toHaveBeenCalled();
  });

  it("keeps report tools as deep links behind one sidebar entry", () => {
    const source = readFileSync(
      "app/components/patient/layout/sidebar.tsx",
      "utf8",
    );

    expect(source).toContain('buildPatientPath(options.basePath, "reports")');
    expect(source).not.toContain(
      'buildPatientPath(options.basePath, "guidelines")',
    );
    expect(source).not.toContain(
      'buildPatientPath(options.basePath, "trials")',
    );
  });
});
