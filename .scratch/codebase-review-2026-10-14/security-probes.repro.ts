import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { emailNotifications, llmJobs, patientCaregivers, todo, user } from "~/lib/database/schema";
import { createTestContext } from "../../tests/utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  (globalThis as any).__CLOUDFLARE_ENV__ = context.env;
});
afterEach(() => { context.dispose(); delete (globalThis as any).__CLOUDFLARE_ENV__; vi.unstubAllGlobals(); });

async function person(id: string, role = "patient") {
  const now = new Date();
  await context.db.insert(user).values({ id, role, name: id, email: `${id}@example.test`, emailVerified: true, createdAt: now, updatedAt: now });
}

it("reproduces professional report source retained after completed account erasure", async () => {
  await person("security-patient");
  const now = new Date();
  const key = "pro-reports/patient-education/security-job.md";
  const pdfKey = "reports/security-job.pdf";
  await context.db.insert(llmJobs).values({ id: "security-job", worker: "pro-reports", jobType: "patient_education", patientId: "security-patient", resultRef: key, pdfKey, status: "completed", availableAt: now, queuedAt: now, createdAt: now, updatedAt: now });
  await context.env.R2.put(key, "Identifiable patient-specific education");
  await context.env.R2.put(pdfKey, "Patient PDF");
  await context.db.delete(user).where(eq(user.id, "security-patient"));
  const { deleteAccountR2Artifacts } = await import("~/lib/services/account-data-deletion.server");
  const result = await deleteAccountR2Artifacts({ accountId: "security-patient", database: context.db, env: context.env });
  expect(result.deletedObjectCount).toBe(1);
  expect(await context.env.R2.head(pdfKey)).toBeNull();
  expect(await context.env.R2.head(key)).not.toBeNull();
  expect(await context.db.query.llmJobs.findFirst({ where: eq(llmJobs.id, "security-job") })).toBeUndefined();
});

it("reproduces unescaped HTML in scheduled task email", async () => {
  const now = new Date();
  const injected = '<a href="https://attacker.example/verify">Verify medical account</a>';
  await context.db.insert(emailNotifications).values({ id: "security-email", to: "patient@example.test", subject: "", template: "todo_created", data: JSON.stringify({ title: injected, notes: '<img src="https://attacker.example/tracker">', firstName: "Patient", language: "en" }), status: "pending", createdAt: now, updatedAt: now });
  const { processEmailNotifications } = await import("~/lib/jobs/process-email-notifications.server");
  const send = vi.fn().mockResolvedValue({ success: true });
  await processEmailNotifications(undefined, { database: context.db, send, now });
  expect(send).toHaveBeenCalledOnce();
  expect(send.mock.calls[0][0].html).toContain(`<h3>${injected}</h3>`);
  expect(send.mock.calls[0][0].html).toContain('<img src="https://attacker.example/tracker">');
});

it("reproduces patient reminder suppressing every caregiver recipient", async () => {
  await person("security-patient");
  await person("security-caregiver", "caregiver_family");
  const now = new Date();
  await context.db.insert(patientCaregivers).values({ id: "security-grant", patientId: "security-patient", caregiverId: "security-caregiver", status: "accepted", invitedAt: now, createdAt: now, updatedAt: now });
  await context.db.insert(todo).values({ id: "security-task", title: "Attend appointment", userId: "security-patient", patientId: "security-patient", createdBy: "security-patient", dueDate: new Date(now.getTime() + 23.5 * 3600000), createdAt: now, updatedAt: now });
  const { processTodoReminders } = await import("~/lib/jobs/todo-reminders.server");
  await processTodoReminders(context.env);
  const queued = await context.db.select().from(emailNotifications);
  expect(queued.map(row => row.to)).toEqual(["security-patient@example.test"]);
});

it("reproduces unauthenticated analytics fetch invoking privileged queries", async () => {
  const fetch = vi.fn().mockImplementation(async () => Response.json({ data: [{ request_tokens: 1234, response_tokens: 4321, call_count: 99 }] }));
  vi.stubGlobal("fetch", fetch);
  const { default: worker } = await import("../../workers/analytics/index");
  const response = await worker.fetch(new Request("https://analytics.example/cost"), { ...context.env, ANALYTICS_ACCOUNT_ID: "test", ANALYTICS_API_TOKEN: "server-token" }, {} as ExecutionContext);
  expect(response.status).toBe(200);
  expect(fetch).toHaveBeenCalledTimes(4);
  expect((await response.json() as any).summary.usage.gemini.call_count).toBe(99);
});

it("reproduces notification history transfer when a deleted account email is reused", async () => {
  await person("security-old");
  const now = new Date();
  await context.db.insert(emailNotifications).values({ id: "old-clinical-email", to: "security-old@example.test", subject: "Appointment", template: "todo_created", data: JSON.stringify({ title: "Oncology follow-up", notes: "Private medical notes" }), status: "sent", createdAt: now, updatedAt: now });
  await context.db.delete(user).where(eq(user.id, "security-old"));
  await context.db.insert(user).values({ id: "security-new", role: "patient", name: "New account", email: "security-old@example.test", emailVerified: true, createdAt: now, updatedAt: now });
  const { listEmailNotificationsForUser } = await import("~/lib/services/email-notifications.server");
  const result = await listEmailNotificationsForUser({ userId: "security-new" });
  expect(result.notifications[0].data?.notes).toBe("Private medical notes");
});
