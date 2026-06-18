import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BiomarkerHistoryChart } from "~/components/charts/biomarker-history-chart";
import type { PatientBiomarkerReading } from "~/lib/services/patient-dashboard.server";

vi.mock("~/lib/i18n/context", () => ({
  useI18n: () => ({ language: "en" }),
  useTranslations: () => ({
    dashboard: {
      biomarkers: {
        assistantSummary: {
          emptyNoNumeric: "No numeric biomarker trends to display.",
        },
        pageTitle: "Biomarkers",
        table: {
          referenceRange: "Reference range",
        },
      },
    },
  }),
}));

const originalResizeObserver = globalThis.ResizeObserver;

class TestResizeObserver {
  private callback: ResizeObserverCallback;

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
  }

  observe() {
    this.callback(
      [
        {
          contentRect: {
            width: 600,
            height: 300,
          },
        } as ResizeObserverEntry,
      ],
      this as unknown as ResizeObserver,
    );
  }

  unobserve() {}

  disconnect() {}
}

function lowConfidenceReading(): PatientBiomarkerReading {
  return {
    id: "bm-low",
    biomarker: "HEMOGLOBIN",
    resultType: "numeric",
    value: 12.4,
    stringValue: null,
    unit: "g/dL",
    referenceMin: 12,
    referenceMax: 16,
    isFlagged: false,
    observedAt: "2026-03-09",
    dateSource: "upload_date",
    dateConfidence: "low",
    dateLabel: "Date unknown",
    dateDetail: "Uploaded 2026-03-09",
    documentId: null,
    category: "blood_counts",
    relevanceReasons: ["cancer_care_monitoring"],
    sourcePanel: "CBC",
    clinicalNote: null,
  };
}

describe("BiomarkerHistoryChart", () => {
  beforeEach(() => {
    globalThis.ResizeObserver =
      TestResizeObserver as unknown as typeof ResizeObserver;
  });

  afterEach(() => {
    globalThis.ResizeObserver = originalResizeObserver;
  });

  it("labels low-confidence upload fallback points without clinical observation dates", async () => {
    render(<BiomarkerHistoryChart data={[lowConfidenceReading()]} />);

    expect(
      await screen.findByRole("button", {
        name: /Date unknown \(Uploaded 2026-03-09\): 12\.4 g\/dL/,
      }),
    ).toBeDefined();
    expect(screen.queryByText("Mar 9")).toBeNull();
  });
});
