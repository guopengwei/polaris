import { and, asc, eq, sql } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import { todo, user as users } from "~/lib/database/schema";
import { logTaskActivity } from "~/lib/services/task-activity.server";
import { hasTaskCompletionConflict } from "~/lib/task-state";
import { activeTask, taskStateForColumn } from "~/lib/task-state.server";
import type {
  SupportTaskColumnValue,
  SupportTaskItem,
} from "~/lib/types/support";
export type SupportTaskItemsByColumn = Record<
  SupportTaskColumnValue,
  SupportTaskItem[]
>;

export async function getSupportPatientTasks(
  patientId: string,
): Promise<SupportTaskItemsByColumn> {
  const rows = await db
    .select({
      id: todo.id,
      title: todo.title,
      description: todo.notes,
      dueDate: todo.dueDate,
      priority: todo.priority,
      column: todo.column,
      completed: todo.completed,
      position: todo.position,
      assigneeId: todo.assigneeId,
      assigneeName: users.name,
    })
    .from(todo)
    .leftJoin(users, eq(todo.assigneeId, users.id))
    .where(and(eq(todo.patientId, patientId), activeTask))
    .orderBy(
      asc(todo.column),
      asc(todo.position),
      asc(todo.dueDate),
      asc(todo.createdAt),
    );

  const grouped: SupportTaskItemsByColumn = {
    todo: [],
    in_progress: [],
    done: [],
  };
  for (const row of rows) {
    const column = normalizeColumn(row.column);
    grouped[column].push({
      id: row.id,
      title: row.title,
      completionConflict: hasTaskCompletionConflict(row.completed, column),
      description: row.description ?? null,
      dueDate: iso(row.dueDate),
      priority: normalizePriority(row.priority),
      position: row.position ?? 0,
      assignee: row.assigneeId
        ? {
            id: row.assigneeId,
            name: row.assigneeName ?? null,
          }
        : null,
    });
  }

  return grouped;
}

export async function createSupportTask({
  patientId,
  column,
  title,
  createdBy,
  assigneeId,
}: {
  patientId: string;
  column: SupportTaskColumnValue;
  title: string;
  createdBy: string;
  assigneeId: string | null;
}) {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    throw new Error("title-required");
  }
  const now = new Date();
  const position = await getNextPosition(patientId, column);
  const taskId = crypto.randomUUID();

  await db.insert(todo).values({
    id: taskId,
    title: trimmedTitle,
    userId: patientId,
    patientId,
    createdBy,
    ...taskStateForColumn(column),
    position,
    assigneeId,
    createdAt: now,
    updatedAt: now,
  });

  // Log activity
  await logTaskActivity({
    taskId,
    patientId,
    actorId: createdBy,
    action: "task_created",
    newValue: trimmedTitle,
  });
  return taskId;
}

export async function moveSupportTask({
  patientId,
  taskId,
  column,
  beforeTaskId,
  actorId,
}: {
  patientId: string;
  taskId: string;
  column: SupportTaskColumnValue;
  beforeTaskId?: string | null;
  actorId?: string;
}) {
  const existingTask = await db.query.todo.findFirst({
    columns: {
      id: true,
      column: true,
      createdBy: true,
    },
    where: and(eq(todo.id, taskId), eq(todo.patientId, patientId), activeTask),
  });
  if (!existingTask) {
    throw new Error("task-not-found");
  }

  const now = new Date();
  const previousColumn = normalizeColumn(existingTask.column);

  const [updated] = await db
    .update(todo)
    .set({ ...taskStateForColumn(column), updatedAt: now })
    .where(and(eq(todo.id, taskId), eq(todo.patientId, patientId), activeTask))
    .returning({ id: todo.id });
  if (!updated) throw new Error("task-not-found");

  await resequenceColumn(patientId, column, taskId, beforeTaskId);

  if (previousColumn !== column) {
    await resequenceColumn(patientId, previousColumn);

    // Log column move activity
    await logTaskActivity({
      taskId,
      patientId,
      actorId: actorId ?? existingTask.createdBy,
      action: "task_moved",
      oldValue: previousColumn,
      newValue: column,
    });
  }
}

