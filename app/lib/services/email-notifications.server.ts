import type { Env } from "@workers/shared/bindings";
import { and, count, desc, eq } from "drizzle-orm";
import { z } from "zod/v3";
import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  emailNotifications,
  notificationPreferences,
  user,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveLanguagePreference } from "~/lib/i18n/server";
import type { LanguageCode } from "~/lib/i18n/types";
import { createLogger } from "~/lib/observability/logger";
import { safeErrorDescriptor } from "~/lib/observability/redaction";
import {
  renderEmailNotification,
  renderTemplateVariable,
  resolveEmailTemplate,
  type TaskReminderTemplateId,
  taskReminderTemplateIds,
} from "./notification-renderer.server";

export { renderEmailNotification };

import { isTaskMail } from "./task-mail.server";

const logger = /* @__PURE__ */ createLogger("email-notifications");

export interface EmailNotification {
  id: string;
  recipientUserId?: string;
  to: string;
  subject: string;
  template: string;
  data?: Record<string, unknown>;
  priority?: "low" | "normal" | "high";
  scheduledAt?: string;
  sentAt?: string;
  status: "pending" | "sent" | "failed" | "cancelled";
  retryCount?: number;
  lastError?: string;
  createdAt?: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  htmlBody: string;
  textBody?: string;
  variables: string[];
  category: "transactional" | "marketing" | "alert";
}

type EmailTemplateMetadata = Pick<
  EmailTemplate,
  "id" | "name" | "variables" | "category"
>;
export interface NotificationPreference {
  userId: string;
  email: string;
  enabled: boolean;
  categories: {
    appointments: boolean;
    documents: boolean;
    messages: boolean;
    biomarkers: boolean;
    tasks: boolean;
    system: boolean;
    marketing: boolean;
  };
  frequency: "immediate" | "daily" | "weekly" | "never";
  digestTime?: string; // HH:MM format for daily/weekly digests
}

function resolveLanguage(
  data?: Record<string, unknown>,
  fallback?: LanguageCode,
): LanguageCode {
  if (data && isLanguageCode(data.language)) {
    return resolveLanguagePreference(data.language, "stored").effectiveLanguage;
  }
  if (fallback && isLanguageCode(fallback)) {
    return resolveLanguagePreference(fallback, "stored").effectiveLanguage;
  }
  return DEFAULT_LANGUAGE;
}

const taskReminderPreviewData: Record<string, string> = {
  firstName: "{{firstName}}",
  title: "{{title}}",
  dueDate: "{{dueDate}}",
  priority: "{{priority}}",
  category: "{{category}}",
  notes: "{{notes}}",
  createdByName: "{{createdByName}}",
  todosUrl: "{{todosUrl}}",
};

