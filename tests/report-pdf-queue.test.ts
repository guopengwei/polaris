import { createReportPdfQueueMessage } from "@workers/shared/queues";
import { describe, expect, it } from "vitest";
import { REPORT_PDF_TYPES } from "~/lib/constants/report-pdf";
import {
  reportPdfQueueMessageSchema,
  reportPdfTypeSchema,
} from "~/lib/validations/report-pdf";

describe("report PDF queue schema", () => {
  it("parses a valid message for each report type", () => {
    for (const reportType of REPORT_PDF_TYPES) {
      const parsed = reportPdfQueueMessageSchema.parse({
        version: 1,
        reportType,
        reportId: "report-123456",
        patientId: "patient-123456",
        language: "en",
        traceId: "trace-123456",
        queuedAt: Date.now(),
      });

      expect(parsed.reportType).toBe(reportType);
    }
  });

  it("rejects invalid report types", () => {
    expect(() => reportPdfTypeSchema.parse("invalid-type")).toThrow();
    expect(() =>
      reportPdfQueueMessageSchema.parse({
        version: 1,
        reportType: "invalid-type",
        reportId: "report-123456",
        patientId: "patient-123456",
        language: "en",
        traceId: "trace-123456",
        queuedAt: Date.now(),
      }),
    ).toThrow();
  });

  it("rejects messages with missing required fields", () => {
    expect(() =>
      reportPdfQueueMessageSchema.parse({
        version: 1,
        reportType: "guideline",
        patientId: "patient-123456",
        language: "en",
        traceId: "trace-123456",
        queuedAt: Date.now(),
      }),
    ).toThrow();

    expect(() =>
      reportPdfQueueMessageSchema.parse({
        version: 1,
        reportType: "guideline",
        reportId: "report-123456",
        language: "en",
        traceId: "trace-123456",
        queuedAt: Date.now(),
      }),
    ).toThrow();
  });

  it("helper creates defaults and normalizes language", () => {
    const message = createReportPdfQueueMessage({
      reportType: "guideline",
      reportId: "report-123456",
      patientId: "patient-123456",
      language: "es-ES",
    });

    expect(message.version).toBe(1);
    expect(message.traceId).toBeTruthy();
    expect(message.traceId.length).toBeGreaterThan(7);
    expect(message.queuedAt).toBeGreaterThan(0);
    expect(message.language).toBe("es");
  });
});
