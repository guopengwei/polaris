import { describe, expect, it } from "vitest";

import { redactForLogging } from "~/lib/observability/redaction";

function sanitizeUrlForLogging(url: string) {
  return redactForLogging({ url }).url;
}

describe("telemetry URL redaction", () => {
  it("removes query values and public upload bearer tokens from paths", () => {
    const sanitized = sanitizeUrlForLogging(
      "https://polaris.test/upload/managed-patient/AbCdEf0123456789AbCdEf0123456789?patient=Jane",
    );

    expect(sanitized).toBe(
      "https://polaris.test/upload/managed-patient/[REDACTED]",
    );
    expect(sanitized).not.toContain("Jane");
  });

  it("redacts UUID resource identifiers while retaining route shape", () => {
    expect(
      sanitizeUrlForLogging(
        "https://polaris.test/api/documents/123e4567-e89b-42d3-a456-426614174000/download",
      ),
    ).toBe("https://polaris.test/api/documents/[REDACTED]/download");
  });

  it("applies URL sanitization recursively to log contexts", () => {
    const result = redactForLogging({
      requestUrl:
        "https://polaris.test/api/managed-patient-upload-links/Token0123456789Token0123456789/documents?secret=yes",
    });

    expect(result.requestUrl).toContain("/[REDACTED]/documents");
    expect(result.requestUrl).not.toContain("secret=yes");
  });
});
