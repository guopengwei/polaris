import type { Env } from "@workers/shared/bindings";
import { and, eq, isNull, or } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import { emailNotifications } from "~/lib/database/schema";
import { sendEmail } from "~/lib/services/email-sender.server";
import { reportError } from "~/lib/utils/error-reporting.server";

// Email template rendering with Handlebars-style syntax
function renderTemplate(
  template: string,
  data: Record<string, unknown>,
): string {
  let result = template;

  // Replace simple variables {{var}}
  for (const [key, value] of Object.entries(data)) {
    const regex = new RegExp(`{{${key}}}`, "g");
    result = result.replace(regex, String(value ?? ""));
  }

  // Handle {{#if var}} blocks
  result = result.replace(
    /{{#if\s+(\w+)}}([\s\S]*?){{\/if}}/g,
    (_, varName, content) => {
      return data[varName] ? content : "";
    },
  );

  // Clean up remaining template syntax
  result = result.replace(/{{#each.*?}}[\s\S]*?{{\/each}}/g, "");

  return result;
}

// Email template definitions
const emailTemplates: Record<
  string,
  { subject: string; htmlBody: string; textBody?: string }
> = {
  todo_created: {
    subject: "New Task: {{title}}",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0891b2;">New Task Added</h2>
        <p>Hi {{firstName}},</p>
        <p>A new task has been added{{#if createdByName}} by {{createdByName}}{{/if}}:</p>
        <div style="background: #ecfeff; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #0891b2;">
          <h3>{{title}}</h3>
          {{#if dueDate}}<p><strong>Due:</strong> {{dueDate}}</p>{{/if}}
          {{#if priority}}<p><strong>Priority:</strong> <span style="text-transform: uppercase; color: {{priorityColor}}">{{priority}}</span></p>{{/if}}
          {{#if category}}<p><strong>Category:</strong> {{category}}</p>{{/if}}
          {{#if notes}}<p><strong>Notes:</strong> {{notes}}</p>{{/if}}
        </div>
        <p><a href="{{todosUrl}}" style="background: #0891b2; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">View Tasks</a></p>
        <p>Best regards,<br>The Polaris Health Team</p>
      </div>
    `,
    textBody: `
Hi {{firstName}},

A new task has been added{{#if createdByName}} by {{createdByName}}{{/if}}:

Task: {{title}}
{{#if dueDate}}Due: {{dueDate}}{{/if}}
{{#if priority}}Priority: {{priority}}{{/if}}
{{#if category}}Category: {{category}}{{/if}}
{{#if notes}}Notes: {{notes}}{{/if}}

View all your tasks: {{todosUrl}}

Best regards,
The Polaris Health Team
    `.trim(),
  },

  todo_due_soon: {
    subject: "Reminder: {{title}} due in 24 hours",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #f59e0b;">Task Due Soon</h2>
        <p>Hi {{firstName}},</p>
        <p>This is a reminder that the following task is due in 24 hours:</p>
        <div style="background: #fffbeb; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
          <h3>{{title}}</h3>
          <p><strong>Due:</strong> {{dueDate}}</p>
          {{#if priority}}<p><strong>Priority:</strong> <span style="text-transform: uppercase; color: {{priorityColor}}">{{priority}}</span></p>{{/if}}
          {{#if category}}<p><strong>Category:</strong> {{category}}</p>{{/if}}
          {{#if notes}}<p><strong>Notes:</strong> {{notes}}</p>{{/if}}
        </div>
        <p>Don't forget to complete this task before the deadline!</p>
        <p><a href="{{todosUrl}}" style="background: #f59e0b; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">View Tasks</a></p>
        <p>Best regards,<br>The Polaris Health Team</p>
      </div>
    `,
    textBody: `
Hi {{firstName}},

This is a reminder that the following task is due in 24 hours:

Task: {{title}}
Due: {{dueDate}}
{{#if priority}}Priority: {{priority}}{{/if}}
{{#if category}}Category: {{category}}{{/if}}
{{#if notes}}Notes: {{notes}}{{/if}}

Don't forget to complete this task before the deadline!

View tasks: {{todosUrl}}

Best regards,
The Polaris Health Team
    `.trim(),
  },

  todo_due_urgent: {
    subject: "Urgent: {{title}} due in 1 hour",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">Urgent Task Reminder</h2>
        <p>Hi {{firstName}},</p>
        <p><strong>This task is due in 1 hour:</strong></p>
        <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
          <h3>{{title}}</h3>
          <p><strong>Due:</strong> {{dueDate}}</p>
          {{#if priority}}<p><strong>Priority:</strong> <span style="text-transform: uppercase; color: {{priorityColor}}">{{priority}}</span></p>{{/if}}
          {{#if category}}<p><strong>Category:</strong> {{category}}</p>{{/if}}
          {{#if notes}}<p><strong>Notes:</strong> {{notes}}</p>{{/if}}
        </div>
        <p>Please complete this task as soon as possible!</p>
        <p><a href="{{todosUrl}}" style="background: #dc2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">View Tasks</a></p>
        <p>Best regards,<br>The Polaris Health Team</p>
      </div>
    `,
    textBody: `
Hi {{firstName}},

URGENT: This task is due in 1 hour!

Task: {{title}}
Due: {{dueDate}}
{{#if priority}}Priority: {{priority}}{{/if}}
{{#if category}}Category: {{category}}{{/if}}
{{#if notes}}Notes: {{notes}}{{/if}}

Please complete this task as soon as possible!

View tasks: {{todosUrl}}

Best regards,
The Polaris Health Team
    `.trim(),
  },
};

/**
 * Process pending email notifications from the database
 * This should be called periodically by the notifications worker
 */
export async function processEmailNotifications(_env?: Env) {
  console.log("[Email Processor] Starting to process pending emails...");

  const now = new Date();
  const maxRetries = 3;

  // Fetch pending notifications that are ready to be sent
  const pendingEmails = await db
    .select()
    .from(emailNotifications)
    .where(
      and(
        eq(emailNotifications.status, "pending"),
        or(
          isNull(emailNotifications.scheduledAt),
          eq(emailNotifications.scheduledAt, emailNotifications.scheduledAt), // Get all for now, can add time check later
        ),
        or(
          isNull(emailNotifications.retryCount),
          eq(emailNotifications.retryCount, 0), // Only process if retry count is null or 0 initially
        ),
      ),
    )
    .limit(50); // Process in batches

  console.log(`[Email Processor] Found ${pendingEmails.length} pending emails`);

  let sent = 0;
  let failed = 0;

  for (const notification of pendingEmails) {
    try {
      // Skip if already retried too many times
      if ((notification.retryCount ?? 0) >= maxRetries) {
        await db
          .update(emailNotifications)
          .set({
            status: "failed",
            lastError: `Max retries (${maxRetries}) exceeded`,
          })
          .where(eq(emailNotifications.id, notification.id));
        failed++;
        continue;
      }

      // Parse notification data
      const data = notification.data
        ? (JSON.parse(notification.data) as Record<string, unknown>)
        : {};

      // Get template
      const template = emailTemplates[notification.template];
      if (!template) {
        console.error(`Unknown email template: ${notification.template}`);
        await db
          .update(emailNotifications)
          .set({
            status: "failed",
            lastError: `Unknown template: ${notification.template}`,
          })
          .where(eq(emailNotifications.id, notification.id));
        failed++;
        continue;
      }

      // Render subject and body
      const subject = renderTemplate(template.subject, data);
      const html = renderTemplate(template.htmlBody, data);
      const text = template.textBody
        ? renderTemplate(template.textBody, data)
        : undefined;

      // Send email using the real email sender
      const result = await sendEmail({
        to: notification.to,
        subject,
        html,
        text,
      });

      if (result.success) {
        // Mark as sent
        await db
          .update(emailNotifications)
          .set({
            status: "sent",
            sentAt: now,
            lastError: null,
          })
          .where(eq(emailNotifications.id, notification.id));
        sent++;
        console.log(
          `[Email Processor] Sent email to ${notification.to}: ${subject}`,
        );
      } else {
        // Mark as failed and increment retry count
        await db
          .update(emailNotifications)
          .set({
            status:
              (notification.retryCount ?? 0) + 1 >= maxRetries
                ? "failed"
                : "pending",
            lastError: result.error ?? "Unknown error",
            retryCount: (notification.retryCount ?? 0) + 1,
          })
          .where(eq(emailNotifications.id, notification.id));
        failed++;
        console.error(
          `[Email Processor] Failed to send email: ${result.error}`,
        );
      }
    } catch (error) {
      // Handle unexpected errors
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      await db
        .update(emailNotifications)
        .set({
          status:
            (notification.retryCount ?? 0) + 1 >= maxRetries
              ? "failed"
              : "pending",
          lastError: errorMessage,
          retryCount: (notification.retryCount ?? 0) + 1,
        })
        .where(eq(emailNotifications.id, notification.id));

      failed++;

      reportError("Email notification processing error", error, {
        notificationId: notification.id,
        template: notification.template,
        to: notification.to,
      });
    }
  }

  console.log(`[Email Processor] Completed: ${sent} sent, ${failed} failed`);

  return { sent, failed, total: pendingEmails.length };
}
