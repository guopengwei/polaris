import type { Env } from "@workers/shared/bindings";

export interface EmailNotification {
  id: string;
  to: string;
  subject: string;
  template: string;
  data?: Record<string, any>;
  priority?: "low" | "normal" | "high";
  scheduledAt?: string;
  sentAt?: string;
  status: "pending" | "sent" | "failed" | "cancelled";
  retryCount?: number;
  lastError?: string;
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

export interface NotificationPreference {
  userId: string;
  email: string;
  enabled: boolean;
  categories: {
    appointments: boolean;
    documents: boolean;
    messages: boolean;
    biomarkers: boolean;
    system: boolean;
    marketing: boolean;
  };
  frequency: "immediate" | "daily" | "weekly" | "never";
  digestTime?: string; // HH:MM format for daily/weekly digests
}

// Email template definitions
const emailTemplates: Record<string, EmailTemplate> = {
  appointment_reminder: {
    id: "appointment_reminder",
    name: "Appointment Reminder",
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
    variables: ["firstName", "title", "date", "time", "location", "provider"],
    category: "transactional",
  },

  document_uploaded: {
    id: "document_uploaded",
    name: "Document Uploaded",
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
    subject: "New Message from {{senderName}}",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #7c3aed;">New Message</h2>
        <p>Hi {{firstName}},</p>
        <p>You have received a new message from {{senderName}}:</p>
        <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p><strong>From:</strong> {{senderName}}</p>
          <p><strong>Sent:</strong> {{sentTime}}</p>
          <hr style="margin: 15px 0; border: none; border-top: 1px solid #e5e7eb;">
          <p>{{message}}</p>
        </div>
        <p><a href="{{messageUrl}}" style="background: #7c3aed; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">View Message</a></p>
        <p>Best regards,<br>The Polaris Health Team</p>
      </div>
    `,
    variables: ["firstName", "senderName", "sentTime", "message", "messageUrl"],
    category: "transactional",
  },

  weekly_digest: {
    id: "weekly_digest",
    name: "Weekly Health Digest",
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
};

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
    data: Record<string, any>,
    options: {
      priority?: EmailNotification["priority"];
      scheduledAt?: string;
    } = {},
  ): Promise<string> {
    const template = emailTemplates[templateId];
    if (!template) {
      throw new Error(`Email template ${templateId} not found`);
    }

    const subject = this.replaceTemplateVariables(template.subject, data);
    const htmlBody = this.replaceTemplateVariables(template.htmlBody, data);

    return this.sendNotification({
      to,
      subject,
      template: templateId,
      data,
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
      await this.env.DB.prepare(`
        INSERT INTO email_notifications (
          id, to, subject, template, data, priority, scheduled_at,
          status, retry_count, last_error
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
      `)
        .bind(
          notification.id,
          notification.to,
          notification.subject,
          notification.template,
          JSON.stringify(notification.data),
          notification.priority,
          notification.scheduledAt,
          notification.status,
          notification.retryCount,
          notification.lastError,
        )
        .run();
    } catch (error) {
      console.error("Failed to store notification:", error);
      throw error;
    }
  }

  private async getPendingNotifications(): Promise<EmailNotification[]> {
    try {
      const results = await this.env.DB.prepare(`
        SELECT * FROM email_notifications
        WHERE status = 'pending'
        ORDER BY priority DESC, created_at ASC
        LIMIT 100
      `).all();

      return results.map((row: any) => ({
        ...row,
        data: JSON.parse(row.data as string),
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

      const template = emailTemplates[notification.template];
      const htmlBody = template ? template.htmlBody : "";

      // Send email using your email service (e.g., SendGrid, AWS SES, etc.)
      const success = await this.sendEmail({
        to: notification.to,
        subject: notification.subject,
        htmlBody,
        textBody: template?.textBody || "",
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
    // This would integrate with your email service provider
    // For now, we'll simulate the sending process

    console.log(`Sending email to ${email.to}: ${email.subject}`);

    // Simulate email sending delay
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Simulate 95% success rate
    return Math.random() > 0.05;
  }

  private replaceTemplateVariables(
    template: string,
    data: Record<string, any>,
  ): string {
    let result = template;

    for (const [key, value] of Object.entries(data)) {
      const regex = new RegExp(`{{${key}}}`, "g");
      result = result.replace(regex, String(value));
    }

    return result;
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