// Email template definitions
const emailTemplateCatalog: Record<string, EmailTemplateMetadata> = {
  appointment_reminder: {
    id: "appointment_reminder",
    name: "Appointment Reminder",
    variables: ["firstName", "title", "date", "time", "location", "provider"],
    category: "transactional",
  },

  document_uploaded: {
    id: "document_uploaded",
    name: "Document Uploaded",
    variables: [
      "firstName",
      "documentTitle",
      "documentType",
      "uploadDate",
      "uploadedBy",
      "loginUrl",
    ],
    category: "transactional",
  },

  biomarker_alert: {
    id: "biomarker_alert",
    name: "Biomarker Alert",
    variables: [
      "firstName",
      "biomarkerName",
      "value",
      "unit",
      "normalRange",
      "testDate",
      "recommendation",
      "loginUrl",
    ],
    category: "alert",
  },

  message_received: {
    id: "message_received",
    name: "Message Received",
    variables: ["firstName", "senderName", "sentTime", "message", "messageUrl"],
    category: "transactional",
  },

  manage_access_request_patient: {
    id: "manage_access_request_patient",
    name: "Manage Access Request (Patient)",
    variables: [
      "patientName",
      "caregiverName",
      "caregiverEmail",
      "dashboardUrl",
    ],
    category: "transactional",
  },

  manage_access_request_decision: {
    id: "manage_access_request_decision",
    name: "Manage Access Decision (Caregiver)",
    variables: ["caregiverName", "patientName", "decision", "dashboardUrl"],
    category: "transactional",
  },

  weekly_digest: {
    id: "weekly_digest",
    name: "Weekly Health Digest",
    variables: [
      "firstName",
      "weekOf",
      "appointments",
      "documents",
      "biomarkers",
      "dashboardUrl",
    ],
    category: "marketing",
  },

  todo_created: {
    id: "todo_created",
    name: "Task Created",
    variables: [
      "firstName",
      "title",
      "dueDate",
      "priority",
      "priorityColor",
      "category",
      "notes",
      "createdByName",
      "todosUrl",
    ],
    category: "transactional",
  },

  todo_due_soon: {
    id: "todo_due_soon",
    name: "Task Due Soon",
    variables: [
      "firstName",
      "title",
      "dueDate",
      "priority",
      "priorityColor",
      "category",
      "notes",
      "todosUrl",
    ],
    category: "alert",
  },

  todo_due_urgent: {
    id: "todo_due_urgent",
    name: "Task Due Urgently",
    variables: [
      "firstName",
      "title",
      "dueDate",
      "priority",
      "priorityColor",
      "category",
      "notes",
      "todosUrl",
    ],
    category: "alert",
  },

  // Caregiver relationship notification templates
  caregiver_invitation_sent: {
    id: "caregiver_invitation_sent",
    name: "Caregivers Invitation Sent",
    variables: [
      "caregiverName",
      "patientName",
      "relationship",
      "expirationDate",
      "acceptInvitationUrl",
    ],
    category: "transactional",
  },

  caregiver_invitation_accepted: {
    id: "caregiver_invitation_accepted",
    name: "Caregivers Invitation Accepted",
    variables: [
      "patientName",
      "caregiverName",
      "caregiverEmail",
      "relationship",
      "caregiversUrl",
    ],
    category: "transactional",
  },

  caregiver_invitation_cancelled: {
    id: "caregiver_invitation_cancelled",
    name: "Caregivers Invitation Cancelled",
    variables: ["caregiverName", "patientName"],
    category: "transactional",
  },

  caregiver_invitation_resent: {
    id: "caregiver_invitation_resent",
    name: "Caregivers Invitation Resent",
    variables: [
      "caregiverName",
      "patientName",
      "relationship",
      "newExpirationDate",
      "acceptInvitationUrl",
    ],
    category: "transactional",
  },

  caregiver_permission_updated: {
    id: "caregiver_permission_updated",
    name: "Caregivers Permissions Updated",
    variables: [
      "caregiverName",
      "patientName",
      "previousPermission",
      "newPermission",
      "supportWorkspaceUrl",
    ],
    category: "transactional",
  },

  caregiver_access_revoked: {
    id: "caregiver_access_revoked",
    name: "Caregivers Access Revoked",
    variables: ["caregiverName", "patientName"],
    category: "transactional",
  },

  caregiver_manage_access_approved: {
    id: "caregiver_manage_access_approved",
    name: "Manage Access Request Approved",
    variables: ["caregiverName", "patientName", "supportWorkspaceUrl"],
    category: "transactional",
  },

  caregiver_manage_access_denied: {
    id: "caregiver_manage_access_denied",
    name: "Manage Access Request Denied",
    variables: ["caregiverName", "patientName", "supportWorkspaceUrl"],
    category: "transactional",
  },
};

const DEFAULT_DIGEST_TIME = "09:00" as const;

const DEFAULT_NOTIFICATION_CATEGORIES: NotificationPreference["categories"] = {
  appointments: true,
  documents: true,
  messages: true,
  biomarkers: true,
  tasks: true,
  system: true,
  marketing: false,
};

const preferenceUpdateSchema = z.object({
  email: z.string().email().min(3),
  enabled: z.boolean(),
  categories: z.object({
    appointments: z.boolean(),
    documents: z.boolean(),
    messages: z.boolean(),
    biomarkers: z.boolean(),
    tasks: z.boolean(),
    system: z.boolean(),
    marketing: z.boolean(),
  }),
  frequency: z.enum(["immediate", "daily", "weekly", "never"]),
  digestTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/) // HH:MM
    .default(DEFAULT_DIGEST_TIME),
});

export type NotificationPreferenceUpdateInput = z.infer<
  typeof preferenceUpdateSchema