export async function updateSupportTaskMetadata({
  patientId,
  taskId,
  dueDate,
  assigneeId,
  title,
  description,
  priority,
  actorId,
}: {
  patientId: string;
  taskId: string;
  dueDate?: Date | null;
  assigneeId?: string | null;
  title?: string;
  description?: string | null;
  priority?: SupportTaskItem["priority"];
  actorId?: string;
}) {
  // Get current task state for logging
  const currentTask = await db.query.todo.findFirst({
    columns: {
      title: true,
      notes: true,
      dueDate: true,
      assigneeId: true,
      priority: true,
      createdBy: true,
    },
    where: and(eq(todo.id, taskId), eq(todo.patientId, patientId), activeTask),
  });

  if (!currentTask) {
    throw new Error("task-not-found");
  }

  const updates: Partial<typeof todo.$inferInsert> = {
    updatedAt: new Date(),
  };
  const actor = actorId ?? currentTask.createdBy;

  // Track field changes
  const fieldChanges: Array<{
    field: string;
    oldValue: string;
    newValue: string;
  }> = [];

  if (typeof dueDate !== "undefined") {
    updates.dueDate = dueDate;
    fieldChanges.push({
      field: "dueDate",
      oldValue: currentTask.dueDate ? currentTask.dueDate.toISOString() : "",
      newValue: dueDate ? dueDate.toISOString() : "",
    });
  }
  if (typeof assigneeId !== "undefined") {
    updates.assigneeId = assigneeId;
    fieldChanges.push({
      field: "assigneeId",
      oldValue: currentTask.assigneeId ?? "",
      newValue: assigneeId ?? "",
    });
  }
  if (typeof title !== "undefined") {
    updates.title = title;
    fieldChanges.push({
      field: "title",
      oldValue: currentTask.title,
      newValue: title,
    });
  }
  if (typeof description !== "undefined") {
    updates.notes = description;
    fieldChanges.push({
      field: "description",
      oldValue: currentTask.notes ?? "",
      newValue: description ?? "",
    });
  }
  if (typeof priority !== "undefined") {
    updates.priority = priority;
    fieldChanges.push({
      field: "priority",
      oldValue: currentTask.priority ?? "normal",
      newValue: priority,
    });
  }

  const [updated] = await db
    .update(todo)
    .set(updates)
    .where(and(eq(todo.id, taskId), eq(todo.patientId, patientId), activeTask))
    .returning({ id: todo.id });
  if (!updated) throw new Error("task-not-found");

  // Log each field change
  for (const change of fieldChanges) {
    if (change.oldValue !== change.newValue) {
      await logTaskActivity({
        taskId,
        patientId,
        actorId: actor,
        action: "field_updated",
        fieldChanged: change.field,
        oldValue: change.oldValue,
        newValue: change.newValue,
      });
    }
  }
}

async function getNextPosition(
  patientId: string,
  column: SupportTaskColumnValue,
) {
  const result = await db
    .select({
      max: sql<number>`COALESCE(MAX(${todo.position}), 0)`,
    })
    .from(todo)
    .where(
      and(eq(todo.patientId, patientId), eq(todo.column, column), activeTask),
    );
  const currentMax = Number(result.at(0)?.max ?? 0);
  return currentMax + 1;
}

async function resequenceColumn(
  patientId: string,
  column: SupportTaskColumnValue,
  movingTaskId?: string,
  beforeTaskId?: string | null,
) {
  const rows = await db
    .select({
      id: todo.id,
      currentPosition: todo.position,
    })
    .from(todo)
    .where(
      and(eq(todo.patientId, patientId), eq(todo.column, column), activeTask),
    )
    .orderBy(asc(todo.position), asc(todo.updatedAt), asc(todo.createdAt));

  const ids = rows.map((row) => row.id);
  const filtered = movingTaskId ? ids.filter((id) => id !== movingTaskId) : ids;

  if (movingTaskId && ids.includes(movingTaskId)) {
    let insertIndex = filtered.length;
    if (beforeTaskId && filtered.includes(beforeTaskId)) {
      insertIndex = filtered.indexOf(beforeTaskId);
    }
    filtered.splice(insertIndex, 0, movingTaskId);
  }

  const positionMap = new Map(rows.map((row) => [row.id, row.currentPosition]));

  let position = 1;
  for (const id of filtered) {
    const existingPosition = positionMap.get(id) ?? null;
    if (existingPosition !== null && existingPosition === position) {
      position += 1;
      continue;
    }
    await db
      .update(todo)
      .set({ position, updatedAt: new Date() })
      .where(
        and(
          eq(todo.id, id),
          eq(todo.patientId, patientId),
          eq(todo.column, column),
          activeTask,
        ),
      );
    position += 1;
  }
}

function normalizeColumn(value: string | null): SupportTaskColumnValue {
  if (value === "in_progress" || value === "done") {
    return value;
  }
  return "todo";
}

function normalizePriority(value: string | null): SupportTaskItem["priority"] {
  if (value === "high" || value === "urgent" || value === "low") {
    return value;
  }
  return "normal";
}

function iso(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return new Date(value).toISOString();
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : new Date(parsed).toISOString();
  }
  return null;
}
