import { DatabaseSync } from "node:sqlite";
import { and, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import { describe, expect, it } from "vitest";
import { todo } from "~/lib/database/schema";
import {
  hasTaskCompletionConflict,
  matchesTaskReceipt,
  type TaskMutationReceipt,
} from "~/lib/task-state";
import {
  activeTask,
  overdueTask,
  pendingTask,
  taskCompletionConflict,
  taskPreview,
  taskPreviewOrder,
  taskStateForColumn,
  taskStateForCompletion,
} from "~/lib/task-state.server";

function setup() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`CREATE TABLE todo (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL DEFAULT 'patient',
    completed INTEGER NOT NULL DEFAULT 0,
    "column" TEXT NOT NULL DEFAULT 'todo',
    due_date INTEGER,
    created_at INTEGER NOT NULL DEFAULT 0,
    deleted_at INTEGER
  )`);
  const db = drizzle(async (statement, params, method) => {
    const query = sqlite.prepare(statement);
    if (method === "run") {
      query.run(...params);
      return { rows: [] };
    }
    const rows = query.all(...params).map((record) => Object.values(record));
    return { rows: method === "get" ? (rows[0] ?? []) : rows };
  });
  const insert = (
    id: string,
    completed: boolean,
    column: string,
    due: number | null,
    deleted: number | null = null,
  ) =>
    sqlite
      .prepare(
        'INSERT INTO todo (id, completed, "column", due_date, deleted_at) VALUES (?, ?, ?, ?, ?)',
      )
      .run(id, Number(completed), column, due, deleted);
  return { db, insert };
}

describe("canonical task status", () => {
  it("maintains both fields for explicit check, board move, and reopen", async () => {
    const { db, insert } = setup();
    insert("task", false, "todo", 100);
    const state = async () =>
      (
        await db
          .select({ completed: todo.completed, column: todo.column })
          .from(todo)
          .where(eq(todo.id, "task"))
      )[0];
    const eligible = async () =>
      (await db.select({ id: todo.id }).from(todo).where(pendingTask))
        .length === 1;
    await db.update(todo).set(taskStateForCompletion(true)).where(activeTask);
    expect(await state()).toEqual({ completed: true, column: "done" });
    expect(await eligible()).toBe(false);
    await db
      .update(todo)
      .set(taskStateForColumn("in_progress"))
      .where(activeTask);
    expect(await state()).toEqual({ completed: false, column: "in_progress" });
    expect(await eligible()).toBe(true);
    // Independent concurrent commands can win in either order, but cannot split the fields.
    await Promise.all([
      db.update(todo).set(taskStateForColumn("done")).where(activeTask),
      db.update(todo).set(taskStateForCompletion(false)).where(activeTask),
    ]);
    const after = await state();
    if (!after) throw new Error("task missing after update");
    expect(hasTaskCompletionConflict(after.completed, after.column)).toBe(
      false,
    );
    await db.update(todo).set({ deletedAt: new Date() }).where(activeTask);
    expect(await eligible()).toBe(false);
  });

  it("keeps historical conflicts visible and out of reminders without migration", async () => {
    const { db, insert } = setup();
    insert("old", false, "done", 100);
    insert("reverse", true, "todo", 100);
    expect(
      await db.select({ id: todo.id }).from(todo).where(pendingTask),
    ).toEqual([]);
    expect(
      (
        await db
          .select({ id: todo.id })
          .from(todo)
          .where(and(activeTask, taskCompletionConflict))
      ).map((r) => r.id),
    ).toEqual(["old", "reverse"]);
    await db
      .update(todo)
      .set(taskStateForColumn("todo"))
      .where(eq(todo.id, "old"));
    expect(
      await db.select({ id: todo.id }).from(todo).where(pendingTask),
    ).toEqual([{ id: "old" }]);
  });

  it("counts all open tasks using epoch seconds and prioritizes past-due active work", async () => {
    const { db, insert } = setup();
    for (let i = 1; i <= 6; i++) insert(`complete-${i}`, true, "done", 200 + i);
    insert("overdue", false, "in_progress", 99);
    insert("future", false, "todo", 101);
    insert("undated", false, "todo", null);
    insert("deleted", false, "todo", 1, 98);
    const asOf = new Date(100_000);
    expect(
      await db
        .select({
          pending: sql<number>`sum(case when ${pendingTask} then 1 else 0 end)`,
          overdue: sql<number>`sum(case when ${overdueTask(asOf)} then 1 else 0 end)`,
        })
        .from(todo)
        .where(activeTask),
    ).toEqual([{ pending: 3, overdue: 1 }]);
    expect(
      (
        await db
          .select({ id: todo.id })
          .from(todo)
          .where(taskPreview)
          .orderBy(...taskPreviewOrder)
          .limit(6)
      ).map((r) => r.id),
    ).toEqual(["overdue", "future", "undated"]);
  });
});

describe("task dialog receipt scope", () => {
  it("permits only the matching patient, task and operation to close a form", () => {
    const receipt: TaskMutationReceipt = {
      status: "success",
      intent: "update-task",
      operationId: "save-one",
      patientId: "patient-a",
      taskId: "task-a",
    };
    expect(matchesTaskReceipt(receipt, receipt)).toBe(true);
    expect(matchesTaskReceipt(receipt, { ...receipt, taskId: "task-b" })).toBe(
      false,
    );
    expect(
      matchesTaskReceipt(receipt, { ...receipt, patientId: "patient-b" }),
    ).toBe(false);
    expect(
      matchesTaskReceipt(receipt, { ...receipt, operationId: "save-two" }),
    ).toBe(false);
    expect(matchesTaskReceipt(receipt, { ...receipt, operationId: null })).toBe(
      false,
    );
  });
});