>;

function ensureCategories(
  categories?: Partial<NotificationPreference["categories"]> | null,
): NotificationPreference["categories"] {
  return {
    appointments: Boolean(
      categories?.appointments ?? DEFAULT_NOTIFICATION_CATEGORIES.appointments,
    ),
    documents: Boolean(
      categories?.documents ?? DEFAULT_NOTIFICATION_CATEGORIES.documents,
    ),
    messages: Boolean(
      categories?.messages ?? DEFAULT_NOTIFICATION_CATEGORIES.messages,
    ),
    biomarkers: Boolean(
      categories?.biomarkers ?? DEFAULT_NOTIFICATION_CATEGORIES.biomarkers,
    ),
    tasks: Boolean(categories?.tasks ?? DEFAULT_NOTIFICATION_CATEGORIES.tasks),
    system: Boolean(
      categories?.system ?? DEFAULT_NOTIFICATION_CATEGORIES.system,
    ),
    marketing: Boolean(
      categories?.marketing ?? DEFAULT_NOTIFICATION_CATEGORIES.marketing,
    ),
  };
}

function parseCategoriesPayload(value: string | null | undefined) {
  if (!value) return DEFAULT_NOTIFICATION_CATEGORIES;
  try {
    const parsed = JSON.parse(value) as Partial<
      NotificationPreference["categories"]
    > | null;
    return ensureCategories(parsed ?? undefined);
  } catch (error) {
    logger.warn("Failed to parse notification categories", {
      failure: safeErrorDescriptor(error),
    });
    return DEFAULT_NOTIFICATION_CATEGORIES;
  }
}

function toIsoTimestamp(
  value: number | Date | null | undefined,
): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") {
    const millis = value < 1_000_000_000_000 ? value * 1000 : value;
    return new Date(millis).toISOString();
  }
  return null;
}

function normaliseDigestTime(value?: string | null): string {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) {
    return DEFAULT_DIGEST_TIME;
  }
  return value;
}

function mapPreferenceRow(
  row: typeof notificationPreferences.$inferSelect,
): NotificationPreference {
  return {
    userId: row.userId,
    email: row.email,
    enabled: Boolean(row.enabled),
    categories: parseCategoriesPayload(row.categories),
    frequency:
      (row.frequency as NotificationPreference["frequency"]) ?? "daily",
    digestTime: normaliseDigestTime(row.digestTime),
  };
}

export type NotificationRecipient = {
  userId: string;
  email: string;
  name: string | null;
  preferredLanguage: string | null;
  isProxyTarget: boolean;
};

export async function resolveNotificationRecipientUser(
  patientId: string,
): Promise<NotificationRecipient | null> {
  const patient = await db.query.user.findFirst({
    where: eq(user.id, patientId),
    columns: {
      id: true,
      email: true,
      name: true,
      preferredLanguage: true,
      isProxy: true,
      proxyOwnerId: true,
    },
  });

  if (!patient) {
    return null;
  }

  if (patient.isProxy && patient.proxyOwnerId) {
    const owner = await db.query.user.findFirst({
      where: eq(user.id, patient.proxyOwnerId),
      columns: {
        id: true,
        email: true,
        name: true,
        preferredLanguage: true,
      },
    });
    if (!owner) {
      return null;
    }
    return {
      userId: owner.id,
      email: owner.email,
      name: owner.name,
      preferredLanguage: owner.preferredLanguage,
      isProxyTarget: true,
    };
  }

  return {
    userId: patient.id,
    email: patient.email,
    name: patient.name,
    preferredLanguage: patient.preferredLanguage,
    isProxyTarget: false,
  };
}

export async function resolveNotificationRecipient(
  patientId: string,
): Promise<string | null> {
  const recipient = await resolveNotificationRecipientUser(patientId);
  return recipient?.email ?? null;
}

async function resolveUserEmail(userId: string): Promise<string> {
  const account = await db.query.user.findFirst({
    where: eq(user.id, userId),
  });
  if (!account) {
    throw new Error("User not found for notification preferences");
  }
  return account.email;
}

