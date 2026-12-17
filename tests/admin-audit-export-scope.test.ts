import { expect, it } from "vitest";
import { supportAuditEntries, user } from "~/lib/database/schema";
import { getAdminAuditEntries } from "~/lib/services/admin-audit.server";
import { createTestContext } from "./utils/test-env";

it("retains patient scope and includes the entire requested UTC day without per-patient binds", async () => {
  const context = await createTestContext({
    seed: false,
    maxBoundParameters: 100,
  });
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: unknown;
  };
  runtime.__CLOUDFLARE_ENV__ = context.env;
  try {
    const late = new Date("2026-12-17T23:59:59Z");
    const next = new Date("2026-12-18T00:00:00Z");
    for (let i = 0; i < 102; i++) {
      const id = `synthetic-${i}`;
      await context.db.insert(user).values({
        id,
        name: id,
        email: `${id}@example.invalid`,
        emailVerified: true,
        role: "patient",
        createdAt: late,
        updatedAt: late,
      });
      await context.db.insert(supportAuditEntries).values({
        id: `audit-${i}`,
        actorId: id,
        patientId: id,
        action: "viewed_workspace",
        resourceType: "patient_workspace",
        createdAt: i === 101 ? next : late,
      });
    }
    const all = await getAdminAuditEntries({
      limit: 200,
      endDateExclusive: next,
    });
    expect(all.entries).toHaveLength(101);
    const filtered = await getAdminAuditEntries({
      patientId: "synthetic-100",
      endDateExclusive: next,
    });
    expect(filtered.entries).toMatchObject([
      { patientId: "synthetic-100", patientName: "synthetic-100" },
    ]);
    expect(
      (
        await getAdminAuditEntries({
          patientId: "synthetic-101",
          endDateExclusive: next,
        })
      ).entries,
    ).toEqual([]);
  } finally {
    delete runtime.__CLOUDFLARE_ENV__;
    context.dispose();
  }
});
