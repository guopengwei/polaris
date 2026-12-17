import type { Env } from "@workers/shared/bindings";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { patientCaregivers, user } from "~/lib/database/schema";
import { searchAdminDirectory } from "~/lib/services/admin-cross-search.server";
import { createTestContext } from "./utils/test-env";

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: async () => ({ user: { id: "synthetic-admin", role: "admin" } }),
}));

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
  it.each(["a".repeat(48), "a".repeat(49), "病理".repeat(9), "synthetic_%"])(
    "searches for a literal %s without relying on LIKE pattern limits",
    async (query) => {
      await context.db.insert(user).values({
        id: "literal",
        email: "literal@example.test",
        emailVerified: true,
        name: `Prefix ${query} Suffix`,
        role: "patient",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      expect(await searchAdminDirectory(query)).toMatchObject([
        { id: "literal" },
      ]);
      expect(await searchAdminDirectory(`${query}nonmatching`)).toEqual([]);
    },
  );

  it.each([100, 101])(
    "pages proxy-owned accounts with %i distinct owners",
    async (count) => {
      const now = new Date();
      for (let i = 0; i < count; i++) {
        const index = String(i).padStart(3, "0");
        await context.db.insert(user).values({
          id: `owner-${index}`,
          email: `owner-${index}@example.test`,
          emailVerified: true,
          name: `Owner ${index}`,
          role: "caregiver_support",
          createdAt: now,
          updatedAt: now,
        });
        await context.db.insert(user).values({
          id: `proxy-${index}`,
          email: `proxy-${index}@example.test`,
          emailVerified: true,
          name: "Proxy Account",
          role: "patient",
          isProxy: true,
          proxyOwnerId: `owner-${index}`,
          createdAt: now,
          updatedAt: now,
        });
      }
      const { loader } = await import("~/routes/admin/users/index");
      const ids: string[] = [];
      for (let page = 1; page <= Math.ceil(count / 10); page++) {
        const result = await loader({
          request: new Request(
            `https://example.test/admin/users?isProxy=proxy&page=${page}`,
          ),
        } as never);
        const { users, tableQuery } = result.data;
        expect(users.length).toBeLessThanOrEqual(10);
        expect(tableQuery.total).toBe(count);
        expect(tableQuery.pageIndex).toBe(page - 1);
        for (const row of users) {
          ids.push(row.id);
          expect(row.proxyOwnerEmail).toBe(
            `owner-${row.id.slice(-3)}@example.test`,
          );
        }
      }
      expect(ids).toHaveLength(count);
      expect(new Set(ids).size).toBe(count);
    },
  );
});