function createDefaultPreference(
  userId: string,
  emailAddress: string,
): NotificationPreference {
  return {
    userId,
    email: emailAddress,
    enabled: true,
    categories: { ...DEFAULT_NOTIFICATION_CATEGORIES },
    frequency: "daily",
    digestTime: DEFAULT_DIGEST_TIME,
  };
}

export async function getNotificationPreferencesForUser(
  userId: string,
): Promise<NotificationPreference> {
  const row = await db.query.notificationPreferences.findFirst({
    where: eq(notificationPreferences.userId, userId),
  });

  if (!row) {
    const emailAddress = await resolveUserEmail(userId);
    return createDefaultPreference(userId, emailAddress);
  }

  return mapPreferenceRow(row);
}

export async function updateNotificationPreferencesForUser(
  userId: string,
  input: NotificationPreferenceUpdateInput,
): Promise<NotificationPreference> {
  const parsed = preferenceUpdateSchema.parse(input);

  const now = new Date();
  await db
    .insert(notificationPreferences)
    .values({
      userId,
      email: parsed.email,
      enabled: parsed.enabled,
      categories: JSON.stringify(parsed.categories),
      frequency: parsed.frequency,
      digestTime: parsed.digestTime,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: notificationPreferences.userId,
      set: {
        email: parsed.email,
        enabled: parsed.enabled,
        categories: JSON.stringify(parsed.categories),
        frequency: parsed.frequency,
        digestTime: parsed.digestTime,
        updatedAt: now,
      },
    });

  return {
    userId,
    email: parsed.email,
    enabled: parsed.enabled,
    categories: parsed.categories,
    frequency: parsed.frequency,
    digestTime: parsed.digestTime,
  };
}

export async function listEmailNotificationsForUser({
  userId,
  status,
  limit = 20,
  offset = 0,
}: {
  userId: string;
  status?: EmailNotification["status"];
  limit?: number;
  offset?: number;
}) {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const safeOffset = Math.max(offset, 0);

  const whereClause = status
    ? and(
        eq(emailNotifications.recipientUserId, userId),
        eq(emailNotifications.status, status),
      )
    : eq(emailNotifications.recipientUserId, userId);

  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: emailNotifications.id,
        template: emailNotifications.template,
        status: emailNotifications.status,
        createdAt: emailNotifications.createdAt,
        sentAt: emailNotifications.sentAt,
        role: user.role,
      })
      .from(emailNotifications)
      .innerJoin(user, eq(user.id, emailNotifications.recipientUserId))
      .where(whereClause)
      .orderBy(desc(emailNotifications.createdAt))
      .limit(safeLimit)
      .offset(safeOffset),
    db
      .select({ value: count(emailNotifications.id) })
      .from(emailNotifications)
      .where(whereClause),
  ]);

  // This is a presentation contract, never the delivery outbox. In particular
  // do not read queued subjects, recipients, template payloads or provider errors.
  const notifications = rows.map((row) => ({
    id: row.id,
    kind:
      isCaregiverRole(row.role) &&
      (row.template === "caregiver_invitation_sent" ||
        row.template === "caregiver_invitation_resent")
        ? "invitation"
        : row.template === "message_received"
          ? "message"
          : isTaskMail(row.template)
            ? "task"
            : "notification",
    status:
      row.status === "sent"
        ? "sent"
        : row.status === "pending"
          ? "pending"
          : "unavailable",
    createdAt: toIsoTimestamp(row.createdAt),
    sentAt: row.status === "sent" ? toIsoTimestamp(row.sentAt) : null,
  }));

  return {
    notifications,
    total: totalRows.at(0)?.value ?? 0,
  };
}

