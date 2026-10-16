import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { MtbStructuredReport } from "~/components/patient/molecular-tumor-board/structured/MtbStructuredReport";
import {
  managedPatientRoutes,
  patientRoutes,
  supportPatientRoutes,
} from "~/lib/routes";
import { mtbResultFixture } from "./fixtures/mtb-result";
import { render } from "./utils/render";

describe("structured MTB viewer", () => {
  it.each([
    ["patient", patientRoutes.trials()],
    ["caregiver", managedPatientRoutes.trials("p1")],
    ["support", supportPatientRoutes.trials("p1")],
  ] as const)("links trial matching for %s", (audience, trialMatchingHref) => {
    render(
      <MemoryRouter>
        <MtbStructuredReport
          result={mtbResultFixture()}
          audience={audience}
          trialMatchingHref={trialMatchingHref}
        />
      </MemoryRouter>,
    );
    expect(screen.getAllByRole("heading")[0]!.textContent).toBe("Summary");
    expect(
      screen
        .getByRole("link", { name: "Open trial matching" })
        .getAttribute("href"),
    ).toBe(trialMatchingHref);
    expect(
      screen.getAllByText("No tier in source reports").length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByRole("button", { name: /simple|clinical view/i }),
    ).toBeNull();
  });
  it("exposes evidence through a focusable disclosure", async () => {
    render(
      <MemoryRouter>
        <MtbStructuredReport
          result={mtbResultFixture()}
          audience="patient"
          trialMatchingHref="/trials"
        />
      </MemoryRouter>,
    );
    const summary = screen.getByText("View evidence and notes · KRAS");
    summary.focus();
    expect(document.activeElement).toBe(summary);
    await userEvent.click(summary);
    expect(summary.parentElement?.hasAttribute("open")).toBe(true);
    expect(screen.getByText(/Genomics report · Variants/)).toBeTruthy();
  });
});
