import { randomUUID } from "node:crypto";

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
import {
  messageThreads,
  patientCaregivers,
  todo,
  user,
} from "~/lib/database/schema";

import "./mocks/cloudflare-workers";
import { createTestContext } from "./utils/test-env";

const authMocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
}));

const i18nServerMocks = vi.hoisted(() => ({
  resolveRequestLanguage: vi.fn(),
  serializeLanguage: vi.fn(),
}));

const userLanguageMocks = vi.hoisted(() => ({
  getUserLanguagePreference: vi.fn(),
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: authMocks.requireUser,
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: i18nServerMocks.resolveRequestLanguage,
  serializeLanguage: i18nServerMocks.serializeLanguage,
}));

vi.mock("~/lib/services/user-language.server", () => ({
  getUserLanguagePreference: userLanguageMocks.getUserLanguagePreference,
}));

describe("dashboard layout loader", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(() => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    vi.resetModules();
    vi.clearAllMocks();

    i18nServerMocks.resolveRequestLanguage.mockResolvedValue({
      language: "en",
      source: "default",
      setCookie: null,
    });
    i18nServerMocks.serializeLanguage.mockResolvedValue("lang=en; Path=/");
    userLanguageMocks.getUserLanguagePreference.mockResolvedValue(null);
  });

  it("keeps caregiver unread totals isolated from joined todo rows", async () => {
    const caregiverId = randomUUID();
    const patientId = randomUUID();
    const relationshipId = randomUUID();
    const now = new Date();

    authMocks.requireUser.mockResolvedValue({
      user: {
        id: caregiverId,
        role: "caregiver_support",
      },
    });

    await context.db.insert(user).values([
      {
        id: caregiverId,
        email: `${caregiverId}@example.com`,
        name: "Caregiver User",
        emailVerified: true,
        image: null,
        role: "caregiver_support",
        preferredLanguage: "en",
        isProxy: false,
        proxyOwnerId: null,
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: patientId,
        email: `${patientId}@example.com`,
        name: "Patient User",
        emailVerified: true,
        image: null,
        role: "patient",
        preferredLanguage: "en",
        isProxy: false,
        proxyOwnerId: null,
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    await context.db.insert(patientCaregivers).values({
      id: relationshipId,
      patientId,
      caregiverId,
      status: "accepted",
      relationship: "Family",
      accessLevel: "edit",
      role: "manage",
      featureFlags: null,
      invitationExpiresAt: null,
      lastAccessedAt: now,
      invitedBy: patientId,
      invitedAt: now,
      acceptedAt: now,
      revokedAt: null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(messageThreads).values({
      id: randomUUID(),
      patientId,
      caregiverId,
      relationshipId,
      lastMessageAt: now,
      lastMessagePreview: "Need help",
      unreadCountPatient: 0,
      unreadCountCaregiver: 3,
      archivedByPatient: false,
      archivedByCaregiver: false,
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(todo).values([
      {
        id: randomUUID(),
        title: "Schedule follow-up",
        userId: caregiverId,
        patientId,
        createdBy: caregiverId,
        completed: false,
        dueDate: null,
        priority: "normal",
        column: "todo",
        position: 0,
        assigneeId: caregiverId,
        category: "other",
        notes: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      },
      {
        id: randomUUID(),
        title: "Review labs",
        userId: caregiverId,
        patientId,
        createdBy: caregiverId,
        completed: false,
        dueDate: null,
        priority: "normal",
        column: "todo",
        position: 1,
        assigneeId: caregiverId,
        category: "other",
        notes: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      },
    ]);

    const { loader } = await import("~/routes/dashboard/layout");

    const result = (await loader({
      request: new Request("https://polaris.test/dashboard"),
    } as never)) as {
      data: {
        patientCount: number;
        recentPatients: Array<{
          id: string;
          unreadMessages: number | null;
        }>;
        unreadCounts: {
          messages: number;
          todos: number;
        };
        userRole: string;
      };
    };

    expect(result.data.userRole).toBe("caregiver");
    expect(result.data.patientCount).toBe(1);
    expect(result.data.recentPatients).toHaveLength(1);
    expect(result.data.recentPatients[0]).toMatchObject({
      id: patientId,
      unreadMessages: 3,
    });
    expect(result.data.unreadCounts).toEqual({
      messages: 3,
      todos: 2,
    });
  });
});
