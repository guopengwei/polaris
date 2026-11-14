import { describe, expect, it } from "vitest";
import { providerDiagnostics } from "~/lib/gemini/provider-diagnostics";

describe("safe provider diagnostics", () => {
  it("retains retry hints and identifiers while excluding clinical messages and bodies", () => {
    const result = providerDiagnostics(
      {
        status: 429,
        requestId: "safe-request-123",
        message: JSON.stringify({
          error: {
            code: 429,
            status: "RESOURCE_EXHAUSTED",
            message: "clinical payload must not be retained",
            details: [{ retryDelay: "600s" }],
          },
        }),
        headers: new Headers({ "retry-after": "30" }),
        body: "private input",
      },
      "gemini-4-hydrogen",
      "generate_content",
    );
    expect(result).toMatchObject({
      httpStatus: 429,
      providerErrorCode: "RESOURCE_EXHAUSTED",
      requestId: "safe-request-123",
      retryAfterMs: 600_000,
    });
    expect(JSON.stringify(result)).not.toMatch(/clinical|private|payload/);
  });
  it("records the timeout stage without arbitrary error messages or unsafe identifiers", () => {
    expect(
      providerDiagnostics(
        {
          cause: { name: "TimeoutError", requestId: "untrusted clinical text" },
        },
        "gemini-4-hydrogen",
        "response_body",
      ),
    ).toMatchObject({
      timeoutStage: "response_body",
      requestId: null,
      httpStatus: null,
    });
  });
});
