import { randomUUID } from "node:crypto";
import type { Env, SendEmailBinding } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { CAREGIVER_ROLE_VALUES } from "~/lib/constants/roles";
import { emailNotifications, todo, user } from "~/lib/database/schema";
import { es } from "~/lib/i18n/locales/es";
import {
  createEmailService,
  renderEmailNotification,
  resolveNotificationRecipient,
  resolveNotificationRecipientUser,
} from "~/lib/services/email-notifications.server";
import { createTestContext } from "./utils/test-env";

describe("email notification recipient resolution", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeAll(async () => {
    context = await createTestContext();
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(async () => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    await context.db.delete(emailNotifications).run();
    await context.db.delete(user).run();
  });

  async function seedCaregiver() {
    const caregiverId = randomUUID();

    await context.db.insert(user).values({
      id: caregiverId,
      email: `${caregiverId}@example.com`,
      name: "Caregiver",
      emailVerified: true,
      image: null,
      role: CAREGIVER_ROLE_VALUES[0],
      preferredLanguage: "en",
      isProxy: false,
      proxyOwnerId: null,
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return caregiverId;
  }

  async function seedPatient() {
    const patientId = randomUUID();

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      preferredLanguage: "en",
      isProxy: false,
      proxyOwnerId: null,
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return patientId;
  }

  it("returns the patient recipient for regular patient accounts", async () => {
    const patientId = await seedPatient();

    const recipient = await resolveNotificationRecipientUser(patientId);

    expect(recipient).toMatchObject({
      userId: patientId,
      isProxyTarget: false,
      name: "Patient",
    });
    expect(recipient?.email).toContain("@example.com");
  });

  it("routes proxy patient notifications to the owning caregiver", async () => {
    const caregiverId = await seedCaregiver();
    const proxyPatientId = randomUUID();

    await context.db.insert(user).values({
      id: proxyPatientId,
      email: `proxy-${proxyPatientId}@proxy.polaris.internal`,
      name: "Proxy Patient",
      emailVerified: false,
      image: null,
      role: "patient",
      preferredLanguage: "en",
      isProxy: true,
      proxyOwnerId: caregiverId,
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const recipient = await resolveNotificationRecipientUser(proxyPatientId);
    const email = await resolveNotificationRecipient(proxyPatientId);

    expect(recipient).toMatchObject({
      userId: caregiverId,
      name: "Caregiver",
      isProxyTarget: true,
    });
    expect(email).toBe(`${caregiverId}@example.com`);
  });

  it("returns null when the patient does not exist", async () => {
    const email = await resolveNotificationRecipient(randomUUID());
    expect(email).toBeNull();
  });

  it("renders a templated email in the released requested locale", async () => {
    const sendMock = vi.fn().mockResolvedValue({ messageId: "email-3" });
    runtime.__CLOUDFLARE_ENV__ = {
      ...context.env,
      EMAIL: { send: sendMock } as SendEmailBinding,
      EMAIL_SENDER_NAME: "Polaris Health",
      EMAIL_SENDER_ADDRESS: "support@example.com",
    } as Env;

    const service = createEmailService(runtime.__CLOUDFLARE_ENV__);
    const patientId = await seedPatient();
    const email = `${patientId}@example.com`;
    const at = new Date();
    await context.db.insert(todo).values({
      id: "safe-task",
      userId: patientId,
      patientId,
      createdBy: patientId,
      title: "Book CT",
      createdAt: at,
      updatedAt: at,
    });

    await service.sendTemplatedEmail(
      email,
      "todo_created",
      {
        firstName: "Pat",
        patientId,
        todoId: "safe-task",
        title: "Book CT",
        todosUrl: "https://polaris.test/todos",
      },
      { language: "es", recipientUserId: patientId },
    );

    expect(sendMock).toHaveBeenCalledOnce();
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: email,
        subject: es.emails.taskReminder.created.heading,
        html: expect.stringContaining(es.emails.taskReminder.created.heading),
        text: expect.stringContaining(es.emails.taskReminder.common.cta),
      }),
    );

    const stored = await context.db.query.emailNotifications.findFirst({
      where: eq(emailNotifications.to, email),
    });
    const rawStored = await context.env.DB.prepare(`
      SELECT created_at
      FROM email_notifications
      WHERE "to" = ?1
    `)
      .bind(email)
      .first<{ created_at: unknown }>();

    expect(stored?.status).toBe("sent");
    expect(stored?.subject).toBe("");
    expect(stored?.data).not.toContain("Book CT");
    expect(JSON.stringify(sendMock.mock.calls)).not.toContain("Book CT");
    expect(stored?.createdAt).toBeInstanceOf(Date);
    expect(rawStored?.created_at).toEqual(expect.any(Number));
  });

  it("escapes HTML variables and rejects unsafe template URLs", async () => {
    const sent = {
      html: renderEmailNotification("todo_created", "en", {
        firstName: "Pat",
        title: '<img src="https://tracker.example/pixel">',
        notes: "<script>alert(1)</script>",
        todosUrl: "javascript:alert(1)",
      })?.htmlBody,
    };
    expect(sent?.html).toContain("&lt;img");
    expect(sent?.html).toContain("&lt;script&gt;");
    expect(sent?.html).not.toContain("<img");
    expect(sent?.html).not.toContain("javascript:");
    expect(sent?.html).toContain('href="#"');
  });

  it.each(["receipt", "lost response"])(
    "shares one lease with cron after an immediate %s",
    async (kind) => {
      const competitor = vi.fn();
      const { processEmailNotifications } = await import(
        "~/lib/jobs/process-email-notifications.server"
      );
      const send = vi.fn(async () => {
        await processEmailNotifications(context.env, { send: competitor });
        if (kind === "lost response")
          throw new Error("provider response unavailable");
        return { messageId: "known" };
      });
      const env = { ...context.env, EMAIL: { send } } as Env;
      await createEmailService(env).sendTemplatedEmail(
        "recipient@example.test",
        "appointment_reminder",
        { title: "Test" },
      );
      await processEmailNotifications(env, { send: competitor });
      expect(send).toHaveBeenCalledTimes(1);
      expect(competitor).not.toHaveBeenCalled();
      expect(
        await context.db.query.emailNotifications.findFirst(),
      ).toMatchObject(
        kind === "lost response"
          ? { status: "submitting", providerMessageId: null }
          : { status: "sent", providerMessageId: "known" },
      );
    },
  );
});
