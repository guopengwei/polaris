import {
  createAiQueueMessage,
  createDeepSearchQueueMessage,
  createDocumentQueueMessage,
  createReportPdfQueueMessage,
  createSecondOpinionQueueMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { describe, expect, it } from "vitest";
import { normalizeLanguage } from "~/lib/i18n/config";

describe("Queue language normalization", () => {
  it("normalizes languages through the canonical app helper", () => {
    expect(normalizeLanguage("es-ES")).toBe("es");
    expect(normalizeLanguage("fr_FR")).toBe("fr");
    expect(normalizeLanguage("zh-hant")).toBe("zh-Hant");
    expect(normalizeLanguage("zh-Hant-TW")).toBe("zh-Hant");
    expect(normalizeLanguage("lo-LA")).toBe("lo");
    expect(normalizeLanguage("my-MM")).toBe("my");
    expect(normalizeLanguage("pt-BR")).toBe("en");
  });

  it("normalizes locale variants to supported language codes", () => {
    expect(normalizeQueueLanguage("es-ES")).toBe("es");
    expect(normalizeQueueLanguage("fr_FR")).toBe("fr");
    expect(normalizeQueueLanguage("zh-hant")).toBe("zh-Hant");
    expect(normalizeQueueLanguage("zh-Hant-TW")).toBe("zh-Hant");
    expect(normalizeQueueLanguage("  de  ")).toBe("de");
    expect(normalizeQueueLanguage("lo-LA")).toBe("lo");
    expect(normalizeQueueLanguage("my-MM")).toBe("my");
  });

  it("falls back to English for unsupported values", () => {
    expect(normalizeQueueLanguage("pt-BR")).toBe("en");
    expect(normalizeQueueLanguage("")).toBe("en");
    expect(normalizeQueueLanguage(null)).toBe("en");
    expect(normalizeQueueLanguage(undefined)).toBe("en");
  });

  it("applies normalization when creating queue messages", () => {
    const documentMessage = createDocumentQueueMessage({
      jobId: "job-123456",
      documentId: "doc-123456",
      patientId: "patient-123456",
      storageKey: "documents/patient/doc.pdf",
      checksum: "a".repeat(16),
      checksumAlgorithm: "sha256",
      contentType: "application/pdf",
      sizeBytes: 1024,
      ingestStrategy: "gemini_pdf",
      priority: "standard",
      traceId: "trace-123456",
      language: "es-ES",
    });
    expect(documentMessage.language).toBe("es");

    const aiMessage = createAiQueueMessage({
      taskId: "task-123456",
      patientId: "patient-123456",
      taskType: "document_summary",
      priority: "interactive",
      documentIds: ["doc-123456"],
      traceId: "trace-123456",
      language: "zh-hant",
      payload: {},
    });
    expect(aiMessage.language).toBe("zh-Hant");

    const deepSearchMessage = createDeepSearchQueueMessage({
      reportId: "report-123456",
      patientId: "patient-123456",
      userQuery: "Find EGFR trials.",
      traceId: "trace-123456",
      language: "xx-YY",
    });
    expect(deepSearchMessage.language).toBe("en");

    const secondOpinionMessage = createSecondOpinionQueueMessage({
      jobId: "job-123456",
      patientId: "patient-123456",
      guidelineId: "condition-tag",
      contextHash: "context-123456",
      questionHash: "questions-123456",
      traceId: "trace-123456",
      language: "zh-Hant-HK",
    });
    expect(secondOpinionMessage.language).toBe("zh-Hant");

    const reportPdfMessage = createReportPdfQueueMessage({
      reportType: "guideline",
      reportId: "report-123456",
      patientId: "patient-123456",
      traceId: "trace-123456",
      language: "fr_CA",
    });
    expect(reportPdfMessage.language).toBe("fr");
  });
});
