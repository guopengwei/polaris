import type { Env, SendEmailBinding } from "@workers/shared/bindings";
import { sendEmailMessage } from "@workers/shared/email";
import { and, count, desc, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "~/lib/database/db.server";
import {
  emailNotifications,
  notificationPreferences,
  user,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode, TranslationDictionary } from "~/lib/i18n/types";

type EmailWorkerEnv = Pick<
  Env,
  "EMAIL" | "EMAIL_SENDER_NAME" | "EMAIL_SENDER_ADDRESS"
> & {
  EMAIL?: SendEmailBinding;
};

export interface EmailNotification {
  id: string;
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

type LocalizedTemplate =
  TranslationDictionary["emails"]["templates"][keyof TranslationDictionary["emails"]["templates"]];
type TaskReminderCopyBundle = TranslationDictionary["emails"]["taskReminder"];
type ResolvedEmailTemplate = {
  subject: string;
  htmlBody: string;
  textBody?: string;
};
type EmailTemplateMetadata = Pick<
  EmailTemplate,
  "id" | "name" | "variables" | "category"
>;
type TaskReminderTemplateId =
  | "todo_created"
  | "todo_due_soon"
  | "todo_due_urgent";

type TemplateRenderMode = "html" | "text" | "subject";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function hasControlCharacters(value: string): boolean {
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

function stripControlCharacters(value: string): string {
  return Array.from(value, (character) => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127 ? " " : character;
  })
    .join("")
    .replace(/\s+/gu, " ")
    .trim();
}

function sanitizeEmailTemplateUrl(value: unknown): string {
  const input = String(value ?? "").trim();
  if (
    /^\/(?![\\/])/u.test(input) &&
    !input.includes("\\") &&
    !hasControlCharacters(input)
  ) {
    return input;
  }

  try {
    const parsed = new URL(input);
    if (
      parsed.protocol === "https:" &&
      !parsed.username &&
      !parsed.password &&
      !hasControlCharacters(input)
    ) {
      return parsed.toString();
    }
  } catch {
    // Invalid and non-allowlisted links are rendered inert.
  }

  return "#";
}

function renderTemplateVariable(
  key: string,
  value: unknown,
  mode: TemplateRenderMode,
): string {
  const normalized = /url$/iu.test(key)
    ? sanitizeEmailTemplateUrl(value)
    : String(value ?? "");
  if (mode === "subject") {
    return stripControlCharacters(normalized);
  }
  return mode === "html" ? escapeHtml(normalized) : normalized;
}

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
    return data.language;
  }
  if (fallback && isLanguageCode(fallback)) {
    return fallback;
  }
  return DEFAULT_LANGUAGE;
}

function getLocalizedTemplate(
  templateId: string,
  language: LanguageCode,
): { subject: string; htmlBody: string; textBody?: string } | null {
  const localized = (
    getMergedDictionary(language).emails as {
      templates?: Record<string, LocalizedTemplate>;
    }
  ).templates?.[templateId];

  if (!localized) return null;

  return {
    subject: localized.subject,
    htmlBody: localized.html,
    textBody: localized.text,
  };
}

const taskReminderTemplateIds = new Set<TaskReminderTemplateId>([
  "todo_created",
  "todo_due_soon",
  "todo_due_urgent",
]);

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

function getTaskReminderCopy(language: LanguageCode): TaskReminderCopyBundle {
  return getMergedDictionary(language).emails.taskReminder;
}

