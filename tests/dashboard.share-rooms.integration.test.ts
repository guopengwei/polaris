import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { careTeamMembers, user } from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

/**
 * Integration coverage for the share rooms dashboard loader.
 * We bypass Remix runtime and call the loader directly with a test session.
 */
describe("dashboard share rooms loader", () => {
  const contextPromise = createTestContext();
  let dispose: () => void;

  beforeAll(async () => {
    const context = await contextPromise;
    dispose = context.dispose;
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    dispose?.();
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env })
      .__CLOUDFLARE_ENV__;
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it("returns grouped rooms with sanitized invite metadata", async () => {
    const { db, env } = await contextPromise;
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
    ).__CLOUDFLARE_ENV__ = env;

    const patientId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Care Owner",
      emailVerified: true,
      image: null,
      role: "user",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(careTeamMembers).values([
      {
        id: randomUUID(),
        patientId,
        memberEmail: "caregiver@example.com",
        memberName: "Care Giver",
        relationship: "Sister",
        role: "caregiver",
        status: "invited",
        invitedBy: patientId,
        invitedAt: now,
        respondedAt: null,
        revokedAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        patientId,
        memberEmail: "clinician@example.com",
        memberName: "Dr. Lee",
        relationship: "Oncologist",
        role: "clinician",
        status: "active",
        invitedBy: patientId,
        invitedAt: now,
        respondedAt: now,
        revokedAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const session = {
      user: {
        id: patientId,
        email: `${patientId}@example.com`,
        name: "Care Owner",
      },
      session: {
        id: randomUUID(),
        createdAt: now,
        updatedAt: now,
      },
    } as const;

    const requireUser = vi.fn(() => session);
    vi.doMock("~/middlewares/auth-guard", () => ({
      requireAuth: vi.fn(),
      requireUser,
    }));

    const { loader: shareRoomsLoader } = await import(
      "~/routes/dashboard/share-rooms"
    );

    const request = new Request("http://localhost/dashboard/share-rooms");
    const response = await shareRoomsLoader({ request } as never);
    const rooms = response.data.rooms;
    expect(rooms).toHaveLength(3);
    const caregiverRoom = rooms.find(
      (room: { id: string }) => room.id === "caregiver",
    );
    expect(caregiverRoom?.members).toHaveLength(1);
    expect(caregiverRoom?.members[0]?.email).toBe("caregiver@example.com");
    expect(requireUser).toHaveBeenCalledTimes(1);
  });
});
