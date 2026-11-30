import { afterEach, describe, expect, it, vi } from "vitest";

describe("worker logger redaction", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it("redacts common PHI-like identifiers before emitting logs", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { createLogger } = await import("~/lib/observability/logger");

    const logger = createLogger("worker", {
      requestId: "7f4a8d9c0b1e2f3a-SJC",
      traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
    });

    logger.error("boom", {
      queue: "AI_QUEUE",
      attempts: 2,
      patientId: "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ",
      documentId: "550e8400-e29b-41d4-a716-446655440000",
      email: "patient@example.com",
      storageKey: "patients/user-1/docs/report.pdf",
      nested: {
        uploadedBy: "caregiver@example.com",
        token: "ABCD1234EFGH5678IJKL9012MNOP3456",
      },
      error: "Failed while processing Jane Patient's lung cancer report",
      stack: "Error: Jane Patient at patients/user-1/docs/report.pdf:42",
    });

    const [, payload] = errorSpy.mock.calls[0] ?? [];
    const serialised = JSON.stringify(payload);

    expect(serialised).not.toContain("patient@example.com");
    expect(serialised).not.toContain("550e8400-e29b-41d4-a716-446655440000");
    expect(serialised).not.toContain("patients/user-1/docs/report.pdf");
    expect(serialised).not.toContain("nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ");
    expect(serialised).not.toContain("ABCD1234EFGH5678IJKL9012MNOP3456");
    expect(serialised).not.toContain("Jane Patient");
    expect(payload).toEqual(
      expect.objectContaining({
        scope: "worker",
        requestId: "7f4a8d9c0b1e2f3a-SJC",
        traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
        queue: "AI_QUEUE",
        attempts: 2,
      }),
    );
  });
});
