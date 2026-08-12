import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { rateLimit, user } from "~/lib/database/schema";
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

  it("does not allow cross-email account linking", () => {
    expect(
      serverAuth.options.account?.accountLinking?.allowDifferentEmails,
    ).toBe(false);
  });

  it("does not cache sessions in signed cookies", () => {
    expect(serverAuth.options.session?.cookieCache?.enabled).toBe(false);
  });

  it("stores auth rate-limit state in the database", () => {
    expect(serverAuth.options.rateLimit?.enabled).toBe(true);
    expect(serverAuth.options.rateLimit?.storage).toBe("database");
  });

  it("atomically enforces the sign-in limit across concurrent requests", async () => {
    const clientIp = "203.0.113.44";
    const requestCount = 8;
    const responses = await Promise.all(
      Array.from({ length: requestCount }, () =>
        serverAuth.handler(
          new Request("http://localhost:5173/api/auth/sign-in/email", {
            method: "POST",
            headers: {
              "cf-connecting-ip": clientIp,
              "content-type": "application/json",
              origin: "http://localhost:5173",
            },
            body: JSON.stringify({
              email: "missing-rate-limit-user@example.com",
              password: "correct-horse-battery-staple",
              rememberMe: false,
            }),
          }),
        ),
      ),
    );

    const rateLimited = responses.filter((response) => response.status === 429);
    expect(rateLimited).toHaveLength(5);

    const rows = await db.query.rateLimit.findMany({
      where: eq(rateLimit.key, `${clientIp}|/sign-in/email`),
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      key: `${clientIp}|/sign-in/email`,
      count: 3,
    });
    expect(rows[0]?.lastRequest).toBeGreaterThan(0);
  });
});
