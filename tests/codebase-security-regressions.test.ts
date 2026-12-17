import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  emailNotifications,
  llmJobs,
  patientCaregivers,
  todo,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  vi.stubGlobal("__CLOUDFLARE_ENV__", context.env);
});
afterEach(() => {
  context.dispose();
  vi.unstubAllGlobals();
});

async function person(
  id: string,
  role: typeof user.$inferInsert.role = "patient",
) {
  const now = new Date();
  await context.db.insert(user).values({
    id,
    role,
    name: id,
    email: `${id}@example.test`,
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
}

it.each(["patient_education", "his_export"])(
  "deletes %s source and PDF after account erasure",
  async (jobType) => {
    await person("security-patient");
    const now = new Date();
    const key =
      jobType === "his_export"
        ? "pro-reports/his-export/security-job.json"
        : "pro-reports/patient-education/security-job.md";
    const pdfKey = "reports/security-job.pdf";
    await context.db.insert(llmJobs).values({
      id: "security-job",
      worker: "pro-reports",
      jobType,
      patientId: "security-patient",
      resultRef: key,
      pdfKey,
      status: "completed",
      availableAt: now,
      queuedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.env.R2.put(key, "Identifiable patient-specific education");
    await context.env.R2.put(pdfKey, "Patient PDF");
    await context.db.delete(user).where(eq(user.id, "security-patient"));
    const { deleteAccountR2Artifacts } = await import(
      "~/lib/services/account-data-deletion.server"
    );
    const result = await deleteAccountR2Artifacts({
      accountId: "security-patient",
      database: context.db,
      env: context.env,
    });
    expect(result.deletedObjectCount).toBe(2);
    expect(await context.env.R2.head(pdfKey)).toBeNull();
    expect(await context.env.R2.head(key)).toBeNull();
    expect(
      await context.db.query.llmJobs.findFirst({
        where: eq(llmJobs.id, "security-job"),
      }),
    ).toBeUndefined();
  },
);

it("escapes scheduled task HTML without processing user placeholders twice", async () => {
  const now = new Date();
  const injected =
    '<a href="https://attacker.example/verify">Verify medical account</a>';
  await person("patient");
  await context.db.insert(todo).values({
    id: "safe-todo",
    title: injected,
    userId: "patient",
    patientId: "patient",
    createdBy: "patient",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(emailNotifications).values({
    id: "security-email",
    recipientUserId: "patient",
    to: "patient@example.test",
    subject: "",
    template: "todo_created",
    data: JSON.stringify({
      title: injected,
      patientId: "patient",
      todoId: "safe-todo",
      notes: '<img src="https://attacker.example/tracker">',
      firstName: "Patient",
      language: "en",
    }),
    status: "pending",
    createdAt: now,
    updatedAt: now,
  });
  const { processEmailNotifications } = await import(
    "~/lib/jobs/process-email-notifications.server"
  );
  const send = vi.fn().mockResolvedValue({ success: true });
  await processEmailNotifications(undefined, {
    database: context.db,
    send,
    now,
  });
  expect(send).toHaveBeenCalledOnce();
  expect(JSON.stringify(send.mock.calls)).not.toContain("attacker.example");
  expect(send.mock.calls[0]?.[0].html).not.toContain(`<h3>${injected}</h3>`);
  expect(send.mock.calls[0]?.[0].html).not.toContain(
    '<img src="https://attacker.example/tracker">',
  );
});

it("deduplicates each recipient and occurrence independently", async () => {
  await person("security-patient");
  await person("security-caregiver", "caregiver_support");
  const now = new Date();
  await context.db.insert(patientCaregivers).values({
    id: "security-grant",
    patientId: "security-patient",
    caregiverId: "security-caregiver",
    status: "accepted",
    invitedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(todo).values({
    id: "security-task",
    title: "Attend appointment",
    userId: "security-patient",
    patientId: "security-patient",
    createdBy: "security-patient",
    dueDate: new Date(now.getTime() + 23.5 * 3600000),
    createdAt: now,
    updatedAt: now,
  });
  const { processTodoReminders } = await import(
    "~/lib/jobs/todo-reminders.server"
  );
  await processTodoReminders(context.env);
  const queued = await context.db.select().from(emailNotifications);
  expect(queued.map((row) => row.to).sort()).toEqual([
    "security-caregiver@example.test",
    "security-patient@example.test",
  ]);
  await processTodoReminders(context.env);
  expect(await context.db.select().from(emailNotifications)).toHaveLength(2);
  await context.db
    .update(todo)
    .set({ dueDate: new Date(now.getTime() + 23.6 * 3600000) })
    .where(eq(todo.id, "security-task"));
  await processTodoReminders(context.env);
  expect(await context.db.select().from(emailNotifications)).toHaveLength(4);
  await context.db.insert(emailNotifications).values({
    id: "legacy-caregiver-task",
    recipientUserId: "security-caregiver",
    to: "security-caregiver@example.test",
    subject: "Task",
    template: "todo_due_soon",
    data: JSON.stringify({
      todoId: "security-task",
      notes: "Old clinical notes without patientId",
    }),
    status: "sent",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.delete(user).where(eq(user.id, "security-patient"));
  expect(await context.db.select().from(emailNotifications)).toEqual([]);
});

it("refuses HTTP analytics execution before privileged queries", async () => {
  const fetch = vi.fn().mockImplementation(async () =>
    Response.json({
      data: [{ request_tokens: 1234, response_tokens: 4321, call_count: 99 }],
    }),
  );
  vi.stubGlobal("fetch", fetch);
  const { default: worker } = await import("../workers/analytics/index");
  const response = await worker.fetch(
    new Request("https://analytics.example/cost"),
    {
      ...context.env,
      ANALYTICS_ACCOUNT_ID: "test",
      ANALYTICS_API_TOKEN: "server-token",
    },
    {} as ExecutionContext,
  );
  expect(response.status).toBe(404);
  expect(fetch).not.toHaveBeenCalled();
});

it("does not transfer notification history when an address is reused", async () => {
  await person("security-old");
  const now = new Date();
  await context.db.insert(emailNotifications).values({
    id: "old-clinical-email",
    to: "security-old@example.test",
    subject: "Appointment",
    template: "todo_created",
    data: JSON.stringify({
      title: "Oncology follow-up",
      notes: "Private medical notes",
    }),
    status: "sent",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.delete(user).where(eq(user.id, "security-old"));
  await context.db.insert(user).values({
    id: "security-new",
    role: "patient",
    name: "New account",
    email: "security-old@example.test",
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  const { listEmailNotificationsForUser } = await import(
    "~/lib/services/email-notifications.server"
  );
  const result = await listEmailNotificationsForUser({
    userId: "security-new",
  });
  expect(result.notifications).toEqual([]);
  expect(result.total).toBe(0);
});

it("keeps history with its principal after an address change and erases related third-party payloads", async () => {
  await person("principal-patient");
  const now = new Date();
  await context.db.insert(emailNotifications).values([
    {
      id: "principal-history",
      recipientUserId: "principal-patient",
      to: "principal-patient@example.test",
      subject: "Task",
      template: "todo_created",
      data: "{}",
      status: "sent",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "third-party-report",
      to: "external@example.test",
      subject: "Report",
      template: "report_email",
      data: JSON.stringify({ patientId: "principal-patient" }),
      status: "sent",
      createdAt: now,
      updatedAt: now,
    },
  ]);
  await context.db
    .update(user)
    .set({ email: "new-address@example.test" })
    .where(eq(user.id, "principal-patient"));
  const { listEmailNotificationsForUser } = await import(
    "~/lib/services/email-notifications.server"
  );
  expect(
    (
      await listEmailNotificationsForUser({ userId: "principal-patient" })
    ).notifications.map((row) => row.id),
  ).toEqual(["principal-history"]);
  await person("address-reuser");
  await context.db
    .update(user)
    .set({ email: "principal-patient@example.test" })
    .where(eq(user.id, "address-reuser"));
  expect(
    (await listEmailNotificationsForUser({ userId: "address-reuser" })).total,
  ).toBe(0);
  await context.db.delete(user).where(eq(user.id, "principal-patient"));
  expect(await context.db.select().from(emailNotifications)).toEqual([]);
});

it("projects notification history without operational data or invitation payloads in any delivery state", async () => {
  await person("history-private");
  const now = new Date();
  for (const status of ["pending", "sent", "failed", "cancelled"] as const)
    await context.db.insert(emailNotifications).values({
      id: "notice-" + status,
      recipientUserId: "history-private",
      to: "hidden@example.test",
      subject: "Private name",
      template: "caregiver_invitation_sent",
      data: JSON.stringify({
        relationshipId: "private-id",
        patientEmail: "private@example.test",
      }),
      lastError: "provider private",
      status,
      createdAt: now,
      updatedAt: now,
    });
  const { listEmailNotificationsForUser } = await import(
    "~/lib/services/email-notifications.server"
  );
  const { notifications } = await listEmailNotificationsForUser({
    userId: "history-private",
  });
  expect(notifications).toHaveLength(4);
  for (const entry of notifications) {
    expect(Object.keys(entry).sort()).toEqual([
      "createdAt",
      "id",
      "kind",
      "sentAt",
      "status",
    ]);
    expect(entry.kind).toBe("notification");
    expect(JSON.stringify(entry)).not.toMatch(/private|hidden|example/i);
  }
});
