import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import adminDefaults from "~/lib/auth/admin-defaults.json";
import { createTestContext } from "./utils/test-env";

describe("auth integration", () => {
  const contextPromise = createTestContext();
  let dispose: () => void;
  let serverAuth: typeof import("~/lib/auth/auth.server")["serverAuth"];

  beforeAll(async () => {
    const context = await contextPromise;
    dispose = context.dispose;

    vi.resetModules();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
    ).__CLOUDFLARE_ENV__ = context.env;

    ({ serverAuth } = await import("~/lib/auth/auth.server"));
  });

  afterAll(() => {
    dispose?.();
    vi.resetModules();
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env })
      .__CLOUDFLARE_ENV__;
  });

  it("signs in seeded admin user and returns active session list", async () => {
    const headers = new Headers();
    const response = await serverAuth.api.signInEmail({
      body: {
        email: adminDefaults.email,
        password: adminDefaults.password,
      },
      headers,
      asResponse: true,
    });

    expect(response.status).toBe(200);
    const cookieHeader = response.headers.get("set-cookie");
    expect(cookieHeader).toBeTruthy();

    const sessionHeaders = new Headers({ cookie: cookieHeader ?? "" });
    const sessions = await serverAuth.api.listSessions({
      headers: sessionHeaders,
    });
    expect(sessions.length).toBeGreaterThan(0);
    expect(
      sessions.some((session) => session.userId === adminDefaults.id),
    ).toBe(true);
  });

  it("requires reauthentication after password rotation", async () => {
    const signInResponse = await serverAuth.api.signInEmail({
      body: {
        email: "john@example.com",
        password: "user@9900",
        rememberMe: false,
      },
      headers: new Headers(),
      asResponse: true,
    });

    const cookieHeader = signInResponse.headers.get("set-cookie");
    expect(cookieHeader).toBeTruthy();
    const sessionHeaders = new Headers({ cookie: cookieHeader ?? "" });

    await serverAuth.api.changePassword({
      headers: sessionHeaders,
      body: {
        currentPassword: "user@9900",
        newPassword: "user@9900-new",
        revokeOtherSessions: true,
      },
    });

    await expect(
      serverAuth.api.signInEmail({
        body: { email: "john@example.com", password: "user@9900" },
        headers: new Headers(),
      }),
    ).rejects.toThrowError();

    const secondSignIn = await serverAuth.api.signInEmail({
      body: { email: "john@example.com", password: "user@9900-new" },
      headers: new Headers(),
      asResponse: true,
    });
    expect(secondSignIn.status).toBe(200);
  });
});
