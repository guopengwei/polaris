import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { en } from "~/lib/i18n/locales/en";
import { composeLabResultSummary } from "~/lib/patient-insights/biomarker-summary";
import type { PatientLabResultReading } from "~/lib/services/patient-dashboard/types";
import { BiomarkersTable } from "~/routes/dashboard/biomarkers";

vi.mock("~/lib/i18n/context", async (importOriginal) => ({
  ...(await importOriginal<typeof import("~/lib/i18n/context")>()),
  useI18n: () => ({ language: "en" }),
  useTranslations: () => en,
}));
vi.mock("~/lib/services/patient-dashboard.server", () => ({}));
vi.mock("~/middlewares/auth-guard", () => ({}));
vi.mock("~/lib/i18n/effective-language.server", () => ({}));
vi.mock("~/hooks/use-mobile", () => ({ useIsMobile: () => false }));

function reading(
  overrides: Partial<PatientLabResultReading> = {},
): PatientLabResultReading {
  return {
    id: "bm-positive",
    biomarker: "EGFR",
    resultType: "qualitative",
    value: null,
    stringValue: "Positive",
    unit: "",
    referenceMin: null,
    referenceMax: null,
    isFlagged: true,
    observedAt: "2026-01-01",
    dateSource: "entry_date",
    dateConfidence: "high",
    documentId: null,
    category: "cancer_biomarker",
    relevanceReasons: ["outside_range", "oncology_relevant"],
    sourcePanel: "Tumor tissue",
    clinicalNote: null,
    ...overrides,
  };
}

describe("lab history display", () => {
  it("shows both same-day readings on desktop and mobile, flags once, and opens qualitative history", async () => {
    const readings = [
      reading(),
      reading({
        id: "bm-negative",
        stringValue: "Negative",
        isFlagged: false,
        relevanceReasons: ["oncology_relevant"],
      }),
      reading({
        id: "bm-older",
        observedAt: "2025-12-30",
        stringValue: "Not tested",
        isFlagged: false,
      }),
    ];
    const summary = composeLabResultSummary(readings);
    expect(summary).toMatchObject({
      trackedCount: 1,
      flaggedCount: 1,
      tone: "critical",
    });
    expect(summary.summary).toContain("Positive");
    const view = render(<BiomarkersTable readings={readings} />);
    const desktop = within(screen.getByRole("table"));
    expect(desktop.getByText("Positive")).toBeDefined();
    expect(desktop.getByText("Negative")).toBeDefined();
    expect(desktop.getAllByText("January 1st, 2026")).toHaveLength(2);
    const mobile = view.container.querySelector(".md\\:hidden");
    expect(mobile).not.toBeNull();
    if (!(mobile instanceof HTMLElement))
      throw new Error("mobile history missing");
    expect(within(mobile).getByText("Positive")).toBeDefined();
    expect(within(mobile).getByText("Negative")).toBeDefined();
    expect(within(mobile).getAllByText("January 1st, 2026")).toHaveLength(2);
    expect(screen.getAllByText(/order of collection is unknown/u)).toHaveLength(
      2,
    );
    fireEvent.click(desktop.getByRole("button", { name: /View history/u }));
    const modal = within(await screen.findByRole("dialog"));
    expect(modal.getByText("Negative")).toBeDefined();
    expect(modal.getByText("Positive")).toBeDefined();
    expect(modal.getByText("Not tested")).toBeDefined();
  });

  it.each([
    [null, 150],
    [80, 150],
  ])(
    "never presents a source-flagged numeric reading as in range (%s, %s)",
    (referenceMin, referenceMax) => {
      const low = reading({
        biomarker: "HEMOGLOBIN",
        resultType: "numeric",
        value: 92,
        stringValue: null,
        referenceMin,
        referenceMax,
        unit: "g/L",
        category: "blood_counts",
        isFlagged: false, // Source flag provenance is independently authoritative.
        relevanceReasons: ["source_flagged", "cancer_care_monitoring"],
      });
      expect(composeLabResultSummary([low])).toMatchObject({
        flaggedCount: 1,
        tone: "critical",
      });
      render(<BiomarkersTable readings={[low]} />);
      expect(
        within(screen.getByRole("table")).getByText("Flagged by source"),
      ).toBeDefined();
      expect(screen.queryByText("Within range")).toBeNull();
    },
  );

  it("keeps renal eGFR and EGFR in distinct groups with distinct test descriptions", () => {
    const renal = reading({
      id: "renal",
      biomarker: "eGFR",
      stringValue: ">90",
      unit: "mL/min/1.73m²",
      sourcePanel: "Serum",
      isFlagged: false,
      category: "kidney_electrolytes",
      relevanceReasons: ["cancer_care_monitoring"],
    });
    render(<BiomarkersTable readings={[renal, reading()]} />);
    const desktop = within(screen.getByRole("table"));
    expect(desktop.getByText(">90 mL/min/1.73m²")).toBeDefined();
    expect(desktop.getByText("Kidney/electrolytes")).toBeDefined();
    expect(
      desktop.getByRole("button", { name: "View description for eGFR" }),
    ).toBeDefined();
    expect(
      desktop.getByRole("button", { name: "View description for EGFR" }),
    ).toBeDefined();
  });
});
