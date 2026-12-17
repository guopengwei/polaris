import { asc, desc, eq, isNull, lt, ne, sql } from "drizzle-orm";
import { todo } from "~/lib/database/schema";
import type { SupportTaskColumnValue } from "~/lib/types/support";

export const activeTask = isNull(todo.deletedAt);
export const pendingTask = sql`(${activeTask} AND ${eq(todo.completed, false)} AND ${ne(todo.column, "done")})`;
export const taskCompletionConflict = sql`(${todo.completed} = 1) <> (${todo.column} = 'done')`;

/** Update both compatibility fields in the same SQL statement. */
export function taskStateForColumn(column: SupportTaskColumnValue) {
  return { column, completed: column === "done" };
}

export function taskStateForCompletion(completed: boolean | null) {
  const next =
    completed === null
      ? sql`CASE WHEN ${todo.completed} = 0 THEN 1 ELSE 0 END`
      : sql`${completed ? 1 : 0}`;
  return {
    completed: completed ?? next,
    column: sql`CASE
      WHEN (${next}) = 1 THEN 'done'
      WHEN ${todo.column} = 'in_progress' AND ${todo.completed} = 0 THEN 'in_progress'
      ELSE 'todo'
    END`,
  };
}

/** Null is not overdue. Pass a Date so the schema encodes Unix seconds. */
export const overdueTask = (asOf: Date) =>
  sql`(${pendingTask} AND ${lt(todo.dueDate, asOf)})`;
export const taskPreview = sql`(${activeTask} AND (${pendingTask} OR ${taskCompletionConflict}))`;
export const taskPreviewOrder = [
  sql`CASE WHEN ${pendingTask} THEN 0 ELSE 1 END`,
  sql`${todo.dueDate} IS NULL`,
  asc(todo.dueDate),
  desc(todo.createdAt),
  asc(todo.id),
];
