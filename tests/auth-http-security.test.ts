// @vitest-environment node

import type { SendEmailBinding } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PENDING_USER_ROLE } from "~/lib/constants/roles";
import { user } from "~/lib/database/schema";
import "./mocks/cloudflare-workers";
import { createTestContext } from "./utils/test-env";

const AUTH_BASE_URL = "http://localhost:5173";

function createRawAuthRequest(
  path: string,
  body: Record<string, unknown>,
  cookie?: string,
  clientIp?: string,
) {
  const headers = new Headers({
    "content-type": "application/json",
    origin: AUTH_BASE_URL,
  });
  if (cookie) {
    headers.set("cookie", cookie);
  }
  if (clientIp) {
    headers.set("cf-connecting-ip", clientIp);
  }

  return new Request(`${AUTH_BASE_URL}/api/auth${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

describe("raw Better Auth HTTP privilege boundaries", () => {
  let dispose: (() => void) | undefined;
  let db: Awaited<ReturnType<typeof createTestContext>>["db"];
  let serverAuth: typeof import("~/lib/auth/auth.server")["serverAuth"];

  beforeAll(async () => {
    vi.resetModules();
    const context = await createTestContext();
    dispose = context.dispose;
    db = context.db;
    (context.env as Env & { EMAIL: SendEmailBinding }).EMAIL = {
      send: vi.fn(async () => ({ messageId: "verification-email" })),
    } as SendEmailBinding;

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

  it("rejects privilege fields on raw email sign-up", async () => {
    const email = "raw-admin-attempt@example.com";
    const response = await serverAuth.handler(
      createRawAuthRequest("/sign-up/email", {
        name: "Raw Admin Attempt",
        email,
        password: "correct-horse-battery-staple",
        role: "admin",
        isProfessional: true,
        isProxy: true,
        proxyOwnerId: "admin_user_default",
      }),
    );

    expect(response.status).toBe(400);
    const createdUser = await db.query.user.findFirst({
      where: eq(user.email, email),
    });
    expect(createdUser).toBeUndefined();
  });

  it("defaults raw sign-ups to pending and blocks raw privilege updates", async () => {
    const email = "raw-pending-user@example.com";
    const password = "correct-horse-battery-staple";
    const signUpResponse = await serverAuth.handler(
      createRawAuthRequest("/sign-up/email", {
        name: "Raw Pending User",
        email,
        password,
        preferredLanguage: "en",
      }),
    );

    expect(signUpResponse.status).toBe(200);

    const createdUser = await db.query.user.findFirst({
      where: eq(user.email, email),
    });
    expect(createdUser).toMatchObject({
      role: PENDING_USER_ROLE,
      isProfessional: false,
      isProxy: false,
      proxyOwnerId: null,
    });

    await db
      .update(user)
      .set({ emailVerified: true })
      .where(eq(user.email, email));

    const signInResponse = await serverAuth.handler(
      createRawAuthRequest("/sign-in/email", {
        email,
        password,
        rememberMe: false,
      }),
    );
    expect(signInResponse.status).toBe(200);
    const cookie = signInResponse.headers.get("set-cookie");
    expect(cookie).toBeTruthy();

    const privilegeUpdates = [
      { role: "admin" },
      { isProfessional: true },
      { isProxy: true },
      { proxyOwnerId: "admin_user_default" },
    ];
    for (const body of privilegeUpdates) {
      const updateResponse = await serverAuth.handler(
        createRawAuthRequest("/update-user", body, cookie ?? undefined),
      );
      expect(updateResponse.status).toBe(400);
    }

    const unchangedUser = await db.query.user.findFirst({
      where: eq(user.email, email),
    });
    expect(unchangedUser).toMatchObject({
      role: PENDING_USER_ROLE,
      isProfessional: false,
      isProxy: false,
      proxyOwnerId: null,
    });
  });

  it("returns the stored signup language for pending profile completion", async () => {
    const email = "stored-language-user@example.com";
    const password = "correct-horse-battery-staple";
    const clientIp = "198.51.100.45";
    const signUpResponse = await serverAuth.handler(
      createRawAuthRequest(
        "/sign-up/email",
        {
          name: "Stored Language User",
          email,
          password,
          preferredLanguage: "fr",
        },
        undefined,
        clientIp,
      ),
    );
    expect(signUpResponse.status).toBe(200);

    await db
      .update(user)
      .set({ emailVerified: true })
      .where(eq(user.email, email));

    const signInResponse = await serverAuth.handler(
      createRawAuthRequest(
        "/sign-in/email",
        {
          email,
          password,
          rememberMe: false,
        },
        undefined,
        clientIp,
      ),
    );
    const cookie = signInResponse.headers.get("set-cookie");
    expect(cookie).toBeTruthy();

    const { loader } = await import("~/routes/auth/complete-profile");
    const result = (await loader({
      request: new Request(`${AUTH_BASE_URL}/auth/complete-profile`, {
        headers: { cookie: cookie ?? "" },
      }),
    } as Parameters<typeof loader>[0])) as {
      data: { preferredLanguage: string | null };
    };

    expect(result.data.preferredLanguage).toBe("fr");
  });

  it("completes a pending profile without honoring a protocol-relative redirect", async () => {
    const email = "profile-completion-user@example.com";
    const password = "correct-horse-battery-staple";
    const signUpResponse = await serverAuth.handler(
      createRawAuthRequest("/sign-up/email", {
        name: "Profile Completion User",
        email,
        password,
        preferredLanguage: "en",
      }),
    );
    expect(signUpResponse.status).toBe(200);

    await db
      .update(user)
      .set({ emailVerified: true })
      .where(eq(user.email, email));

    const signInResponse = await serverAuth.handler(
      createRawAuthRequest("/sign-in/email", {
        email,
        password,
        rememberMe: false,
      }),
    );
    const cookie = signInResponse.headers.get("set-cookie");
    expect(cookie).toBeTruthy();

    const request = new Request(
      `${AUTH_BASE_URL}/auth/complete-profile?next=//evil.example/steal`,
      {
        method: "POST",
        headers: {
          cookie: cookie ?? "",
          origin: AUTH_BASE_URL,
        },
        body: new URLSearchParams({
          role: "patient",
          preferredLanguage: "en",
          agreement: "true",
        }),
      },
    );
    const { action } = await import("~/routes/auth/complete-profile");
    const response = await action({ request } as Parameters<typeof action>[0]);

    expect(response).toBeInstanceOf(Response);
    if (!(response instanceof Response)) {
      throw new Error("complete_profile_response_expected");
    }
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/dashboard");
    const completedUser = await db.query.user.findFirst({
      where: eq(user.email, email),
    });
    expect(completedUser).toMatchObject({
      role: "patient",
      preferredLanguage: "en",
    });
  });
});
