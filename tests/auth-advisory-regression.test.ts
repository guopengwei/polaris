// @vitest-environment node
import { expect, it, vi } from "vitest";
import "./mocks/cloudflare-workers";
import { createTestContext } from "./utils/test-env";

it("keeps optional sign-in plugins disabled and honors server-side session revocation", async () => {
  const context = await createTestContext();
  vi.stubGlobal("__CLOUDFLARE_ENV__", context.env);
  try {
    const { serverAuth } = await import("~/lib/auth/auth.server");
    for (const id of ["magic-link", "oauth-proxy"]) {
      expect(serverAuth.options.plugins).not.toContainEqual(
        expect.objectContaining({ id }),
      );
    }

    const response = await serverAuth.api.signInEmail({
      body: { email: "john@example.com", password: "user@9900" },
      headers: new Headers(),
      asResponse: true,
    });
    expect(response.status).toBe(200);
    const cookie = response.headers.get("set-cookie");
    expect(cookie).toBeTruthy();
    const headers = new Headers({ cookie: cookie ?? "" });
    expect((await serverAuth.api.getSession({ headers }))?.user.email).toBe(
      "john@example.com",
    );
    await serverAuth.api.signOut({ headers });
    expect(await serverAuth.api.getSession({ headers })).toBeNull();
  } finally {
    context.dispose();
    vi.unstubAllGlobals();
  }
});