export async function getNotificationStatsForUser(userId: string) {
  const statusBuckets = await db
    .select({
      status: emailNotifications.status,
      value: count(emailNotifications.id),
    })
    .from(emailNotifications)
    .where(eq(emailNotifications.recipientUserId, userId))
    .groupBy(emailNotifications.status);

  const recentRows = await db
    .select({
      status: emailNotifications.status,
      createdAt: emailNotifications.createdAt,
    })
    .from(emailNotifications)
    .where(eq(emailNotifications.recipientUserId, userId))
    .orderBy(desc(emailNotifications.createdAt))
    .limit(50);

  const statusMap = new Map<EmailNotification["status"], number>();
  for (const bucket of statusBuckets) {
    statusMap.set(bucket.status as EmailNotification["status"], bucket.value);
  }

  const activity = new Map<string, { sent: number; failed: number }>();
  for (const row of recentRows) {
    const iso = toIsoTimestamp(row.createdAt);
    if (!iso) continue;
    const dayKey = iso.slice(0, 10);
    const existing = activity.get(dayKey) ?? { sent: 0, failed: 0 };
    if (row.status === "sent") {
      existing.sent += 1;
    } else if (row.status === "failed") {
      existing.failed += 1;
    }
    activity.set(dayKey, existing);
  }

  const recentActivity = Array.from(activity.entries())
    .sort(([a], [b]) => (a > b ? -1 : 1))
    .map(([date, value]) => ({ date, ...value }));

  const sent = statusMap.get("sent") ?? 0;
  const failed = statusMap.get("failed") ?? 0;
  const pending = statusMap.get("pending") ?? 0;
  const cancelled = statusMap.get("cancelled") ?? 0;
  const total = sent + failed + pending + cancelled;

  return {
    sent,
    failed,
    pending,
    delivered: sent,
    total,
    recentActivity,
  };
}

export function listEmailTemplates(): EmailTemplate[] {
  return Object.values(emailTemplateCatalog).map((template) => {
    const resolved = resolveEmailTemplate(
      template.id,
      DEFAULT_LANGUAGE,
      taskReminderTemplateIds.has(template.id as TaskReminderTemplateId)
        ? taskReminderPreviewData
        : {},
    );

    return {
      ...template,
      subject: resolved?.subject ?? "",
      htmlBody: resolved?.htmlBody ?? "",
      textBody: resolved?.textBody,
    };
  });
}

export async function queueTestEmailForUser(
  userId: string,
  payload: { template: string; data?: Record<string, unknown> },
): Promise<void> {
  const emailAddress = await resolveUserEmail(userId);
  const template = resolveEmailTemplate(
    payload.template,
    DEFAULT_LANGUAGE,
    payload.data ?? {},
  );
  if (!template) {
    throw new Error("Unknown email template");
  }
  const emailCopy = getMergedDictionary(DEFAULT_LANGUAGE).emails;

  const now = new Date();
  await db.insert(emailNotifications).values({
    id: crypto.randomUUID(),
    recipientUserId: userId,
    to: emailAddress,
    subject: emailCopy.testSubjectTemplate.replace(
      "{subject}",
      template.subject.replace(/{{.*?}}/g, emailCopy.testPlaceholder),
    ),
    template: payload.template,
    data: payload.data ? JSON.stringify(payload.data) : null,
    priority: "normal",
    scheduledAt: null,
    status: "pending",
    retryCount: 0,
    lastError: null,
    createdAt: now,
    sentAt: null,
  });
}

// Service functions
export class EmailNotificationService {
  constructor(private env: Env) {}

  // Send a single email notification
  async sendNotification(
    notification: Omit<EmailNotification, "id" | "status" | "sentAt">,
  ): Promise<string> {
    const id = crypto.randomUUID();

    const emailNotification: EmailNotification = {
      ...notification,
      subject: renderTemplateVariable(
        "subject",
        notification.subject,
        "subject",
      ).slice(0, 200),
      id,
      status: "pending",
      retryCount: 0,
    };

    // Store in database
    await this.storeNotification(emailNotification);

    // Process immediately
    await this.dispatch(id);

    return id;
  }

  // Schedule a notification for later
  async scheduleNotification(
    notification: Omit<EmailNotification, "id" | "status" | "sentAt">,
  ): Promise<string> {
    const id = crypto.randomUUID();

    const emailNotification: EmailNotification = {
      ...notification,
      id,
      status: "pending",
      retryCount: 0,
    };

    // Store in database with scheduled time
    await this.storeNotification(emailNotification);

    return id;
  }

  // Process pending notifications
  async processPendingNotifications(): Promise<void> {
    await this.dispatch();
  }

  // Deferred import keeps the renderer available without loading the worker
  // dispatch path. All actual sends use the same outbox consumer.
  private async dispatch(notificationId?: string) {
    const { processEmailNotifications } = await import(
      "~/lib/jobs/process-email-notifications.server"
    );
    await processEmailNotifications(this.env, { notificationId });
  }

