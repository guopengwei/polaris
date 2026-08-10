import { performGuidelineAnalysis } from "@workers/guideline/shared";
import { describe, expect, it, vi } from "vitest";

function createMetricSpy() {
  const record = vi.fn();
  return {
    record,
    metrics: {
      httpRequest: vi.fn(),
      queueJob: vi.fn(),
      record,
    } as never,
  };
}

describe("guideline worker logging privacy", () => {
  it("does not log malformed raw model output or provider feedback payloads", async () => {
    const raw = JSON.stringify({
      patientName: "Jane Sensitive Doe",
      medicalRecordNumber: "MRN-000-SECRET",
    });
    const promptFeedback = {
      blockReasonMessage: "Jane Sensitive Doe MRN-000-SECRET",
    };
    const warn = vi.fn();
    const { metrics, record } = createMetricSpy();

    await expect(
      performGuidelineAnalysis(
        {
          models: {
            generateContent: vi.fn(async () => ({
              text: raw,
              promptFeedback,
            })),
          },
        } as never,
        "Patient summary includes protected health information.",
        "Pancreatic Cancer",
        "Supplied clinical reference.",
        { warn, info: vi.fn() } as never,
        metrics,
        "en",
      ),
    ).rejects.toThrow("malformed or incomplete output");

    expect(warn).toHaveBeenCalledWith(
      "Guideline analysis returned empty/invalid JSON",
      expect.objectContaining({
        reason: "parse_failure",
        rawResponsePresent: true,
        rawResponseLength: raw.length,
        providerPromptFeedbackPresent: true,
      }),
    );

    const metadata = warn.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(metadata).not.toHaveProperty("rawResponse");
    expect(metadata).not.toHaveProperty("promptFeedback");
    expect(JSON.stringify(warn.mock.calls)).not.toContain("Jane Sensitive Doe");
    expect(JSON.stringify(warn.mock.calls)).not.toContain("MRN-000-SECRET");

    expect(record).toHaveBeenCalledOnce();
    expect(record).toHaveBeenCalledWith(
      "llm.usage",
      expect.objectContaining({
        dims: expect.objectContaining({
          provider: "google",
          feature: "guideline-analysis",
          status: "succeeded",
        }),
      }),
    );
    const usage = record.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(usage).not.toHaveProperty("requestId");
    expect(usage).not.toHaveProperty("traceId");
    expect(usage).not.toHaveProperty("error");
    expect(JSON.stringify(record.mock.calls)).not.toContain(
      "Jane Sensitive Doe",
    );
    expect(JSON.stringify(record.mock.calls)).not.toContain("MRN-000-SECRET");
  });
});