function renderTaskReminderTemplate(
  templateId: TaskReminderTemplateId,
  language: LanguageCode,
  data: Record<string, unknown>,
): ResolvedEmailTemplate {
  const copy = getTaskReminderCopy(language);
  const strings =
    templateId === "todo_created"
      ? copy.created
      : templateId === "todo_due_soon"
        ? copy.dueSoon
        : copy.dueUrgent;
  const replacePlaceholders = (value: string) =>
    value
      .replace(
        "{title}",
        renderTemplateVariable("title", data.title, "subject"),
      )
      .replace(
        "{name}",
        renderTemplateVariable("name", data.firstName, "subject"),
      );
  const subject = replacePlaceholders(strings.subject);
  const greeting = copy.common.greeting.replace(
    "{name}",
    String(data.firstName ?? ""),
  );
  const introWithCreator =
    templateId === "todo_created" ? copy.created.introWithCreator : undefined;
  const intro =
    templateId === "todo_created" && introWithCreator && data.createdByName
      ? introWithCreator.replace("{creator}", String(data.createdByName ?? ""))
      : strings.intro;

  const detailRow = (label: string, value?: unknown) => {
    if (!value) return "";
    return `<p><strong>${escapeHtml(label)}:</strong> ${escapeHtml(String(value))}</p>`;
  };

  const accent =
    templateId === "todo_due_urgent"
      ? "#dc2626"
      : templateId === "todo_due_soon"
        ? "#f59e0b"
        : "#0891b2";
  const panelBg =
    templateId === "todo_due_urgent"
      ? "#fef2f2"
      : templateId === "todo_due_soon"
        ? "#fffbeb"
        : "#ecfeff";

  const htmlBody = `
 <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
 <h2 style="color: ${accent};">${strings.heading}</h2>
 <p>${escapeHtml(greeting)}</p>
 <p>${escapeHtml(intro)}</p>
 <div style="background: ${panelBg}; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid ${accent};">
 <h3>${escapeHtml(String(data.title ?? ""))}</h3>
 ${detailRow(copy.common.labels.due, data.dueDate)}
 ${detailRow(copy.common.labels.priority, data.priority)}
 ${detailRow(copy.common.labels.category, data.category)}
 ${detailRow(copy.common.labels.notes, data.notes)}
 ${
   templateId === "todo_created" && data.createdByName
     ? detailRow(copy.common.labels.createdBy, data.createdByName)
     : ""
 }
 </div>
 <p>${escapeHtml(strings.closing)}</p>
 <p><a href="${escapeHtml(sanitizeEmailTemplateUrl(data.todosUrl))}" style="background: ${accent}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">${escapeHtml(
   copy.common.cta,
 )}</a></p>
 <p>${escapeHtml(copy.common.signature).replace(/\n/g, "<br>")}</p>
 </div>
 `;

  const textLines = [
    `${copy.common.labels.task}: ${data.title ?? ""}`,
    data.dueDate ? `${copy.common.labels.due}: ${data.dueDate}` : "",
    data.priority ? `${copy.common.labels.priority}: ${data.priority}` : "",
    data.category ? `${copy.common.labels.category}: ${data.category}` : "",
    data.notes ? `${copy.common.labels.notes}: ${data.notes}` : "",
    templateId === "todo_created" && data.createdByName
      ? `${copy.common.labels.createdBy}: ${data.createdByName}`
      : "",
  ].filter(Boolean);

  const textBody = `
${greeting}

${intro}

${textLines.join("\n")}

${strings.closing}

${copy.common.cta}: ${sanitizeEmailTemplateUrl(data.todosUrl)}

${copy.common.signature}
 `.trim();

  return { subject, htmlBody, textBody };
}

function resolveEmailTemplate(
  templateId: string,
  language: LanguageCode,
  data: Record<string, unknown> = {},
): ResolvedEmailTemplate | null {
  if (taskReminderTemplateIds.has(templateId as TaskReminderTemplateId)) {
    return renderTaskReminderTemplate(
      templateId as TaskReminderTemplateId,
      language,
      data,
    );
  }

  return (
    getLocalizedTemplate(templateId, language) ??
    fallbackEmailTemplates[templateId] ??
    null
  );
}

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

