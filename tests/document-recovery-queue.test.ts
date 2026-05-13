import {
  assertDocumentQueueMessage,
  createDocumentRecoveryQueueMessage,
} from "@workers/shared/queues";
import { describe, expect, it } from "vitest";

describe("document recovery queue messages", () => {
  it("creates and parses multipage recovery messages", () => {
    const message = createDocumentRecoveryQueueMessage({
      jobId: "job-12345678",
      batchId: "batch-12345678",
      recoveredDocumentId: "doc-12345678",
      patientId: "patient-12345678",
      pageCount: 3,
      language: "es-MX",
      priority: "standard",
    });

    expect(message.type).toBe("multipage_recovery");
    expect(message.language).toBe("es");
    expect(assertDocumentQueueMessage(message)).toEqual(message);
  });

  it("rejects recovery messages outside the page cap", () => {
    expect(() =>
      createDocumentRecoveryQueueMessage({
        jobId: "job-12345678",
        batchId: "batch-12345678",
        recoveredDocumentId: "doc-12345678",
        patientId: "patient-12345678",
        pageCount: 16,
        priority: "standard",
      }),
    ).toThrow();
  });
});
