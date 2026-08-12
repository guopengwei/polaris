import { resolveRequestId, resolveTraceId } from "@workers/shared/context";
import { describe, expect, it } from "vitest";

describe("worker request identifiers", () => {
  it("accepts a valid W3C traceparent and normalizes the trace ID", () => {
    const request = new Request("https://polaris.test", {
      headers: {
        traceparent: "00-4BF92F3577B34DA6A3CE929D0E0E4736-00F067AA0BA902B7-01",
      },
    });

    expect(resolveTraceId(request, "fallback")).toBe(
      "4bf92f3577b34da6a3ce929d0e0e4736",
    );
  });

  it("rejects malformed, zero, and oversized trace identifiers", () => {
    const malicious = new Request("https://polaris.test", {
      headers: {
        traceparent: "00-00000000000000000000000000000000-0000000000000000-01",
        "x-trace-id": `patient-name-${"x".repeat(1_000)}`,
      },
    });

    expect(resolveTraceId(malicious, "safe-fallback")).toBe("safe-fallback");
  });

  it("uses only a validated Cloudflare Ray ID as a request ID", () => {
    const valid = new Request("https://polaris.test", {
      headers: {
        "cf-ray": "7f4a8d9c0b1e2f3a-SJC",
        "x-request-id": "attacker-controlled",
      },
    });
    const invalid = new Request("https://polaris.test", {
      headers: {
        "cf-ray": "patient-identifier-that-is-not-a-ray-id",
        "x-request-id": "attacker-controlled",
      },
    });

    expect(resolveRequestId(valid, "safe-fallback")).toBe(
      "7f4a8d9c0b1e2f3a-SJC",
    );
    expect(resolveRequestId(invalid, "safe-fallback")).toBe("safe-fallback");
  });
});
