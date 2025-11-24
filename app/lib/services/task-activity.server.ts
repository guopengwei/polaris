import { desc, eq } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { taskActivityLog } from "~/lib/database/schema";

export type TaskActivity = {
  id: string;
  taskId: string;
  patientId: string;
  actorId: string;
  action: string;
  fieldChanged: string | null;
  oldValue: string | null;
  newValue: string | null;
  metadata: string | null;
  createdAt: Date;
};

export async function getTaskActivities(
  taskId: string,
  { limit = 50 }: { limit?: number } = {},
): Promise<TaskActivity[]> {
  const rows = await db
    .select()
    .from(taskActivityLog)
    .where(eq(taskActivityLog.taskId, taskId))
    .orderBy(desc(taskActivityLog.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    taskId: row.taskId,
    patientId: row.patientId,
    actorId: row.actorId,
    action: row.action,
    fieldChanged: row.fieldChanged,
    oldValue: row.oldValue,
    newValue: row.newValue,
    metadata: row.metadata,
    createdAt: row.createdAt,
  }));
}

export async function logTaskActivity({
  taskId,
  patientId,
  actorId,
  action,
  fieldChanged,
  oldValue,
  newValue,
  metadata,
}: {
  taskId: string;
  patientId: string;
  actorId: string;
  action: string;
  fieldChanged?: string;
  oldValue?: string;
  newValue?: string;
  metadata?: Record<string, unknown>;
}): Promise<TaskActivity> {
  const id = crypto.randomUUID();
  const now = new Date();

  await db.insert(taskActivityLog).values({
    id,
    taskId,
    patientId,
    actorId,
    action,
    fieldChanged: fieldChanged ?? null,
    oldValue: oldValue ?? null,
    newValue: newValue ?? null,
    metadata: metadata ? JSON.stringify(metadata) : null,
    createdAt: now,
  });

  return {
    id,
    taskId,
    patientId,
    actorId,
    action,
    fieldChanged: fieldChanged ?? null,
    oldValue: oldValue ?? null,
    newValue: newValue ?? null,
    metadata: metadata ? JSON.stringify(metadata) : null,
    createdAt: now,
  };
}

export function formatActivityMessage(activity: TaskActivity): string {
  const { action, fieldChanged, oldValue, newValue } = activity;

  switch (action) {
    case "task_created":
      return "created this task";
    case "task_completed":
      return "marked this task as completed";
    case "task_reopened":
      return "reopened this task";
    case "task_moved":
      return `moved this task from "${oldValue}" to "${newValue}"`;
    case "field_updated":
      if (fieldChanged === "title") {
        return `changed title from "${oldValue}" to "${newValue}"`;
      }
      if (fieldChanged === "description") {
        return "updated the description";
      }
      if (fieldChanged === "dueDate") {
        return oldValue
          ? `changed due date from ${oldValue} to ${newValue ?? "none"}`
          : `set due date to ${newValue}`;
      }
      if (fieldChanged === "priority") {
        return `changed priority from ${oldValue} to ${newValue}`;
      }
      if (fieldChanged === "assigneeId") {
        return oldValue
          ? newValue
            ? "reassigned this task"
            : "unassigned this task"
          : "assigned this task";
      }
      return `updated ${fieldChanged}`;
    case "attachment_added":
      return `added attachment "${newValue}"`;
    case "attachment_removed":
      return `removed attachment "${oldValue}"`;
    default:
      return action.replace(/_/g, " ");
  }
}
