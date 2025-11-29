import { and, asc, eq, isNull, sql } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import { todo, user as users } from "~/lib/database/schema";
import { logTaskActivity } from "~/lib/services/task-activity.server";
import type {
  SupportTaskBoard,
  SupportTaskColumnValue,
  SupportTaskItem,
} from "~/lib/types/support";
import { SUPPORT_TASK_COLUMNS } from "~/lib/types/support";

const COLUMN_CONFIG: Record<
  SupportTaskColumnValue,
  { title: string; description: string }
> = {
  todo: {
    title: "To Do",
    description: "New or unassigned support work.",
  },
  in_progress: {
    title: "In Progress",
    description: "Care team members are actively working on these tasks.",
  },
  done: {
    title: "Done",
    description: "Recently completed efforts and follow-ups.",
  },
};

export async function getSupportPatientTasks(
  patientId: string,
): Promise<SupportTaskBoard> {
  const rows = await db
    .select({
      id: todo.id,
      title: todo.title,
      description: todo.notes,
      dueDate: todo.dueDate,
      priority: todo.priority,
      column: todo.column,
      position: todo.position,
      assigneeId: todo.assigneeId,
      assigneeName: users.name,
    })
    .from(todo)
    .leftJoin(users, eq(todo.assigneeId, users.id))
    .where(and(eq(todo.patientId, patientId), isNull(todo.deletedAt)))
    .orderBy(
      asc(todo.column),
      asc(todo.position),
      asc(todo.dueDate),
      asc(todo.createdAt),
    );

  const grouped = new Map<SupportTaskColumnValue, SupportTaskItem[]>();
  for (const row of rows) {
    const column = normalizeColumn(row.column);
    const bucket = grouped.get(column) ?? [];
    bucket.push({
      id: row.id,
      title: row.title,
      description: row.description ?? null,
      dueDate: iso(row.dueDate),
      priority: normalizePriority(row.priority),
      position: row.position ?? 0,
      assignee: row.assigneeId
        ? {
            id: row.assigneeId,
            name: row.assigneeName ?? "Caregiver",
          }
        : null,
    });
    grouped.set(column, bucket);
  }

  return SUPPORT_TASK_COLUMNS.map((column) => ({
    id: column,
    title: COLUMN_CONFIG[column].title,
    description: COLUMN_CONFIG[column].description,
    tasks: grouped.get(column) ?? [],
  }));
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
    throw new Error("Task title is required.");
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
    column,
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
    where: and(eq(todo.id, taskId), eq(todo.patientId, patientId)),
  });
  if (!existingTask) {
    throw new Error("Task not found.");
  }

  const now = new Date();
  const previousColumn = normalizeColumn(existingTask.column);

  await db
    .update(todo)
    .set({
      column,
      updatedAt: now,
    })
    .where(eq(todo.id, taskId));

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
    where: and(eq(todo.id, taskId), eq(todo.patientId, patientId)),
  });

  if (!currentTask) {
    throw new Error("Task not found.");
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

  await db
    .update(todo)
    .set(updates)
    .where(and(eq(todo.id, taskId), eq(todo.patientId, patientId)));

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
    .where(and(eq(todo.patientId, patientId), eq(todo.column, column)));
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
      and(
        eq(todo.patientId, patientId),
        eq(todo.column, column),
        isNull(todo.deletedAt),
      ),
    )
    .orderBy(asc(todo.position), asc(todo.updatedAt), asc(todo.createdAt));

  const ids = rows.map((row) => row.id);
  const filtered = movingTaskId ? ids.filter((id) => id !== movingTaskId) : ids;

  if (movingTaskId) {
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
      .where(eq(todo.id, id));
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
