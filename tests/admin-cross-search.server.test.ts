import type { Env } from "@workers/shared/bindings";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { patientCaregivers, user } from "~/lib/database/schema";
import { searchAdminDirectory } from "~/lib/services/admin-cross-search.server";
import { createTestContext } from "./utils/test-env";

describe("admin cross-search", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeAll(async () => {
    context = await createTestContext();
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });
  afterAll(() => {
    context.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });
  beforeEach(async () => {
    await context.db.delete(patientCaregivers).run();
    await context.db.delete(user).run();
  });

  it("caps results and maps patient and caregiver destinations", async () => {
    await context.db.insert(user).values(
      Array.from({ length: 24 }, (_, index) => ({
        id: `search-${index}`,
        name: `Search Person ${index}`,
        email: `search-${index}@example.com`,
        emailVerified: true,
        role:
          index % 2 === 0
            ? ("patient" as const)
            : ("caregiver_support" as const),
        banned: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      })),
    );

    const results = await searchAdminDirectory("Search", 100);

    expect(results).toHaveLength(20);
    expect(results.some((result) => result.kind === "patient")).toBe(true);
    expect(results.some((result) => result.kind === "caregiver")).toBe(true);
    expect(results.every((result) => result.href.startsWith("/admin/"))).toBe(
      true,
    );
  });
});
