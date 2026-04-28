import type { Env } from "@workers/shared/bindings";
import { and, eq, gt, inArray, isNull, lte, sql } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import {
  careTeamMembers,
  emailNotifications,
  notificationPreferences,
  patientCaregivers,
  todo,
  user,
} from "~/lib/database/schema";
import { env as appEnv } from "~/lib/env.server";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import type { LanguageCode } from "~/lib/i18n/types";
import { managedPatientRoutes, patientRoutes } from "~/lib/routes";
import { resolveNotificationRecipientUser } from "~/lib/services/email-notifications.server";
import { getUserLanguage } from "~/lib/services/user-language.server";

interface TodoReminderData {
  todoId: string;
  title: string;
  dueDate: Date;
  priority: string;
  category: string;
  notes: string | null;
  patientId: string;
}

interface CaregiverInfo {
  id: string;
  email: string;
  firstName: string;
}

const PRIORITY_COLORS: Record<string, string> = {
  low: "#64748b",
  normal: "#0891b2",
  high: "#f59e0b",
  urgent: "#dc2626",
};

/**
 * Check if an email notification was already sent for a specific todo and template
 */
async function wasReminderSent(
  todoId: string,
  template: string,
): Promise<boolean> {
  const existing = await db
    .select()
    .from(emailNotifications)
    .where(
      and(
        sql`json_extract(${emailNotifications.data}, '$.todoId') = ${todoId}`,
        eq(emailNotifications.template, template),
        inArray(emailNotifications.status, ["pending", "sent"]),
      ),
    )
    .limit(1);

  return existing.length > 0;
}

/**
 * Get caregivers for a patient who should receive notifications
 */
async function getPatientCaregivers(
  patientId: string,
): Promise<CaregiverInfo[]> {
  // Get caregivers from patient_caregivers table
  const caregivers = await db
    .select({
      id: user.id,
      email: user.email,
      firstName: user.name,
    })
    .from(patientCaregivers)
    .innerJoin(user, eq(patientCaregivers.caregiverId, user.id))
    .where(
      and(
        eq(patientCaregivers.patientId, patientId),
        eq(patientCaregivers.status, "accepted"),
      ),
    );

  // Get care team members
  const careTeam = await db
    .select({
      id: user.id,
      email: user.email,
      firstName: user.name,
    })
    .from(careTeamMembers)
    .innerJoin(user, eq(careTeamMembers.memberEmail, user.email))
    .where(
      and(
        eq(careTeamMembers.patientId, patientId),
        eq(careTeamMembers.status, "active"),
      ),
    );

  return [...caregivers, ...careTeam];
}

/**
 * Check if user has notifications enabled for tasks category
 */
async function hasTasksNotificationsEnabled(
  userEmail: string,
): Promise<boolean> {
  const prefs = await db
    .select()
    .from(notificationPreferences)
    .where(eq(notificationPreferences.email, userEmail))
    .limit(1);

  if (prefs.length === 0) return true; // Default to enabled

  const pref = prefs[0];
  if (!pref?.enabled) return false;
  if (pref.frequency === "never") return false;

  // Parse categories JSON
  try {
    const categories = JSON.parse(pref.categories || "{}") as {
      tasks?: boolean;
    };
    return categories.tasks !== false;
  } catch {
    return true; // Default to enabled if parsing fails
  }
}

/**
 * Queue an email notification for a todo reminder
 */
type QueueTodoReminderEmailResult =
  | "queued"
  | "skipped_notifications_disabled"
  | "skipped_already_sent";

