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
import { emailNotifications, user } from "~/lib/database/schema";
import { es } from "~/lib/i18n/locales/es";
import {
  createEmailService,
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

    await service.sendTemplatedEmail(
      "patient@example.com",
      "todo_created",
      {
        firstName: "Pat",
        title: "Book CT",
        todosUrl: "https://polaris.test/todos",
      },
      { language: "es" },
    );

    expect(sendMock).toHaveBeenCalledOnce();
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "patient@example.com",
        subject: es.emails.taskReminder.created.subject.replace(
          "{title}",
          "Book CT",
        ),
        html: expect.stringContaining(es.emails.taskReminder.created.heading),
        text: expect.stringContaining(es.emails.taskReminder.common.cta),
      }),
    );

    const stored = await context.db.query.emailNotifications.findFirst({
      where: eq(emailNotifications.to, "patient@example.com"),
    });
    const rawStored = await context.env.DB.prepare(`
      SELECT created_at
      FROM email_notifications
      WHERE "to" = ?1
    `)
      .bind("patient@example.com")
      .first<{ created_at: unknown }>();

    expect(stored?.status).toBe("sent");
    expect(stored?.subject).toBe(
      es.emails.taskReminder.created.subject.replace("{title}", "Book CT"),
    );
    expect(stored?.createdAt).toBeInstanceOf(Date);
    expect(rawStored?.created_at).toEqual(expect.any(Number));
  });

  it("escapes HTML variables and rejects unsafe template URLs", async () => {
    const sendMock = vi.fn().mockResolvedValue({ messageId: "email-safe" });
    runtime.__CLOUDFLARE_ENV__ = {
      ...context.env,
      EMAIL: { send: sendMock } as SendEmailBinding,
      EMAIL_SENDER_NAME: "Polaris Health",
      EMAIL_SENDER_ADDRESS: "support@example.com",
    } as Env;

    const service = createEmailService(runtime.__CLOUDFLARE_ENV__);
    await service.sendTemplatedEmail(
      "patient@example.com",
      "todo_created",
      {
        firstName: "Pat",
        title: '<img src="https://tracker.example/pixel">',
        notes: "<script>alert(1)</script>",
        todosUrl: "javascript:alert(1)",
      },
      { language: "en" },
    );

    const sent = vi.mocked(sendMock).mock.calls[0]?.[0];
    expect(sent?.html).toContain("&lt;img");
    expect(sent?.html).toContain("&lt;script&gt;");
    expect(sent?.html).not.toContain("<img");
    expect(sent?.html).not.toContain("javascript:");
    expect(sent?.html).toContain('href="#"');
  });
});
