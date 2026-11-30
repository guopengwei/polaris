import { afterEach, expect, it, vi } from "vitest";
import admin from "~/lib/auth/admin-defaults.json";
import { createTestContext } from "./utils/test-env";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("installs a local Worker binding and fake clock in the D1 project", async () => {
  expect(typeof document).toBe("undefined");
  expect(Reflect.has(globalThis, "__CLOUDFLARE_ENV__")).toBe(false);
  expect(vi.isFakeTimers()).toBe(false);
  const context = await createTestContext({ seed: false });
  try {
    vi.stubGlobal("__CLOUDFLARE_ENV__", context.env);
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-01-01T00:00:00Z"));
    expect(Date.now()).toBe(1704067200000);
    expect(Reflect.get(globalThis, "__CLOUDFLARE_ENV__")).toBe(context.env);
    expect(await context.db.query.user.findFirst()).toMatchObject({
      id: admin.id,
    });
  } finally {
    context.dispose();
  }
});

it("restores the binding and clock between tests", () => {
  expect(Reflect.has(globalThis, "__CLOUDFLARE_ENV__")).toBe(false);
  expect(vi.isFakeTimers()).toBe(false);
});
