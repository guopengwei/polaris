import { readFileSync } from "node:fs";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "./utils/render";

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

  it("retains authorized patient and history filters across both GET forms", async () => {
    const { default: SupportReports } = await import(
      "~/routes/dashboard/support.reports"
    );
    const index = {
      families: [],
      artifacts: [],
      total: 0,
      page: 1,
      pageSize: 20,
    };
    const router = createMemoryRouter(
      [
        {
          path: "/reports",
          element: (
            <SupportReports
              loaderData={{
                index,
                patients: [{ id: "p", name: "Pat", email: "p@example.test" }],
                selectedPatientId: "p",
                search: "Pat",
              }}
            />
          ),
        },
      ],
      {
        initialEntries: [
          "/reports?q=Pat&patientId=p&family=guideline&from=2026-01-01&page=4",
        ],
      },
    );
    const view = render(<RouterProvider router={router} />);
    try {
      const patientFilter = screen.getByRole("combobox", { name: "Patient" });
      const familyFilter = screen
        .getAllByRole("combobox")
        .find((element) => element.getAttribute("name") === "family");
      const historyForm = familyFilter?.closest("form");
      const patientForm = patientFilter.closest("form");
      if (!familyFilter || !historyForm || !patientForm)
        throw new Error("Missing Reports filter controls");
      fireEvent.change(familyFilter, { target: { value: "second-opinion" } });
      fireEvent.submit(historyForm);
      await waitFor(() =>
        expect(
          new URLSearchParams(router.state.location.search).get("family"),
        ).toBe("second-opinion"),
      );
      expect(
        new URLSearchParams(router.state.location.search).get("patientId"),
      ).toBe("p");
      fireEvent.submit(patientForm);
      await waitFor(() =>
        expect(
          new URLSearchParams(router.state.location.search).get("from"),
        ).toBe("2026-01-01"),
      );
      expect(
        Object.fromEntries(new URLSearchParams(router.state.location.search)),
      ).toEqual(
        expect.objectContaining({
          q: "Pat",
          patientId: "p",
          family: "second-opinion",
        }),
      );
      expect(
        new URLSearchParams(router.state.location.search).has("page"),
      ).toBe(false);
    } finally {
      view.unmount();
      router.dispose();
    }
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