const fallbackEmailTemplates: Record<string, ResolvedEmailTemplate> = {
  appointment_reminder: {
    subject: "Appointment Reminder: {{title}} on {{date}}",
    htmlBody: `
 <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
 <h2 style="color: #2563eb;">Appointment Reminder</h2>
 <p>Hi {{firstName}},</p>
 <p>This is a reminder about your upcoming appointment:</p>
 <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
 <h3>{{title}}</h3>
 <p><strong>Date:</strong> {{date}}</p>
 <p><strong>Time:</strong> {{time}}</p>
 <p><strong>Location:</strong> {{location}}</p>
 <p><strong>Provider:</strong> {{provider}}</p>
 </div>
 <p>Please arrive 15 minutes early and bring your insurance card and any relevant medical records.</p>
 <p>Best regards,<br>The Polaris Health Team</p>
 </div>
 `,
  },
  document_uploaded: {
    subject: "New Document Available: {{documentTitle}}",
    htmlBody: `
 <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
 <h2 style="color: #16a34a;">New Document Available</h2>
 <p>Hi {{firstName}},</p>
 <p>A new document has been added to your health record:</p>
 <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0;">
 <h3>{{documentTitle}}</h3>
 <p><strong>Type:</strong> {{documentType}}</p>
 <p><strong>Uploaded:</strong> {{uploadDate}}</p>
 <p><strong>Uploaded by:</strong> {{uploadedBy}}</p>
 </div>
 <p>You can view this document by logging into your Polaris Health account.</p>
 <p><a href="{{loginUrl}}" style="background: #16a34a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">View Document</a></p>
 <p>Best regards,<br>The Polaris Health Team</p>
 </div>
 `,
  },
  biomarker_alert: {
    subject: "Biomarker Alert: {{biomarkerName}} - {{value}} {{unit}}",
    htmlBody: `
 <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
 <h2 style="color: #dc2626;">Biomarker Alert</h2>
 <p>Hi {{firstName}},</p>
 <p>We've detected a notable result in your recent biomarker test:</p>
 <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
 <h3>{{biomarkerName}}</h3>
 <p><strong>Value:</strong> <span style="font-size: 18px; color: #dc2626;">{{value}} {{unit}}</span></p>
 <p><strong>Normal Range:</strong> {{normalRange}}</p>
 <p><strong>Test Date:</strong> {{testDate}}</p>
 </div>
 <p><strong>Recommendation:</strong> {{recommendation}}</p>
 <p>Please contact your healthcare provider to discuss these results.</p>
 <p><a href="{{loginUrl}}" style="background: #dc2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">View Results</a></p>
 <p>Best regards,<br>The Polaris Health Team</p>
 </div>
 `,
  },
  weekly_digest: {
    subject: "Your Weekly Health Digest - Week of {{weekOf}}",
    htmlBody: `
 <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
 <h2 style="color: #059669;">Your Weekly Health Digest</h2>
 <p>Hi {{firstName}},</p>
 <p>Here's a summary of your health activities for the week of {{weekOf}}:</p>

 {{#if appointments}}
 <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0;">
 <h3>Appointments</h3>
 {{#each appointments}}
 <p><strong>{{date}}</strong> - {{title}} with {{provider}}</p>
 {{/each}}
 </div>
 {{/if}}

 {{#if documents}}
 <div style="background: #eff6ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
 <h3>New Documents</h3>
 {{#each documents}}
 <p><strong>{{title}}</strong> - {{type}} ({{date}})</p>
 {{/each}}
 </div>
 {{/if}}

 {{#if biomarkers}}
 <div style="background: #fefce8; padding: 20px; border-radius: 8px; margin: 20px 0;">
 <h3>Biomarker Results</h3>
 {{#each biomarkers}}
 <p><strong>{{name}}</strong>: {{value}} {{unit}} {{#if trend}}({{trend}}){{/if}}</p>
 {{/each}}
 </div>
 {{/if}}

 <p><a href="{{dashboardUrl}}" style="background: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">View Full Dashboard</a></p>
 <p>Best regards,<br>The Polaris Health Team</p>
 </div>
 `,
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
    console.warn("Failed to parse notification categories", { error });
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
}): Promise<{ notifications: EmailNotification[]; total: number }> {
  const emailAddress = await resolveUserEmail(userId);

  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const safeOffset = Math.max(offset, 0);

  const whereClause = status
    ? and(
        eq(emailNotifications.to, emailAddress),
        eq(emailNotifications.status, status),
      )
    : eq(emailNotifications.to, emailAddress);

  const [rows, totalRows] = await Promise.all([
    db
      .select()
      .from(emailNotifications)
      .where(whereClause)
      .orderBy(desc(emailNotifications.createdAt))
      .limit(safeLimit)
      .offset(safeOffset),
    db
      .select({ value: count(emailNotifications.id) })
      .from(emailNotifications)
      .where(whereClause),
  ]);

  const notifications = rows.map((row) => ({
    id: row.id,
    to: row.to,
    subject: row.subject,
    template: row.template,
    data: row.data
      ? (JSON.parse(row.data) as Record<string, unknown>)
      : undefined,
    priority: row.priority,
    scheduledAt: toIsoTimestamp(row.scheduledAt) ?? undefined,
    sentAt: toIsoTimestamp(row.sentAt) ?? undefined,
    status: row.status as EmailNotification["status"],
    retryCount: row.retryCount ?? 0,
    lastError: row.lastError ?? undefined,
    createdAt: toIsoTimestamp(row.createdAt) ?? undefined,
  }));

  return {
    notifications,
    total: totalRows.at(0)?.value ?? 0,
  };
}