  // Send templated email
  async sendTemplatedEmail(
    to: string,
    templateId: string,
    data: Record<string, unknown>,
    options: {
      recipientUserId?: string;
      priority?: EmailNotification["priority"];
      scheduledAt?: string;
      language?: LanguageCode;
    } = {},
  ): Promise<string> {
    const requestedLanguage = isLanguageCode(data.language ?? options.language)
      ? ((data.language ?? options.language) as LanguageCode)
      : DEFAULT_LANGUAGE;
    const language = resolveLanguage(data, options.language);
    const template = renderEmailNotification(templateId, language, data);
    if (!template) {
      throw new Error(`Email template ${templateId} not found`);
    }

    const dataWithLanguage = { ...data, language, requestedLanguage };
    const subject = template.subject;

    return this.sendNotification({
      recipientUserId: options.recipientUserId,
      to,
      subject,
      template: templateId,
      data: dataWithLanguage,
      priority: options.priority || "normal",
      scheduledAt: options.scheduledAt,
    });
  }

  // Get user notification preferences
  async getUserPreferences(
    userId: string,
  ): Promise<NotificationPreference | null> {
    try {
      const result = await this.env.DB.prepare(`
 SELECT * FROM notification_preferences WHERE user_id = ?1
 `)
        .bind(userId)
        .first();

      return result as NotificationPreference | null;
    } catch (error) {
      logger.error("Failed to get user preferences", undefined, error);
      return null;
    }
  }

  // Update user notification preferences
  async updateUserPreferences(
    preferences: NotificationPreference,
  ): Promise<void> {
    try {
      await this.env.DB.prepare(`
 INSERT OR REPLACE INTO notification_preferences (
 user_id, email, enabled, categories, frequency, digest_time
 ) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
 `)
        .bind(
          preferences.userId,
          preferences.email,
          preferences.enabled,
          JSON.stringify(preferences.categories),
          preferences.frequency,
          preferences.digestTime,
        )
        .run();
    } catch (error) {
      logger.error("Failed to update user preferences", undefined, error);
      throw error;
    }
  }

  // Check if user should receive notification
  async shouldSendNotification(
    userId: string,
    category: string,
  ): Promise<boolean> {
    const preferences = await this.getUserPreferences(userId);
    if (!preferences?.enabled) {
      return false;
    }

    return (
      preferences.categories[category as keyof typeof preferences.categories] ||
      false
    );
  }

  // Private methods
  private async storeNotification(
    notification: EmailNotification,
  ): Promise<void> {
    try {
      const createdAt = Math.floor(Date.now() / 1000);
      const scheduled = notification.scheduledAt
        ? Math.floor(Date.parse(notification.scheduledAt) / 1000)
        : null;
      if (scheduled !== null && !Number.isFinite(scheduled))
        throw new Error("Invalid notification time");
      const task = isTaskMail(notification.template);
      const data = notification.data ?? {};
      const payload = task
        ? {
            todoId: data.todoId,
            patientId: data.patientId,
            language: data.language,
            requestedLanguage: data.requestedLanguage,
            dueAt: data.dueAt,
            grantId: data.grantId,
          }
        : data;
      await this.env.DB.prepare(`
 INSERT INTO email_notifications (
 id, "to", subject, template, data, priority, scheduled_at,
 status, retry_count, last_error, created_at, recipient_user_id
 ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)
 `)
        .bind(
          notification.id,
          notification.to,
          task ? "" : notification.subject,
          notification.template,
          JSON.stringify(payload),
          notification.priority ?? "normal",
          scheduled,
          notification.status,
          notification.retryCount,
          notification.lastError ?? null,
          createdAt,
          notification.recipientUserId ?? null,
        )
        .run();
    } catch (error) {
      logger.error("Failed to store notification", undefined, error);
      throw error;
    }
  }
}

// Helper functions
export const createEmailService = (env: Env): EmailNotificationService => {
  return new EmailNotificationService(env);
};

// Notification types for easy reference
export const NotificationCategories = {
  APPOINTMENTS: "appointments",
  DOCUMENTS: "documents",
  MESSAGES: "messages",
  BIOMARKERS: "biomarkers",
  SYSTEM: "system",
  MARKETING: "marketing",
} as const;
