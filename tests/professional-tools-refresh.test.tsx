import { act, cleanup, screen } from "@testing-library/react";
import {
  createMemoryRouter,
  RouterProvider,
  useLoaderData,
} from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { ProfessionalToolsPanel } from "~/components/explore/professional-tools-panel";
import type { HisExportResult } from "~/lib/services/pro-reports.server";
import { render } from "./utils/render";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
it.each(["completed", "failed"])(
  "polls active professional work until %s while preserving its published result",
  async (status) => {
    vi.useFakeTimers();
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    const artifact = {
      id: "published",
      pdfKey: "reports/published.pdf",
      completedAt: "2026-10-01",
      snapshotId: "old-snapshot",
      guidelineJobId: "old-guideline",
      guidelineCompletedAt: "2026-09-25",
      stale: true,
    };
    let latestStatus = "queued";
    const loader = vi.fn(() => ({ latestStatus }));
    const result: HisExportResult = {
      structured: {
        diagnosis: "Published diagnosis",
        staging: "",
        treatmentPlan: "",
        medications: [],
        biomarkers: [],
      },
      narrative: "Earlier report",
    } as HisExportResult;
    function View() {
      const data = useLoaderData<typeof loader>();
      const job = {
        id: "replacement",
        status: data.latestStatus,
        lastError: data.latestStatus === "failed" ? "failed" : null,
        artifact,
      };
      return (
        <ProfessionalToolsPanel
          latestGuideline={{ id: "new-guideline", completedAt: "2026-10-14" }}
          hisExportJob={job}
          hisExportResult={result}
          patientEducationJob={job}
          patientEducationResult="Published education"
        />
      );
    }
    const router = createMemoryRouter(
      [{ path: "/", loader, Component: View }],
      { initialEntries: ["/"] },
    );
    await act(async () => {
      render(<RouterProvider router={router} />);
    });
    expect(screen.getByText("Published education")).toBeTruthy();
    const oldDate = new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
    }).format(new Date("2026-09-25"));
    expect(screen.getByText(new RegExp(oldDate))).toBeTruthy();
    latestStatus = status;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });
    expect(loader).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Published education")).toBeTruthy();
    expect(
      screen
        .getAllByRole("button", { name: /regenerate/i })
        .every((button) => !button.hasAttribute("disabled")),
    ).toBe(true);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(9000);
    });
    expect(loader).toHaveBeenCalledTimes(2);
    router.dispose();
  },
);
