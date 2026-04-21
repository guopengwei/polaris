import { describe, expect, it } from "vitest";

import {
  buildWranglerArgs,
  resolveAdminConfig,
} from "../scripts/db/create-admin.mjs";

describe("create-admin script", () => {
  it("does not fall back to the default admin password", () => {
    const config = resolveAdminConfig(
      {},
      {
        email: "admin@example.com",
        id: "admin_user_default",
        name: "Polaris Admin",
        password: "admin@8899",
      },
      {} as NodeJS.ProcessEnv,
    );

    expect(config.password).toBeUndefined();
  });

  it("treats production as the default remote Wrangler target", () => {
    const config = resolveAdminConfig(
      { env: "production" },
      {
        email: "admin@example.com",
        id: "admin_user_default",
        name: "Polaris Admin",
      },
      {
        ADMIN_PASSWORD: "top-secret-password",
      } as unknown as NodeJS.ProcessEnv,
    );

    expect(config.remote).toBe(true);
    expect(config.namedEnv).toBeUndefined();
    expect(config.password).toBe("top-secret-password");
  });

  it("uses a temp SQL file instead of embedding SQL on the command line", () => {
    const args = buildWranglerArgs({
      binding: "DB",
      namedEnv: "staging",
      remote: true,
      profile: "ops",
      config: "wrangler.jsonc",
      sqlFilePath: "/tmp/create-admin.sql",
    });

    expect(args).toEqual([
      "exec",
      "wrangler",
      "d1",
      "execute",
      "DB",
      "--env",
      "staging",
      "--file",
      "/tmp/create-admin.sql",
      "--profile",
      "ops",
      "--config",
      "wrangler.jsonc",
    ]);
    expect(args).not.toContain("--command");
  });
});