async function queueTodoReminderEmail(
  recipientEmail: string,
  recipientFirstName: string,
  todoData: TodoReminderData,
  template: "todo_created" | "todo_due_soon" | "todo_due_urgent",
  language: LanguageCode,
  _env?: Env,
  options?: {
    todosUrl?: string;
  },
): Promise<QueueTodoReminderEmailResult> {
  // Check if notifications are enabled for this user
  const hasNotificationsEnabled =
    await hasTasksNotificationsEnabled(recipientEmail);
  if (!hasNotificationsEnabled) {
    return "skipped_notifications_disabled";
  }

  // Check if reminder was already sent
  const alreadySent = await wasReminderSent(todoData.todoId, template);
  if (alreadySent) {
    return "skipped_already_sent";
  }

  const emailData = {
    language,
    firstName: recipientFirstName,
    title: todoData.title,
    dueDate: new Intl.DateTimeFormat(getIntlLocaleTag(language), {
      dateStyle: "full",
      timeStyle: "short",
    }).format(todoData.dueDate),
    priority: todoData.priority,
    priorityColor: PRIORITY_COLORS[todoData.priority] || PRIORITY_COLORS.normal,
    category: todoData.category.replace("_", " "),
    notes: todoData.notes,
    // Use dedicated app base URL from validated Cloudflare bindings
    todosUrl: options?.todosUrl ?? `${appEnv.APP_BASE_URL}/todos`,
    todoId: todoData.todoId,
  };

  // Queue email notification in database
  await db.insert(emailNotifications).values({
    id: crypto.randomUUID(),
    to: recipientEmail,
    subject: "",
    template,
    priority: template === "todo_due_urgent" ? "high" : "normal",
    status: "pending",
    data: JSON.stringify(emailData),
    createdAt: new Date(),
  });

  return "queued";
}

/**
 * Process todos due in 24 hours (send "due soon" reminders)
 */
async function processDueSoonReminders(env?: Env) {
  const now = new Date();
  const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const in23Hours = new Date(now.getTime() + 23 * 60 * 60 * 1000);

  // Find todos due in approximately 24 hours (between 23-24 hours)
  const dueSoonTodos = await db
    .select({
      id: todo.id,
      title: todo.title,
      dueDate: todo.dueDate,
      priority: todo.priority,
      category: todo.category,
      notes: todo.notes,
      patientId: todo.patientId,
    })
    .from(todo)
    .where(
      and(
        isNull(todo.deletedAt),
        eq(todo.completed, false),
        gt(todo.dueDate, in23Hours),
        lte(todo.dueDate, in24Hours),
      ),
    );

  console.log(`Found ${dueSoonTodos.length} todos due in 24 hours`);

  let queued = 0;
  let skippedNotificationsDisabled = 0;
  let skippedAlreadySent = 0;

  for (const todoItem of dueSoonTodos) {
    if (!todoItem.dueDate) continue;

    const todoData: TodoReminderData = {
      todoId: todoItem.id,
      title: todoItem.title,
      dueDate:
        todoItem.dueDate instanceof Date
          ? todoItem.dueDate
          : new Date(Number(todoItem.dueDate) * 1000),
      priority: todoItem.priority,
      category: todoItem.category,
      notes: todoItem.notes,
      patientId: todoItem.patientId,
    };

    // Send reminder to patient (or proxy owner if patient is a proxy record).
    const primaryRecipient = await resolveNotificationRecipientUser(
      todoData.patientId,
    );
    if (primaryRecipient) {
      const language: LanguageCode = await getUserLanguage(
        primaryRecipient.userId,
      );
      const patientResult = await queueTodoReminderEmail(
        primaryRecipient.email,
        primaryRecipient.name || "there",
        todoData,
        "todo_due_soon",
        language,
        env,
        {
          todosUrl: primaryRecipient.isProxyTarget
            ? `${appEnv.APP_BASE_URL}${managedPatientRoutes.tasks(todoData.patientId)}`
            : `${appEnv.APP_BASE_URL}${patientRoutes.tasks()}`,
        },
      );
      if (patientResult === "queued") queued++;
      if (patientResult === "skipped_notifications_disabled")
        skippedNotificationsDisabled++;
      if (patientResult === "skipped_already_sent") skippedAlreadySent++;
    }

    // Send reminder to caregivers/caregivers
    const caregivers = await getPatientCaregivers(todoData.patientId);
    for (const caregiver of caregivers) {
      const caregiverLanguage: LanguageCode = await getUserLanguage(
        caregiver.id,
      );
      const caregiverResult = await queueTodoReminderEmail(
        caregiver.email,
        caregiver.firstName || "there",
        todoData,
        "todo_due_soon",
        caregiverLanguage,
        env,
      );
      if (caregiverResult === "queued") queued++;
      if (caregiverResult === "skipped_notifications_disabled")
        skippedNotificationsDisabled++;
      if (caregiverResult === "skipped_already_sent") skippedAlreadySent++;
    }
  }

  console.log(
    `[Todo Reminders] Due soon reminders queued=${queued} skipped_notifications_disabled=${skippedNotificationsDisabled} skipped_already_sent=${skippedAlreadySent}`,
  );
}

