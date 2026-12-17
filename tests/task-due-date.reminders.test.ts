import { expect, it, vi } from "vitest";
import { emailNotifications, todo, user } from "~/lib/database/schema";
import { processTodoReminders } from "~/lib/jobs/todo-reminders.server";
import {
  parseTaskDueDate,
  readSupportTaskDueDatePatch,
} from "~/lib/task-due-date";
import { createTestContext } from "./utils/test-env";

it("preserves a local due instant through unrelated metadata edits and both reminder windows", async () => {
  const context = await createTestContext({ seed: false });
  try {
    const dueDate = parseTaskDueDate("2027-01-02T09:00", "Asia/Shanghai");
    const created = new Date("2026-12-30T00:00:00Z");
    await context.db.insert(user).values({
      id: "synthetic-fixture",
      name: "Fixture",
      email: "fixture@example.test",
      emailVerified: true,
      role: "patient",
      createdAt: created,
      updatedAt: created,
    });
    await context.db.insert(todo).values({
      id: "task-fixture",
      title: "Synthetic task",
      userId: "synthetic-fixture",
      patientId: "synthetic-fixture",
      createdBy: "synthetic-fixture",
      dueDate,
      createdAt: created,
      updatedAt: created,
    });
    const titleOnly = new FormData();
    titleOnly.set("title", "Changed synthetic task");
    const patch = readSupportTaskDueDatePatch(titleOnly);
    expect(patch).toEqual({ ok: true, value: undefined });
    if (!patch.ok) throw new Error("Expected an unchanged due date");
    await context.db
      .update(todo)
      .set({ title: "Changed synthetic task", dueDate: patch.value });
    expect(
      (await context.db.select().from(todo))[0]?.dueDate?.toISOString(),
    ).toBe("2027-01-02T01:00:00.000Z");

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-01T00:59:59Z"));
    await processTodoReminders(context.env);
    expect(await context.db.select().from(emailNotifications)).toHaveLength(0);

    vi.setSystemTime(new Date("2027-01-01T01:00:00Z"));
    await processTodoReminders(context.env);
    expect(
      (await context.db.select().from(emailNotifications)).map(
        ({ template }) => template,
      ),
    ).toEqual(["todo_due_soon"]);

    vi.setSystemTime(new Date("2027-01-02T00:00:00Z"));
    await processTodoReminders(context.env);
    await processTodoReminders(context.env);
    expect(
      (await context.db.select().from(emailNotifications))
        .map(({ template }) => template)
        .sort(),
    ).toEqual(["todo_due_soon", "todo_due_urgent"]);
  } finally {
    vi.useRealTimers();
    context.dispose();
  }
});
