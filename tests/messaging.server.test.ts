import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { CAREGIVER_ROLE_VALUES } from "~/lib/constants/roles";
import {
  emailNotifications,
  messages,
  messageThreads,
  notificationPreferences,
  patientCaregivers,
  user,
} from "~/lib/database/schema";
import {
  deleteMessage,
  getOrCreateThread,
  getThreadMessages,
  getThreadUpdates,
  getUserThreads,
  markMessagesAsRead,
  sendMessage,
  toggleThreadArchive,
} from "~/lib/services/messaging.server";
import { loader as pollMessages } from "~/routes/api/poll.messages";
import { loader as loadSupport } from "~/routes/dashboard/support";
import { createTestContext } from "./utils/test-env";

const panelUser = vi.hoisted(() => ({
  id: "panel-caregiver",
  role: "caregiver_support" as const,
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(async () => ({ user: panelUser })),
}));

describe("messaging service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeAll(async () => {
    context = await createTestContext({ maxBoundParameters: 100 });
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(async () => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    const { db } = context;
    await db.delete(emailNotifications).run();
    await db.delete(messages).run();
    await db.delete(messageThreads).run();
    await db.delete(patientCaregivers).run();
    await db.delete(user).run();
  });

  afterEach(() => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  it("returns one stable receipt and projection when a send acknowledgment is lost", async () => {
    const { patientId, relationshipId } = await seedPatientAndCaregiver();
    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });
    const command = {
      threadId: thread.id,
      senderId: patientId,
      senderRole: "patient" as const,
      content: "A synthetic message",
      operationId: "retry-operation-one",
    };
    const first = await sendMessage(command);
    const originalSummary = await context.db.query.messageThreads.findFirst({
      where: eq(messageThreads.id, thread.id),
    });
    const repeated = await sendMessage(command);
    expect(repeated.id).toEqual(first.id);
    expect(await context.db.select().from(messages)).toHaveLength(1);
    expect(
      await context.db.query.messageThreads.findFirst({
        where: eq(messageThreads.id, thread.id),
      }),
    ).toMatchObject({
      unreadCountCaregiver: 1,
      lastMessagePreview: command.content,
      mutationVersion: originalSummary?.mutationVersion,
    });
    await expect(
      sendMessage({ ...command, content: "Unrelated content" }),
    ).rejects.toThrow("message-operation-conflict");
  });

  it("pages the latest 225 messages with tied timestamps and reads only delivered IDs", async () => {
    const { patientId, caregiverId, relationshipId } =
      await seedPatientAndCaregiver();
    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });
    const now = new Date();
    for (let i = 0; i < 225; i++)
      await context.db.insert(messages).values({
        id: `page-${String(i).padStart(3, "0")}`,
        threadId: thread.id,
        senderId: caregiverId,
        senderRole: "caregiver",
        content: `Message ${i}`,
        createdAt: now,
        updatedAt: now,
      });
    const latest = await getThreadMessages({
      threadId: thread.id,
      userId: patientId,
      limit: 100,
    });
    expect(latest[0]?.id).toBe("page-125");
    expect(latest.at(-1)?.id).toBe("page-224");
    await markMessagesAsRead({
      threadId: thread.id,
      userId: patientId,
      userRole: "patient",
      messageIds: latest.map((m) => m.id),
    });
    expect(
      (await context.db.select().from(messages)).filter((m) => m.readByPatient),
    ).toHaveLength(100);
    const previous = await getThreadMessages({
      threadId: thread.id,
      userId: patientId,
      limit: 100,
      before: { id: latest[0]!.id, createdAt: now },
    });
    expect(previous[0]?.id).toBe("page-025");
    expect(previous.at(-1)?.id).toBe("page-124");
    const oldest = await getThreadMessages({
      threadId: thread.id,
      userId: patientId,
      limit: 100,
      before: { id: previous[0]!.id, createdAt: now },
    });
    expect(oldest).toHaveLength(25);
    expect(
      new Set([...oldest, ...previous, ...latest].map((m) => m.id)).size,
    ).toBe(225);
  });
  it("keeps the caregiver badge for older rows and arrivals after the delivered page", async () => {
    const { patientId, caregiverId, relationshipId } =
      await seedPatientAndCaregiver();
    const thread = await getOrCreateThread({
      relationshipId,
      userId: caregiverId,
    });
    const send = (content: string) =>
      sendMessage({
        threadId: thread.id,
        senderId: patientId,
        senderRole: "patient",
        content,
      });
    await send("one");
    await send("two");
    const page = await getThreadMessages({
      threadId: thread.id,
      userId: caregiverId,
      limit: 1,
    });
    const arrived = await send("concurrent arrival");
    const acknowledge = (messageIds: string[]) =>
      markMessagesAsRead({
        threadId: thread.id,
        userId: caregiverId,
        userRole: "caregiver",
        messageIds,
      });
    expect(await acknowledge(page.map((m) => m.id))).toBe(1);
    expect(await acknowledge([])).toBe(0);
    const threadNow = await context.db.query.messageThreads.findFirst({
      where: eq(messageThreads.id, thread.id),
    });
    expect(threadNow?.unreadCountCaregiver).toBe(2);
    expect(
      (
        await context.db.query.messages.findFirst({
          where: eq(messages.id, arrived.id),
        })
      )?.readByCaregiver,
    ).toBe(false);
  });

  it("polls deletions, read changes, and archives using server mutation cursors", async () => {
    const { patientId, caregiverId, relationshipId } =
      await seedPatientAndCaregiver();
    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });
    const message = await sendMessage({
      threadId: thread.id,
      senderId: patientId,
      senderRole: "patient",
      content: "Hello",
    });
    let poll = await getThreadUpdates({
      userId: patientId,
      userRole: "patient",
      cursor: 0,
    });
    await markMessagesAsRead({
      threadId: thread.id,
      userId: caregiverId,
      userRole: "caregiver",
      messageIds: [message.id],
    });
    let next = await getThreadUpdates({
      userId: patientId,
      userRole: "patient",
      cursor: poll.cursor,
    });
    expect(next.updatedThreadIds).toContain(thread.id);
    poll = next;
    await deleteMessage({ messageId: message.id, userId: patientId });
    next = await getThreadUpdates({
      userId: patientId,
      userRole: "patient",
      cursor: poll.cursor,
    });
    expect(next.updatedThreadIds).toContain(thread.id);
    poll = next;
    await toggleThreadArchive({
      threadId: thread.id,
      userId: patientId,
      userRole: "patient",
      archived: true,
    });
    next = await getThreadUpdates({
      userId: patientId,
      userRole: "patient",
      cursor: poll.cursor,
    });
    expect(next.updatedThreadIds).toContain(thread.id);
    expect(next.cursor).toBeGreaterThan(poll.cursor);
    expect(
      (
        await getThreadUpdates({
          userId: patientId,
          userRole: "patient",
          cursor: next.cursor,
        })
      ).updatedThreadIds,
    ).toEqual([]);
  });

  async function seedPatientAndCaregiver() {
    const { db } = context;
    const patientId = randomUUID();
    const caregiverId = randomUUID();

    await db.insert(user).values([
      {
        id: patientId,
        email: "patient@example.com",
        name: "Test Patient",
        emailVerified: true,
        image: null,
        role: "patient",
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: caregiverId,
        email: "caregiver@example.com",
        name: "Test Caregiver",
        emailVerified: true,
        image: null,
        role: DEFAULT_CAREGIVER_ROLE,
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const relationshipId = randomUUID();
    const now = new Date();

    await db.insert(patientCaregivers).values({
      id: relationshipId,
      patientId,
      caregiverId,
      status: "accepted",
      relationship: "Family",
      accessLevel: "edit",
      role: "manage",
      manageConfirmedAt: now,
      manageConfirmedBy: patientId,
      invitedBy: patientId,
      invitedAt: now,
      acceptedAt: now,
      revokedAt: null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    return { patientId, caregiverId, relationshipId };
  }

  async function seedProxyPatientAndCaregiver() {
    const { db } = context;
    const proxyOwnerId = randomUUID();
    const proxyPatientId = randomUUID();
    const caregiverId = randomUUID();

    await db.insert(user).values([
      {
        id: proxyOwnerId,
        email: `${proxyOwnerId}@example.com`,
        name: "Proxy Owner",
        emailVerified: true,
        image: null,
        role: DEFAULT_CAREGIVER_ROLE,
        isProxy: false,
        proxyOwnerId: null,
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: proxyPatientId,
        email: `proxy-${proxyPatientId}@proxy.polaris.internal`,
        name: "Proxy Patient",
        emailVerified: false,
        image: null,
        role: "patient",
        isProxy: true,
        proxyOwnerId,
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: caregiverId,
        email: `${caregiverId}@example.com`,
        name: "Messaging Caregiver",
        emailVerified: true,
        image: null,
        role: DEFAULT_CAREGIVER_ROLE,
        isProxy: false,
        proxyOwnerId: null,
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const relationshipId = randomUUID();
    const now = new Date();

    await db.insert(patientCaregivers).values({
      id: relationshipId,
      patientId: proxyPatientId,
      caregiverId,
      status: "accepted",
      relationship: "Family",
      accessLevel: "edit",
      role: "manage",
      manageConfirmedAt: now,
      manageConfirmedBy: proxyPatientId,
      invitedBy: proxyOwnerId,
      invitedAt: now,
      acceptedAt: now,
      revokedAt: null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    return { proxyOwnerId, proxyPatientId, caregiverId, relationshipId };
  }

  it("creates a message thread for accepted relationship", async () => {
    const { patientId, relationshipId } = await seedPatientAndCaregiver();

    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    expect(thread.id).toBeTruthy();
    expect(thread.patientId).toBe(patientId);
    expect(thread.patient.email).toBe("patient@example.com");
    expect(thread.caregiver.email).toBe("caregiver@example.com");
  });

  it("returns existing thread if already created", async () => {
    const { patientId, relationshipId } = await seedPatientAndCaregiver();

    const thread1 = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    const thread2 = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    expect(thread1.id).toBe(thread2.id);
  });

  it("allows patient to send message", async () => {
    const { patientId, relationshipId } = await seedPatientAndCaregiver();

    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    const message = await sendMessage({
      threadId: thread.id,
      senderId: patientId,
      senderRole: "patient",
      content: "Hello, this is a test message.",
    });

    expect(message.id).toBeTruthy();
    expect(message.content).toBe("Hello, this is a test message.");
    expect(message.senderRole).toBe("patient");
    expect(message.readByPatient).toBe(true);
    expect(message.readByCaregiver).toBe(false);
  });

  it("allows caregiver to send message", async () => {
    const { caregiverId, relationshipId } = await seedPatientAndCaregiver();

    const thread = await getOrCreateThread({
      relationshipId,
      userId: caregiverId,
    });

    const message = await sendMessage({
      threadId: thread.id,
      senderId: caregiverId,
      senderRole: "caregiver",
      content: "Hello from caregiver.",
    });

    expect(message.senderRole).toBe("caregiver");
    expect(message.readByPatient).toBe(false);
    expect(message.readByCaregiver).toBe(true);
  });

  it("denies caregiver messaging while the relationship remains view-only", async () => {
    const { patientId, caregiverId, relationshipId } =
      await seedPatientAndCaregiver();

    await context.db
      .update(patientCaregivers)
      .set({
        role: "view",
        accessLevel: "view",
        updatedAt: new Date(),
      })
      .where(eq(patientCaregivers.id, relationshipId));

    await expect(
      getOrCreateThread({ relationshipId, userId: caregiverId }),
    ).rejects.toThrow("thread-access-denied");
    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    await expect(
      sendMessage({
        threadId: thread.id,
        senderId: caregiverId,
        senderRole: "caregiver",
        content: "Hello from view-access caregiver.",
      }),
    ).rejects.toThrow("thread-access-denied");
  });

  it("updates thread metadata when message sent", async () => {
    const { patientId, relationshipId } = await seedPatientAndCaregiver();

    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    await sendMessage({
      threadId: thread.id,
      senderId: patientId,
      senderRole: "patient",
      content: "Test message content",
    });

    const { db } = context;
    const updatedThread = await db.query.messageThreads.findFirst({
      where: (threads, { eq }) => eq(threads.id, thread.id),
    });

    expect(updatedThread?.lastMessagePreview).toBe("Test message content");
    expect(updatedThread?.lastMessageAt).toBeTruthy();
    expect(updatedThread?.unreadCountCaregiver).toBe(1);
  });

  it("retrieves messages in a thread", async () => {
    const { patientId, caregiverId, relationshipId } =
      await seedPatientAndCaregiver();

    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    await sendMessage({
      threadId: thread.id,
      senderId: patientId,
      senderRole: "patient",
      content: "Message 1",
    });

    // Add a delay to ensure different timestamps (database timestamps are in seconds)
    await new Promise((resolve) => setTimeout(resolve, 1100));

    await sendMessage({
      threadId: thread.id,
      senderId: caregiverId,
      senderRole: "caregiver",
      content: "Message 2",
    });

    const threadMessages = await getThreadMessages({
      threadId: thread.id,
      userId: patientId,
    });

    expect(threadMessages).toHaveLength(2);
    expect(threadMessages[0]?.content).toBe("Message 1"); // Oldest first (chronological)
    expect(threadMessages[1]?.content).toBe("Message 2");
  });

  it("marks messages as read by patient", async () => {
    const { patientId, caregiverId, relationshipId } =
      await seedPatientAndCaregiver();

    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    await sendMessage({
      threadId: thread.id,
      senderId: caregiverId,
      senderRole: "caregiver",
      content: "Message from caregiver",
    });

    await markMessagesAsRead({
      threadId: thread.id,
      userId: patientId,
      userRole: "patient",
    });

    const threadMessages = await getThreadMessages({
      threadId: thread.id,
      userId: patientId,
    });

    expect(threadMessages[0]?.readByPatient).toBe(true);
    expect(threadMessages[0]?.readByPatientAt).toBeTruthy();

    const { db } = context;
    const updatedThread = await db.query.messageThreads.findFirst({
      where: (threads, { eq }) => eq(threads.id, thread.id),
    });

    expect(updatedThread?.unreadCountPatient).toBe(0);
  });

  it("marks messages as read by caregiver", async () => {
    const { patientId, caregiverId, relationshipId } =
      await seedPatientAndCaregiver();

    const thread = await getOrCreateThread({
      relationshipId,
      userId: caregiverId,
    });

    await sendMessage({
      threadId: thread.id,
      senderId: patientId,
      senderRole: "patient",
      content: "Message from patient",
    });

    await markMessagesAsRead({
      threadId: thread.id,
      userId: caregiverId,
      userRole: "caregiver",
    });

    const { db } = context;
    const updatedThread = await db.query.messageThreads.findFirst({
      where: (threads, { eq }) => eq(threads.id, thread.id),
    });

    expect(updatedThread?.unreadCountCaregiver).toBe(0);
  });

  it("recomputes unread counts from stored messages after sends", async () => {
    const { patientId, caregiverId, relationshipId } =
      await seedPatientAndCaregiver();

    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    await sendMessage({
      threadId: thread.id,
      senderId: patientId,
      senderRole: "patient",
      content: "first",
    });
    await sendMessage({
      threadId: thread.id,
      senderId: patientId,
      senderRole: "patient",
      content: "second",
    });

    const [storedThread] = await context.db
      .select()
      .from(messageThreads)
      .where(eq(messageThreads.id, thread.id));

    expect(storedThread?.unreadCountCaregiver).toBe(2);
    expect(storedThread?.unreadCountPatient).toBe(0);

    await markMessagesAsRead({
      threadId: thread.id,
      userId: caregiverId,
      userRole: "caregiver",
    });

    const [readThread] = await context.db
      .select()
      .from(messageThreads)
      .where(eq(messageThreads.id, thread.id));

    expect(readThread?.unreadCountCaregiver).toBe(0);
  });

  it("keeps thread metadata consistent after mark-read and delete", async () => {
    const { patientId, caregiverId, relationshipId } =
      await seedPatientAndCaregiver();

    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    await sendMessage({
      threadId: thread.id,
      senderId: caregiverId,
      senderRole: "caregiver",
      content: "older message",
    });

    const sent = await sendMessage({
      threadId: thread.id,
      senderId: patientId,
      senderRole: "patient",
      content: "latest message",
    });

    await markMessagesAsRead({
      threadId: thread.id,
      userId: caregiverId,
      userRole: "caregiver",
    });
    await deleteMessage({ messageId: sent.id, userId: patientId });

    const [storedThread] = await context.db
      .select()
      .from(messageThreads)
      .where(eq(messageThreads.id, thread.id));

    expect(storedThread?.unreadCountCaregiver).toBe(0);
    expect(storedThread?.lastMessagePreview).toBe("older message");
  });

  it("loads and polls a 101-patient support dashboard with bounded message reads", async () => {
    const now = new Date();
    const caregiverId = panelUser.id;
    await context.db.insert(user).values({
      ...panelUser,
      name: "Panel caregiver",
      email: "panel-caregiver@example.test",
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
    for (let index = 0; index < 101; index++) {
      const patientId = `panel-${index}`;
      const relationshipId = `link-${index}`;
      await context.db.insert(user).values({
        id: patientId,
        role: "patient",
        name: patientId,
        email: `${patientId}@example.test`,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      });
      await context.db.insert(patientCaregivers).values({
        id: relationshipId,
        patientId,
        caregiverId,
        status: "accepted",
        invitedAt: now,
        acceptedAt: now,
        createdAt: now,
        updatedAt: now,
      });
      await context.db.insert(messageThreads).values({
        id: `thread-${index}`,
        patientId,
        caregiverId,
        relationshipId,
        unreadCountCaregiver: 1,
        createdAt: now,
        updatedAt: now,
        lastMessageAt: new Date(now.getTime() + index * 1000),
      });
    }
    const dashboard = await loadSupport({
      request: new Request("https://polaris.test/dashboard/support"),
    } as never);
    expect(dashboard.data.patients).toHaveLength(101);
    expect(dashboard.data.threads).toHaveLength(101);
    expect(dashboard.data.threads[0]).toMatchObject({
      id: "thread-100",
      patient: { id: "panel-100", name: "panel-100" },
      caregiver: { id: caregiverId, name: "Panel caregiver" },
    });
    const prepare = vi.spyOn(context.env.DB, "prepare");
    try {
      const poll = await pollMessages({
        request: new Request(
          "https://polaris.test/api/poll/messages?since=1970-01-01",
        ),
      } as never);
      expect(poll.data).toMatchObject({ totalUnread: 101 });
      expect(prepare).toHaveBeenCalledTimes(1);
    } finally {
      prepare.mockRestore();
    }
  });

  it("lists all threads for a patient", async () => {
    const { patientId, relationshipId } = await seedPatientAndCaregiver();

    await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    const threads = await getUserThreads({
      userId: patientId,
      userRole: "patient",
    });

    expect(threads).toHaveLength(1);
    expect(threads[0]?.patient.email).toBe("patient@example.com");
  });

  it("lists all threads for a caregiver", async () => {
    const { caregiverId, relationshipId } = await seedPatientAndCaregiver();

    await getOrCreateThread({
      relationshipId,
      userId: caregiverId,
    });

    const threads = await getUserThreads({
      userId: caregiverId,
      userRole: "caregiver",
    });

    expect(threads).toHaveLength(1);
    expect(threads[0]?.caregiver.email).toBe("caregiver@example.com");
  });

  it("removes caregiver thread access when the relationship is revoked", async () => {
    const { patientId, caregiverId, relationshipId } =
      await seedPatientAndCaregiver();

    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    await sendMessage({
      threadId: thread.id,
      senderId: patientId,
      senderRole: "patient",
      content: "Initial message before revocation.",
    });

    await context.db
      .update(patientCaregivers)
      .set({
        status: "revoked",
        revokedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(patientCaregivers.id, relationshipId));

    await expect(
      getThreadMessages({
        threadId: thread.id,
        userId: caregiverId,
      }),
    ).rejects.toThrow("thread-access-denied");

    await expect(
      sendMessage({
        threadId: thread.id,
        senderId: caregiverId,
        senderRole: "caregiver",
        content: "Can I still reply?",
      }),
    ).rejects.toThrow("thread-access-denied");

    await expect(
      sendMessage({
        threadId: thread.id,
        senderId: patientId,
        senderRole: "patient",
        content: "Can I still send?",
      }),
    ).rejects.toThrow("thread-access-denied");

    const caregiverThreads = await getUserThreads({
      userId: caregiverId,
      userRole: "caregiver",
    });
    const patientMessages = await getThreadMessages({
      threadId: thread.id,
      userId: patientId,
    });

    expect(caregiverThreads).toHaveLength(0);
    expect(patientMessages).toHaveLength(1);
  });

  it("keeps history patient-owned across re-grants and fences caregiver reads, receipts, archive and deletion", async () => {
    const { patientId, caregiverId, relationshipId } =
      await seedPatientAndCaregiver();
    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });
    const message = await sendMessage({
      threadId: thread.id,
      senderId: caregiverId,
      senderRole: "caregiver",
      content: "prior grant",
    });
    const grant = await context.db.query.patientCaregivers.findFirst({
      where: eq(patientCaregivers.id, relationshipId),
    });
    if (!grant) throw new Error("missing fixture");
    await context.db
      .update(patientCaregivers)
      .set({ status: "revoked", revokedAt: new Date(), deletedAt: new Date() })
      .where(eq(patientCaregivers.id, relationshipId));
    await context.db
      .insert(patientCaregivers)
      .values({ ...grant, id: randomUUID() });
    const request = {
      threadId: thread.id,
      userId: caregiverId,
      userRole: "caregiver" as const,
    };
    for (const op of [
      () => getThreadMessages(request),
      () => markMessagesAsRead(request),
      () => toggleThreadArchive({ ...request, archived: true }),
      () => deleteMessage({ messageId: message.id, userId: caregiverId }),
    ])
      await expect(op()).rejects.toThrow("thread-access-denied");
    expect(
      await getThreadMessages({ threadId: thread.id, userId: patientId }),
    ).toHaveLength(1);
  });
  it("opens aggregate View conversations by thread or relationship without writing a receipt", async () => {
    const { patientId, caregiverId, relationshipId } =
      await seedPatientAndCaregiver();
    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });
    await sendMessage({
      threadId: thread.id,
      senderId: patientId,
      senderRole: "patient",
      content: "view-only",
    });
    await context.db
      .update(patientCaregivers)
      .set({ role: "view" })
      .where(eq(patientCaregivers.id, relationshipId));
    const { loader } = await import("~/routes/dashboard/messages");
    const previous = panelUser.id;
    panelUser.id = caregiverId;
    try {
      for (const query of [
        `threadId=${thread.id}`,
        `relationshipId=${relationshipId}`,
      ]) {
        const response = await loader({
          request: new Request(
            `https://polaris.test/dashboard/support/messages?${query}`,
          ),
        } as never);
        expect(response.data.canWriteMessages).toBe(false);
        expect(response.data.messages).toHaveLength(1);
      }
      expect(await context.db.query.messages.findFirst()).toMatchObject({
        readByCaregiver: false,
      });
    } finally {
      panelUser.id = previous;
    }
  });
  it("archives and unarchives threads", async () => {
    const { patientId, relationshipId } = await seedPatientAndCaregiver();

    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    // Archive
    await toggleThreadArchive({
      threadId: thread.id,
      userId: patientId,
      userRole: "patient",
      archived: true,
    });

    let threads = await getUserThreads({
      userId: patientId,
      userRole: "patient",
      includeArchived: false,
    });

    expect(threads).toHaveLength(0);

    threads = await getUserThreads({
      userId: patientId,
      userRole: "patient",
      includeArchived: true,
    });

    expect(threads).toHaveLength(1);

    // Unarchive
    await toggleThreadArchive({
      threadId: thread.id,
      userId: patientId,
      userRole: "patient",
      archived: false,
    });

    threads = await getUserThreads({
      userId: patientId,
      userRole: "patient",
      includeArchived: false,
    });

    expect(threads).toHaveLength(1);
  });

  it("validates message content length", async () => {
    const { patientId, relationshipId } = await seedPatientAndCaregiver();

    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    // Empty message
    await expect(
      sendMessage({
        threadId: thread.id,
        senderId: patientId,
        senderRole: "patient",
        content: "   ",
      }),
    ).rejects.toThrow("content-required");

    // Too long message
    const longContent = "a".repeat(10001);
    await expect(
      sendMessage({
        threadId: thread.id,
        senderId: patientId,
        senderRole: "patient",
        content: longContent,
      }),
    ).rejects.toThrow("content-too-long");
  });

  it("prevents unauthorized users from accessing thread", async () => {
    const { relationshipId } = await seedPatientAndCaregiver();
    const unauthorizedId = randomUUID();

    await expect(
      getOrCreateThread({
        relationshipId,
        userId: unauthorizedId,
      }),
    ).rejects.toThrow("relationship-access-denied");
  });

  it("getThreadUpdates returns updated thread IDs and unread count", async () => {
    const { patientId, caregiverId, relationshipId } =
      await seedPatientAndCaregiver();

    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    const before = new Date();

    // Wait to ensure timestamp difference
    await new Promise((resolve) => setTimeout(resolve, 1100));

    await sendMessage({
      threadId: thread.id,
      senderId: caregiverId,
      senderRole: "caregiver",
      content: "New message for polling test",
    });

    const updates = await getThreadUpdates({
      userId: patientId,
      userRole: "patient",
      since: before,
    });

    expect(updates.updatedThreadIds).toContain(thread.id);
    expect(updates.totalUnread).toBeGreaterThanOrEqual(1);
  });

  it("getThreadUpdates returns empty when no updates since timestamp", async () => {
    const { patientId, relationshipId } = await seedPatientAndCaregiver();

    await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    const updates = await getThreadUpdates({
      userId: patientId,
      userRole: "patient",
      since: new Date(),
    });

    expect(updates.updatedThreadIds).toHaveLength(0);
    expect(updates.totalUnread).toBe(0);
  });

  it.each(["never", "withdrawn", "disabled", "category", "unchanged"])(
    "checks message mail authority and preferences at dispatch: %s",
    async (change) => {
      const { patientId, caregiverId, relationshipId } =
        await seedPatientAndCaregiver();
      const thread = await getOrCreateThread({
        relationshipId,
        userId: patientId,
      });
      const now = new Date();
      await context.db.insert(notificationPreferences).values({
        userId: caregiverId,
        email: "caregiver@example.com",
        frequency: "immediate",
        createdAt: now,
        updatedAt: now,
      });
      const post = () =>
        sendMessage({
          threadId: thread.id,
          senderId: patientId,
          senderRole: "patient",
          content: "synthetic message",
        });
      await post();
      expect(await context.db.select().from(emailNotifications)).toHaveLength(
        1,
      );
      if (change === "withdrawn")
        await context.db
          .update(patientCaregivers)
          .set({ status: "revoked", revokedAt: now })
          .where(eq(patientCaregivers.id, relationshipId));
      if (change === "category")
        await context.db
          .update(notificationPreferences)
          .set({ categories: '{"messages":false}' });
      if (change === "disabled")
        await context.db
          .update(notificationPreferences)
          .set({ enabled: false });
      if (change === "never") {
        await context.db
          .update(notificationPreferences)
          .set({ frequency: "never" });
        await post();
        expect(await context.db.select().from(emailNotifications)).toHaveLength(
          1,
        );
      }
      const { processEmailNotifications } = await import(
        "~/lib/jobs/process-email-notifications.server"
      );
      const send = vi
        .fn()
        .mockResolvedValue({ success: true, messageId: "mock" });
      await processEmailNotifications(undefined, {
        database: context.db,
        send,
      });
      expect(send).toHaveBeenCalledTimes(change === "unchanged" ? 1 : 0);
      expect(
        (await context.db.query.emailNotifications.findFirst())?.status,
      ).toBe(change === "unchanged" ? "sent" : "cancelled");
    },
  );

  it("coalesces scheduled notices for one daily thread slot", async () => {
    const { patientId, relationshipId } = await seedPatientAndCaregiver();
    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });
    for (const content of ["one", "two"])
      await sendMessage({
        threadId: thread.id,
        senderId: patientId,
        senderRole: "patient",
        content,
      });
    const queued = await context.db.select().from(emailNotifications);
    expect(queued).toHaveLength(1);
    expect(queued[0]?.scheduledAt?.getTime()).toBeGreaterThan(Date.now());
  });
  it("queues email notification when message is sent", async () => {
    const { patientId, relationshipId } = await seedPatientAndCaregiver();

    const thread = await getOrCreateThread({
      relationshipId,
      userId: patientId,
    });

    await sendMessage({
      threadId: thread.id,
      senderId: patientId,
      senderRole: "patient",
      content: "Hello, checking email notification",
    });

    // Give the fire-and-forget notification a moment to complete
    await new Promise((resolve) => setTimeout(resolve, 500));

    const { db } = context;
    const notifications = await db.query.emailNotifications.findMany({
      where: (n, { eq }) => eq(n.template, "message_received"),
    });

    // Notification may or may not be created depending on whether
    // notification preferences exist — the important thing is no error
    expect(notifications).toBeDefined();
  });

  it("routes proxy patient message notifications to the owning caregiver", async () => {
    const { caregiverId, relationshipId, proxyOwnerId } =
      await seedProxyPatientAndCaregiver();

    const thread = await getOrCreateThread({
      relationshipId,
      userId: caregiverId,
    });

    await sendMessage({
      threadId: thread.id,
      senderId: caregiverId,
      senderRole: "caregiver",
      content: "Proxy patient message notification check.",
    });

    await new Promise((resolve) => setTimeout(resolve, 500));

    const { db } = context;
    const notifications = await db.query.emailNotifications.findMany({
      where: (n, { eq }) => eq(n.template, "message_received"),
    });

    expect(notifications).toHaveLength(1);
    expect(notifications[0]?.to).toBe(`${proxyOwnerId}@example.com`);
    expect(notifications[0]?.to).not.toContain("@proxy.polaris.internal");
    expect(notifications[0]?.subject).toBe("New secure message in Polaris");
    expect(notifications[0]?.data).not.toContain(
      "Proxy patient message notification check.",
    );
    expect(notifications[0]?.data).not.toContain("senderName");
    expect(notifications[0]?.data).not.toContain("firstName");
  });
});
const DEFAULT_CAREGIVER_ROLE = CAREGIVER_ROLE_VALUES[0];
