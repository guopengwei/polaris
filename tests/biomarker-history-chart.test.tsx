import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BiomarkerHistoryChart } from "~/components/charts/biomarker-history-chart";
import type { PatientBiomarkerReading } from "~/lib/services/patient-dashboard.server";

const i18nState = vi.hoisted(() => ({
  language: "en",
  dateUnknown: "Date unknown",
  uploadedDateDetailTemplate: "Uploaded {date}",
}));

vi.mock("~/lib/i18n/context", () => ({
  useI18n: () => ({ language: i18nState.language }),
  useTranslations: () => ({
    dashboard: {
      biomarkers: {
        assistantSummary: {
          emptyNoNumeric: "No numeric biomarker trends to display.",
        },
        dateUnknown: i18nState.dateUnknown,
        pageTitle: "Biomarkers",
        table: {
          referenceRange: "Reference range",
        },
        uploadedDateDetailTemplate: i18nState.uploadedDateDetailTemplate,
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

function knownDateReading(): PatientBiomarkerReading {
  return {
    ...lowConfidenceReading(),
    id: "bm-known",
    value: 13.6,
    observedAt: "2026-01-15",
    dateSource: "entry_date",
    dateConfidence: "high",
    dateLabel: "2026-01-15",
    dateDetail: null,
  };
}

describe("BiomarkerHistoryChart", () => {
  beforeEach(() => {
    i18nState.language = "en";
    i18nState.dateUnknown = "Date unknown";
    i18nState.uploadedDateDetailTemplate = "Uploaded {date}";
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

  it("localizes low-confidence upload fallback labels from biomarker copy", async () => {
    i18nState.language = "es";
    i18nState.dateUnknown = "Fecha desconocida";
    i18nState.uploadedDateDetailTemplate = "Subido el {date}";

    render(<BiomarkerHistoryChart data={[lowConfidenceReading()]} />);

    expect(
      await screen.findByRole("button", {
        name: /Fecha desconocida \(Subido el 2026-03-09\): 12\.4 g\/dL/,
      }),
    ).toBeDefined();
    expect(screen.queryByText(/Date unknown/)).toBeNull();
  });

  it("does not plot low-confidence upload fallback readings when dated readings exist", async () => {
    render(
      <BiomarkerHistoryChart
        data={[knownDateReading(), lowConfidenceReading()]}
      />,
    );

    expect(
      await screen.findByRole("button", {
        name: /January 15th, 2026: 13\.6 g\/dL/,
      }),
    ).toBeDefined();
    expect(
      screen.queryByRole("button", {
        name: /Date unknown \(Uploaded 2026-03-09\): 12\.4 g\/dL/,
      }),
    ).toBeNull();
    expect(screen.queryByText("Date unknown")).toBeNull();
  });

  it("splits CRP units, excludes missing and qualitative values, and labels each observed interval", async () => {
    const base = {
      ...knownDateReading(),
      biomarker: "CRP",
      unit: "mg/L",
      value: 10,
      referenceMin: 0,
      referenceMax: 15,
    };
    const { container } = render(
      <BiomarkerHistoryChart
        data={[
          base,
          { ...base, id: "dl", unit: "mg/dL", value: 1, referenceMax: 1.5 },
          { ...base, id: "unknown", value: null },
          {
            ...base,
            id: "text",
            resultType: "qualitative",
            value: 999,
            stringValue: "negative",
          },
          {
            ...base,
            id: "different-range",
            value: 11,
            referenceMin: null,
            referenceMax: 12,
            observedAt: "2026-01-16",
          },
        ]}
      />,
    );
    const first = await screen.findByRole("button", {
      name: /10 mg\/L, Reference range: 0 – 15 mg\/L/,
    });
    expect(
      screen.getByRole("button", {
        name: /1 mg\/dL, Reference range: 0 – 1.5 mg\/dL/,
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: /11 mg\/L, Reference range: ≤ 12 mg\/L/,
      }),
    ).toBeTruthy();
    expect(screen.getAllByRole("button")).toHaveLength(3);
    expect(container.querySelectorAll("svg")).toHaveLength(2);
    const series = screen.getByRole("img", { name: "CRP · mg/L · CBC" });
    expect(series.querySelectorAll("circle")).toHaveLength(2);
    expect(series.querySelectorAll("line")).toHaveLength(0);
    fireEvent.focus(first);
    expect(screen.getByText("10 mg/L")).toBeTruthy();
    expect(screen.getByText("Reference range: 0 – 15 mg/L")).toBeTruthy();
  });

  it("does not infer abnormal status or a range from the biomarker name", async () => {
    const reading = {
      ...knownDateReading(),
      id: "ca19-no-source-range",
      biomarker: "CA 19-9",
      value: 45.2,
      unit: "U/mL",
      referenceMin: null,
      referenceMax: null,
      category: "cancer_biomarker" as const,
      relevanceReasons: ["oncology_relevant" as const],
    };
    const { container } = render(<BiomarkerHistoryChart data={[reading]} />);

    await screen.findByRole("button", { name: /45\.2 U\/mL/ });
    expect(container.querySelector("polyline")?.classList).toContain(
      "text-primary",
    );
    expect(container.querySelector("polyline")?.classList).not.toContain(
      "text-destructive",
    );
    expect(container.querySelectorAll("line")).toHaveLength(0);
  });
});