export async function getNotificationStatsForUser(userId: string) {
  const emailAddress = await resolveUserEmail(userId);

  const statusBuckets = await db
    .select({
      status: emailNotifications.status,
      value: count(emailNotifications.id),
    })
    .from(emailNotifications)
    .where(eq(emailNotifications.to, emailAddress))
    .groupBy(emailNotifications.status);

  const recentRows = await db
    .select({
      status: emailNotifications.status,
      createdAt: emailNotifications.createdAt,
    })
    .from(emailNotifications)
    .where(eq(emailNotifications.to, emailAddress))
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

  const now = new Date();
  await db.insert(emailNotifications).values({
    id: crypto.randomUUID(),
    to: emailAddress,
    subject: `Test: ${template.subject.replace(/{{.*?}}/g, "sample")}`,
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
    await this.processNotification(id);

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
    const pendingNotifications = await this.getPendingNotifications();

    for (const notification of pendingNotifications) {
      if (
        notification.scheduledAt &&
        new Date(notification.scheduledAt) > new Date()
      ) {
        continue; // Skip if not yet scheduled
      }

      await this.processNotification(notification.id);
    }
  }

  // Send templated email
  async sendTemplatedEmail(
    to: string,
    templateId: string,
    data: Record<string, unknown>,
    options: {
      priority?: EmailNotification["priority"];
      scheduledAt?: string;
      language?: LanguageCode;
    } = {},
  ): Promise<string> {
    const language = resolveLanguage(data, options.language);
    const template = resolveEmailTemplate(templateId, language, data);
    if (!template) {
      throw new Error(`Email template ${templateId} not found`);
    }

    const dataWithLanguage = { ...data, language };
    const subject = this.replaceTemplateVariables(
      template.subject,
      dataWithLanguage,
      "subject",
    );

    return this.sendNotification({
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
      console.error("Failed to get user preferences:", error);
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
      console.error("Failed to update user preferences:", error);
      throw error;
    }
  }

  // Check if user should receive notification
  async shouldSendNotification(
    userId: string,
    category: string,
  ): Promise<boolean> {
    const preferences = await this.getUserPreferences(userId);
    if (!preferences || !preferences.enabled) {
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
      await this.env.DB.prepare(`
 INSERT INTO email_notifications (
 id, "to", subject, template, data, priority, scheduled_at,
 status, retry_count, last_error, created_at
 ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
 `)
        .bind(
          notification.id,
          notification.to,
          notification.subject,
          notification.template,
          JSON.stringify(notification.data),
          notification.priority,
          notification.scheduledAt ?? null,
          notification.status,
          notification.retryCount,
          notification.lastError ?? null,
          createdAt,
        )
        .run();
    } catch (error) {
      console.error("Failed to store notification:", error);
      throw error;
    }
  }

  private async getPendingNotifications(): Promise<EmailNotification[]> {
    try {
      const { results } = await this.env.DB.prepare(`
 SELECT * FROM email_notifications
 WHERE status = 'pending'
 ORDER BY priority DESC, created_at ASC
 LIMIT 100
 `).all();

      return (results ?? []).map((row) => ({
        ...row,
        data: row.data ? JSON.parse(row.data as string) : undefined,
      })) as EmailNotification[];
    } catch (error) {
      console.error("Failed to get pending notifications:", error);
      return [];
    }
  }

  private async processNotification(notificationId: string): Promise<void> {
    try {
      const notification = await this.getNotification(notificationId);
      if (!notification || notification.status !== "pending") {
        return;
      }

      const language = resolveLanguage(notification.data);
      const template = resolveEmailTemplate(
        notification.template,
        language,
        notification.data ?? {},
      );
      const htmlBody = template
        ? this.replaceTemplateVariables(
            template.htmlBody,
            notification.data ?? {},
            "html",
          )
        : "";

      // Send email using your email service (e.g., SendGrid, AWS SES, etc.)
      const success = await this.sendEmail({
        to: notification.to,
        subject: notification.subject,
        htmlBody,
        textBody: template?.textBody
          ? this.replaceTemplateVariables(
              template.textBody,
              notification.data ?? {},
              "text",
            )
          : "",
      });

      if (success) {
        await this.updateNotificationStatus(notificationId, "sent");
      } else {
        await this.updateNotificationStatus(
          notificationId,
          "failed",
          "Email sending failed",
        );
      }
    } catch (error) {
      console.error(`Failed to process notification ${notificationId}:`, error);
      await this.updateNotificationStatus(
        notificationId,
        "failed",
        (error as Error).message,
      );
    }
  }

  private async getNotification(id: string): Promise<EmailNotification | null> {
    try {
      const result = await this.env.DB.prepare(`
 SELECT * FROM email_notifications WHERE id = ?1
 `)
        .bind(id)
        .first();

      return result
        ? ({
            ...result,
            data: JSON.parse(result.data as string),
          } as EmailNotification)
        : null;
    } catch (error) {
      console.error("Failed to get notification:", error);
      return null;
    }
  }

  private async updateNotificationStatus(
    id: string,
    status: EmailNotification["status"],
    error?: string,
  ): Promise<void> {
    try {
      await this.env.DB.prepare(`
 UPDATE email_notifications
 SET status = ?1, sent_at = ?2, last_error = ?3
 WHERE id = ?4
 `)
        .bind(
          status,
          status === "sent" ? new Date().toISOString() : null,
          error || null,
          id,
        )
        .run();
    } catch (error) {
      console.error("Failed to update notification status:", error);
    }
  }

  private async sendEmail(email: {
    to: string;
    subject: string;
    htmlBody: string;
    textBody: string;
  }): Promise<boolean> {
    const runtimeEnv = this.env as EmailWorkerEnv;
    const messageId = await sendEmailMessage(runtimeEnv, {
      to: email.to,
      subject: email.subject,
      html: email.htmlBody,
      text: email.textBody,
    });

    return Boolean(messageId);
  }

  private replaceTemplateVariables(
    template: string,
    data: Record<string, unknown>,
    mode: TemplateRenderMode,
  ): string {
    let result = template;

    for (const [key, value] of Object.entries(data)) {
      const regex = new RegExp(`{{${key}}}`, "g");
      result = result.replace(regex, renderTemplateVariable(key, value, mode));
    }

    return result.replace(/\{\{[a-zA-Z0-9_]+\}\}/gu, "");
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
