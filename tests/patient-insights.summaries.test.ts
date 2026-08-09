import { describe, expect, it } from "vitest";

import { en } from "~/lib/i18n/locales/en";
import {
  composeBiomarkerSummary,
  composeLabResultSummary,
} from "~/lib/patient-insights/biomarker-summary";
import { formatSelfReportRecordedDate } from "~/lib/patient-insights/date-format";
import { composeSelfReportSummary } from "~/lib/patient-insights/self-report-summary";
import type {
  PatientBiomarkerReading,
  PatientSelfReport,
} from "~/lib/services/patient-dashboard.server";
import { createSelfReportEntrySchema } from "~/lib/validations/patient-insights";

const selfReportEntrySchema = createSelfReportEntrySchema(en);

describe("patient insights summaries", () => {
  describe("composeBiomarkerSummary", () => {
    it("surfaces a critical tone when flagged biomarkers are present", () => {
      const readings: PatientBiomarkerReading[] = [
        {
          id: "bm-1",
          biomarker: "CA-125",
          resultType: "numeric",
          value: 72,
          unit: "U/mL",
          referenceMin: 0,
          referenceMax: 35,
          isFlagged: true,
          observedAt: "2024-02-10",
          stringValue: null,
          documentId: null,
          category: "cancer_biomarker",
          relevanceReasons: ["outside_range", "oncology_relevant"],
          sourcePanel: null,
          clinicalNote: null,
        },
        {
          id: "bm-2",
          biomarker: "CRP",
          resultType: "numeric",
          value: 4,
          unit: "mg/L",
          referenceMin: 0,
          referenceMax: 5,
          isFlagged: false,
          observedAt: "2024-01-15",
          stringValue: null,
          documentId: null,
          category: "inflammation_coagulation",
          relevanceReasons: ["cancer_care_monitoring"],
          sourcePanel: null,
          clinicalNote: null,
        },
      ];

      const summary = composeBiomarkerSummary(readings);
      expect(summary.tone).toBe("critical");
      expect(summary.flaggedCount).toBe(1);
      expect(summary.summary).toContain("CA 125");
    });

    it("returns an informational tone when values are in range", () => {
      const readings: PatientBiomarkerReading[] = [
        {
          id: "bm-3",
          biomarker: "CEA",
          resultType: "numeric",
          value: 1.6,
          unit: "ng/mL",
          referenceMin: 0,
          referenceMax: 3,
          isFlagged: false,
          observedAt: "2024-03-04",
          stringValue: null,
          documentId: null,
          category: "cancer_biomarker",
          relevanceReasons: ["oncology_relevant"],
          sourcePanel: null,
          clinicalNote: null,
        },
      ];

      const summary = composeBiomarkerSummary(readings);
      expect(summary.tone).toBe("info");
      expect(summary.flaggedCount).toBe(0);
      expect(summary.summary).toContain("CEA");
    });

    it("does not claim a value is in range without a source interval", () => {
      const readings: PatientBiomarkerReading[] = [
        {
          id: "bm-no-source-range",
          biomarker: "CEA",
          resultType: "numeric",
          value: 1.6,
          unit: "ng/mL",
          referenceMin: null,
          referenceMax: null,
          isFlagged: false,
          observedAt: "2024-03-04",
          stringValue: null,
          documentId: null,
          category: "cancer_biomarker",
          relevanceReasons: ["oncology_relevant"],
          sourcePanel: null,
          clinicalNote: null,
        },
      ];

      const summary = composeBiomarkerSummary(readings);
      expect(summary.tone).toBe("warning");
      expect(summary.flaggedCount).toBe(0);
      expect(summary.summary).toContain("did not assess");
      expect(summary.summary).not.toContain("within range");
    });

    it("supports lab result summary naming", () => {
      const readings: PatientBiomarkerReading[] = [
        {
          id: "lab-1",
          biomarker: "HEMOGLOBIN",
          resultType: "numeric",
          value: 92,
          unit: "g/L",
          referenceMin: 130,
          referenceMax: 170,
          isFlagged: true,
          observedAt: "2024-02-10",
          stringValue: null,
          documentId: null,
          category: "blood_counts",
          relevanceReasons: ["outside_range", "cancer_care_monitoring"],
          sourcePanel: "CBC",
          clinicalNote: null,
        },
      ];

      const summary = composeLabResultSummary(readings);
      expect(summary.tone).toBe("critical");
      expect(summary.flaggedCount).toBe(1);
      expect(summary.summary).toContain("HEMOGLOBIN");
    });

    it("does not present low-confidence upload fallback dates as clinical dates for flagged readings", () => {
      const readings: PatientBiomarkerReading[] = [
        {
          id: "lab-low-flagged",
          biomarker: "HEMOGLOBIN",
          resultType: "numeric",
          value: 92,
          unit: "g/L",
          referenceMin: 130,
          referenceMax: 170,
          isFlagged: true,
          observedAt: "2026-03-09",
          dateSource: "upload_date",
          dateConfidence: "low",
          dateLabel: "Date unknown",
          dateDetail: "Uploaded 2026-03-09",
          stringValue: null,
          documentId: null,
          category: "blood_counts",
          relevanceReasons: ["outside_range", "cancer_care_monitoring"],
          sourcePanel: "CBC",
          clinicalNote: null,
        },
      ];

      const summary = composeBiomarkerSummary(readings);

      expect(summary.summary).toContain("Date unknown");
      expect(summary.summary).toContain("Uploaded 2026-03-09");
      expect(summary.summary).not.toContain("March 9th, 2026");
      expect(summary.updatedAt).toBeNull();
    });

    it("does not present low-confidence upload fallback dates as clinical dates for latest in-range readings", () => {
      const readings: PatientBiomarkerReading[] = [
        {
          id: "lab-low-latest",
          biomarker: "CEA",
          resultType: "numeric",
          value: 1.6,
          unit: "ng/mL",
          referenceMin: 0,
          referenceMax: 3,
          isFlagged: false,
          observedAt: "2026-03-09",
          dateSource: "upload_date",
          dateConfidence: "low",
          dateLabel: "Date unknown",
          dateDetail: "Uploaded 2026-03-09",
          stringValue: null,
          documentId: null,
          category: "cancer_biomarker",
          relevanceReasons: ["oncology_relevant"],
          sourcePanel: null,
          clinicalNote: null,
        },
      ];

      const summary = composeBiomarkerSummary(readings);

      expect(summary.summary).toContain("Date unknown");
      expect(summary.summary).toContain("Uploaded 2026-03-09");
      expect(summary.summary).not.toContain("March 9th, 2026");
      expect(summary.updatedAt).toBeNull();
    });

    it("prefers dated readings over later low-confidence upload fallback readings for latest summaries", () => {
      const readings: PatientBiomarkerReading[] = [
        {
          id: "lab-known-older",
          biomarker: "CEA",
          resultType: "numeric",
          value: 2.1,
          unit: "ng/mL",
          referenceMin: 0,
          referenceMax: 3,
          isFlagged: false,
          observedAt: "2026-01-15",
          dateSource: "entry_date",
          dateConfidence: "high",
          dateLabel: "2026-01-15",
          dateDetail: null,
          stringValue: null,
          documentId: null,
          category: "cancer_biomarker",
          relevanceReasons: ["oncology_relevant"],
          sourcePanel: null,
          clinicalNote: null,
        },
        {
          id: "lab-low-newer",
          biomarker: "CEA",
          resultType: "numeric",
          value: 1.6,
          unit: "ng/mL",
          referenceMin: 0,
          referenceMax: 3,
          isFlagged: false,
          observedAt: "2026-03-09",
          dateSource: "upload_date",
          dateConfidence: "low",
          dateLabel: "Date unknown",
          dateDetail: "Uploaded 2026-03-09",
          stringValue: null,
          documentId: null,
          category: "cancer_biomarker",
          relevanceReasons: ["oncology_relevant"],
          sourcePanel: null,
          clinicalNote: null,
        },
      ];

      const summary = composeBiomarkerSummary(readings);

      expect(summary.summary).toContain("2.1 ng/mL");
      expect(summary.summary).toContain("January 15th, 2026");
      expect(summary.summary).not.toContain("Date unknown");
      expect(summary.updatedAt).toBe("2026-01-15T00:00:00Z");
    });

    it("uses localized low-confidence upload fallback copy in non-English summaries", () => {
      const readings: PatientBiomarkerReading[] = [
        {
          id: "lab-low-localized",
          biomarker: "HEMOGLOBIN",
          resultType: "numeric",
          value: 92,
          unit: "g/L",
          referenceMin: 130,
          referenceMax: 170,
          isFlagged: true,
          observedAt: "2026-03-09",
          dateSource: "upload_date",
          dateConfidence: "low",
          dateLabel: "Date unknown",
          dateDetail: "Uploaded 2026-03-09",
          stringValue: null,
          documentId: null,
          category: "blood_counts",
          relevanceReasons: ["outside_range", "cancer_care_monitoring"],
          sourcePanel: "CBC",
          clinicalNote: null,
        },
      ];

      const summary = composeBiomarkerSummary(readings, {
        copy: {
          emptyNoNumeric:
            "No hay tendencias numericas de biomarcadores para mostrar.",
          emptyNoReadings: "Aun no hay lecturas de biomarcadores.",
          dateLabelTemplate: " el {date}",
          flaggedOneTemplate:
            "Polaris marco 1 biomarcador. {biomarker} se midio en {value}{unit}{dateLabel}.",
          flaggedManyTemplate:
            "Polaris marco {count} biomarcadores. {biomarker} se midio en {value}{unit}{dateLabel}.",
          inRangeOneTemplate:
            "Este biomarcador esta dentro del rango. Ultimo registro: {biomarker} {value}{unit}{dateLabel}.",
          inRangeManyTemplate:
            "Los {count} biomarcadores numericos estan dentro del rango. Ultimo registro: {biomarker} {value}{unit}{dateLabel}.",
          dateUnknown: "Fecha desconocida",
          uploadedDateDetailTemplate: "Subido el {date}",
        },
        language: "es",
      });

      expect(summary.summary).toContain("Fecha desconocida");
      expect(summary.summary).toContain("Subido el 2026-03-09");
      expect(summary.summary).not.toContain("Date unknown");
      expect(summary.summary).not.toContain("Uploaded 2026-03-09");
      expect(summary.updatedAt).toBeNull();
    });
  });

  describe("composeSelfReportSummary", () => {
    it("elevates tone when high severity notes exist", () => {
      const reports: PatientSelfReport[] = [
        {
          id: "sr-1",
          recordedAt: "2024-02-05T00:00:00Z",
          category: "symptom",
          symptom: "Fatigue",
          severity: "severe",
          notes: "Fatigue worsening despite rest.",
        },
        {
          id: "sr-2",
          recordedAt: "2024-02-02T00:00:00Z",
          category: "mood",
          symptom: null,
          severity: "mild",
          notes: "Mood steady.",
        },
      ];

      const summary = composeSelfReportSummary(reports);
      expect(summary.tone).toBe("critical");
      expect(summary.highSeverityCount).toBe(1);
      expect(summary.summary).toContain("Fatigue");
    });

    it("keeps tone to warning when only moderate notes exist", () => {
      const reports: PatientSelfReport[] = [
        {
          id: "sr-3",
          recordedAt: "2024-02-01T00:00:00Z",
          category: "symptom",
          symptom: "Nausea",
          severity: "moderate",
          notes: "Mild nausea after meals.",
        },
      ];

      const summary = composeSelfReportSummary(reports);
      expect(summary.tone).toBe("warning");
      expect(summary.highSeverityCount).toBe(0);
    });
  });

  describe("formatSelfReportRecordedDate", () => {
    it("returns a friendly date when input is ISO formatted", () => {
      expect(formatSelfReportRecordedDate("2024-02-05T00:00:00Z")).toBe(
        "February 5th, 2024",
      );
    });

    it("returns the original value when parsing fails", () => {
      expect(formatSelfReportRecordedDate("unknown-date")).toBe("unknown-date");
    });
  });

  describe("selfReportEntrySchema", () => {
    it("requires either a note or symptom", () => {
      const result = selfReportEntrySchema.safeParse({
        intent: "self-report:create",
        category: "symptom",
        recordedAt: "2024-02-10",
        notes: undefined,
      });

      expect(result.success).toBe(false);
    });

    it("accepts entries with a note but no symptom", () => {
      const result = selfReportEntrySchema.safeParse({
        intent: "self-report:create",
        category: "mood",
        recordedAt: "2024-02-11",
        symptom: undefined,
        severity: "mild",
        notes: "Energy levels improving.",
      });

      expect(result.success).toBe(true);
    });
  });
});
