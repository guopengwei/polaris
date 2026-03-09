import { buildCorsHeaders } from "@workers/shared/http";
import { describe, expect, it } from "vitest";

describe("shared http CORS headers", () => {
  it("adds Vary: Origin when reflecting an allowed origin", () => {
    const headers = buildCorsHeaders(
      new Request("https://api.polaris.test/resource", {
        headers: {
          Origin: "https://app.polaris.test",
        },
      }),
      {
        allowOrigins: ["https://app.polaris.test"],
      },
    );

    expect(headers?.get("access-control-allow-origin")).toBe(
      "https://app.polaris.test",
    );
    expect(headers?.get("vary")).toBe("Origin");
  });

  it("keeps wildcard origins without adding a Vary header", () => {
    const headers = buildCorsHeaders(
      new Request("https://api.polaris.test/resource", {
        headers: {
          Origin: "https://app.polaris.test",
        },
      }),
      {
        allowOrigins: ["*"],
      },
    );

    expect(headers?.get("access-control-allow-origin")).toBe("*");
    expect(headers?.has("vary")).toBe(false);
  });
});
