import { describe, expect, it } from "vitest";

import {
  applyDocumentSecurityHeaders,
  buildContentSecurityPolicy,
  isSensitiveRequestPath,
} from "~/lib/security/http-headers.server";

describe("document security headers", () => {
  it("uses a restrictive nonce-based content security policy", () => {
    const policy = buildContentSecurityPolicy("nonce-value");

    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("script-src 'self' 'nonce-nonce-value'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("img-src 'self' data: blob:");
    expect(policy).not.toContain("img-src *");
  });

  it.each([
    "/dashboard/assistant",
    "/settings/account",
    "/admin/users",
    "/api/documents",
    "/upload/managed-patient/secret-token",
  ])("marks %s as sensitive", (pathname) => {
    expect(isSensitiveRequestPath(pathname)).toBe(true);
  });

  it("sets no-store and browser protections for authenticated content", () => {
    const headers = new Headers();
    applyDocumentSecurityHeaders({
      request: new Request("https://polaris.test/dashboard/assistant"),
      headers,
      nonce: "test-nonce",
    });

    expect(headers.get("Cache-Control")).toBe("private, no-store, max-age=0");
    expect(headers.get("Referrer-Policy")).toBe("no-referrer");
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Permissions-Policy")).toContain("microphone=(self)");
  });

  it("does not disable caching for a public document without cookies", () => {
    const headers = new Headers();
    applyDocumentSecurityHeaders({
      request: new Request("https://polaris.test/features"),
      headers,
      nonce: "test-nonce",
    });

    expect(headers.has("Cache-Control")).toBe(false);
  });
});