/**
 * Process todos due in 1 hour (send "urgent" reminders)
 */
async function processDueUrgentReminders(env?: Env) {
  const now = new Date();
  const in1Hour = new Date(now.getTime() + 60 * 60 * 1000);
  const in30Minutes = new Date(now.getTime() + 30 * 60 * 1000);

  // Find todos due in approximately 1 hour (between 30 min - 1 hour)
  const dueUrgentTodos = await db
    .select({
      id: todo.id,
      title: todo.title,
      dueDate: todo.dueDate,
      priority: todo.priority,
      category: todo.category,
      notes: todo.notes,
      patientId: todo.patientId,
    })
    .from(todo)
    .where(
      and(
        isNull(todo.deletedAt),
        eq(todo.completed, false),
        gt(todo.dueDate, in30Minutes),
        lte(todo.dueDate, in1Hour),
      ),
    );

  console.log(`Found ${dueUrgentTodos.length} todos due in 1 hour`);

  let queued = 0;
  let skippedNotificationsDisabled = 0;
  let skippedAlreadySent = 0;

  for (const todoItem of dueUrgentTodos) {
    if (!todoItem.dueDate) continue;

    const todoData: TodoReminderData = {
      todoId: todoItem.id,
      title: todoItem.title,
      dueDate:
        todoItem.dueDate instanceof Date
          ? todoItem.dueDate
          : new Date(Number(todoItem.dueDate) * 1000),
      priority: todoItem.priority,
      category: todoItem.category,
      notes: todoItem.notes,
      patientId: todoItem.patientId,
    };

    // Send urgent reminder to patient (or proxy owner for proxy patients).
    const primaryRecipient = await resolveNotificationRecipientUser(
      todoData.patientId,
    );
    if (primaryRecipient) {
      const language: LanguageCode = await getUserLanguage(
        primaryRecipient.userId,
      );
      const patientResult = await queueTodoReminderEmail(
        primaryRecipient.email,
        primaryRecipient.name || "there",
        todoData,
        "todo_due_urgent",
        language,
        env,
        {
          todosUrl: primaryRecipient.isProxyTarget
            ? `${appEnv.APP_BASE_URL}${managedPatientRoutes.tasks(todoData.patientId)}`
            : `${appEnv.APP_BASE_URL}${patientRoutes.tasks()}`,
        },
      );
      if (patientResult === "queued") queued++;
      if (patientResult === "skipped_notifications_disabled")
        skippedNotificationsDisabled++;
      if (patientResult === "skipped_already_sent") skippedAlreadySent++;
    }

    // Send urgent reminder to caregivers/caregivers
    const caregivers = await getPatientCaregivers(todoData.patientId);
    for (const caregiver of caregivers) {
      const caregiverLanguage: LanguageCode = await getUserLanguage(
        caregiver.id,
      );
      const caregiverResult = await queueTodoReminderEmail(
        caregiver.email,
        caregiver.firstName || "there",
        todoData,
        "todo_due_urgent",
        caregiverLanguage,
        env,
      );
      if (caregiverResult === "queued") queued++;
      if (caregiverResult === "skipped_notifications_disabled")
        skippedNotificationsDisabled++;
      if (caregiverResult === "skipped_already_sent") skippedAlreadySent++;
    }
  }

  console.log(
    `[Todo Reminders] Due urgent reminders queued=${queued} skipped_notifications_disabled=${skippedNotificationsDisabled} skipped_already_sent=${skippedAlreadySent}`,
  );
}

/**
 * Main function to process all todo reminders
 * This should be called by a scheduled cron job (every hour)
 */
export async function processTodoReminders(env?: Env) {
  console.log("[Todo Reminders] Starting scheduled job...");

  try {
    await processDueSoonReminders(env);
    await processDueUrgentReminders(env);
    console.log("[Todo Reminders] Job completed successfully");
  } catch (error) {
    console.error("[Todo Reminders] Job failed:", error);
    throw error;
  }
}
