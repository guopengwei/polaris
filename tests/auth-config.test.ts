import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { user } from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";
import "./mocks/cloudflare-workers";

describe("auth config", () => {
  let dispose: (() => void) | undefined;
  let db: Awaited<ReturnType<typeof createTestContext>>["db"];
  let serverAuth: typeof import("~/lib/auth/auth.server")["serverAuth"];

  beforeAll(async () => {
    vi.resetModules();
    const context = await createTestContext();
    dispose = context.dispose;
    db = context.db;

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

  it("includes professional membership in the signed-in session user", async () => {
    await db
      .update(user)
      .set({ isProfessional: true })
      .where(eq(user.email, "john@example.com"));

    const signInResponse = await serverAuth.api.signInEmail({
      body: {
        email: "john@example.com",
        password: "user@9900",
        rememberMe: false,
      },
      headers: new Headers(),
      asResponse: true,
    });

    expect(signInResponse.status).toBe(200);

    const cookieHeader = signInResponse.headers.get("set-cookie");
    expect(cookieHeader).toBeTruthy();

    const session = await serverAuth.api.getSession({
      headers: new Headers({ cookie: cookieHeader ?? "" }),
    });

    expect(session?.user.isProfessional).toBe(true);
  });
});
