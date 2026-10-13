import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import {
  MtbClinicalReportPanel,
  type MtbClinicalReportTab,
} from "~/components/patient/molecular-tumor-board/MtbClinicalReportPanel";
import { render } from "./utils/render";

const tabs: MtbClinicalReportTab[] = [
  {
    value: "patient-bottom-line",
    label: "Patient-friendly bottom line",
    shortLabel: "Bottom line",
    markdown: "Summary content",
  },
  {
    value: "variant-interpretation",
    label: "Variant-by-variant interpretation",
    shortLabel: "Variants",
    markdown: "Variant content",
  },
  {
    value: "references",
    label: "References",
    shortLabel: "References",
    markdown: "Reference content",
  },
];

function Harness() {
  const [activeTab, setActiveTab] = useState(tabs[0]?.value ?? "");

  return (
    <MtbClinicalReportPanel
      tabs={tabs}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      reportMarkdownClassName="report-rich-text"
      reportMarkdownComponents={{}}
      sectionNavigationLabel="Clinical report sections"
      openReferencesLabel="Open references"
      openSourceLabel="Open source"
      emptyReferencesLabel="No references"
      backToOverviewLabel="Back to overview"
    />
  );
}

describe("MtbClinicalReportPanel", () => {
  it("presents one clinical section at a time under a single navigator", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const navigation = screen.getByRole("navigation", {
      name: "Clinical report sections",
    });
    expect(navigation).toBeTruthy();
    expect(navigation.parentElement?.className).toContain("w-full");
    expect(screen.getByText("Summary content")).toBeTruthy();
    expect(screen.queryByText("Variant content")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Variants" }));

    expect(screen.queryByText("Summary content")).toBeNull();
    expect(screen.getByText("Variant content")).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: "Variants" })
        .getAttribute("aria-current"),
    ).toBe("page");
  });
});
