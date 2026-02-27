import type { Env } from "@workers/shared/bindings";
import { and, count, desc, eq } from "drizzle-orm";
import { Resend } from "resend";
import { z } from "zod";

import { db } from "~/lib/database/db.server";
import {
  emailNotifications,
  notificationPreferences,
  user,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode } from "~/lib/i18n/types";

type EmailWorkerEnv = Env & {
  RESEND_API_KEY?: string;
  EMAIL_SENDER_NAME?: string;
  EMAIL_SENDER_ADDRESS?: string;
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

type LocalizedTemplate = {
  subject: string;
  html: string;
  text?: string;
};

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

  manage_access_request_patient: {
    id: "manage_access_request_patient",
    name: "Manage Access Request (Patient)",
    subject: "{{caregiverName}} requested manage access",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Manage Access Request</h2>
        <p>Hi {{patientName}},</p>
        <p>{{caregiverName}} ({{caregiverEmail}}) requested manage-level access to help triage documents and tasks.</p>
        <p>Please review and respond to this request:</p>
        <p><a href="{{dashboardUrl}}" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Review request</a></p>
        <p>If you've already responded, you can ignore this message.</p>
      </div>
    `,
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
    subject: "Your manage access request was {{decision}}",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0d9488;">Manage Access Update</h2>
        <p>Hi {{caregiverName}},</p>
        <p>Your manage access request for {{patientName}} was {{decision}}.</p>
        <p>You can review your patient workspace for details.</p>
        <p><a href="{{dashboardUrl}}" style="background: #0d9488; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Open workspace</a></p>
        <p>If you have any questions, please reach out to the caregivers.</p>
      </div>
    `,
    variables: ["caregiverName", "patientName", "decision", "dashboardUrl"],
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

  todo_created: {
    id: "todo_created",
    name: "Task Created",
    subject: "New Task: {{title}}",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0891b2;">New Task Added</h2>
        <p>Hi {{firstName}},</p>
        <p>A new task has been added {{#if createdByName}}by {{createdByName}}{{/if}}:</p>
        <div style="background: #ecfeff; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #0891b2;">
          <h3>{{title}}</h3>
          {{#if dueDate}}<p><strong>Due:</strong> {{dueDate}}</p>{{/if}}
          {{#if priority}}<p><strong>Priority:</strong> <span style="text-transform: uppercase; color: {{#if priorityColor}}{{priorityColor}}{{else}}#64748b{{/if}}">{{priority}}</span></p>{{/if}}
          {{#if category}}<p><strong>Category:</strong> {{category}}</p>{{/if}}
          {{#if notes}}<p><strong>Notes:</strong> {{notes}}</p>{{/if}}
        </div>
        <p><a href="{{todosUrl}}" style="background: #0891b2; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">View Tasks</a></p>
        <p>Best regards,<br>The Polaris Health Team</p>
      </div>
    `,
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
    subject: "Reminder: {{title}} due in 24 hours",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #f59e0b;">Task Due Soon</h2>
        <p>Hi {{firstName}},</p>
        <p>This is a reminder that the following task is due in 24 hours:</p>
        <div style="background: #fffbeb; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
          <h3>{{title}}</h3>
          <p><strong>Due:</strong> {{dueDate}}</p>
          {{#if priority}}<p><strong>Priority:</strong> <span style="text-transform: uppercase; color: {{#if priorityColor}}{{priorityColor}}{{else}}#64748b{{/if}}">{{priority}}</span></p>{{/if}}
          {{#if category}}<p><strong>Category:</strong> {{category}}</p>{{/if}}
          {{#if notes}}<p><strong>Notes:</strong> {{notes}}</p>{{/if}}
        </div>
        <p>Don't forget to complete this task before the deadline!</p>
        <p><a href="{{todosUrl}}" style="background: #f59e0b; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">View Tasks</a></p>
        <p>Best regards,<br>The Polaris Health Team</p>
      </div>
    `,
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
    subject: "Urgent: {{title}} due in 1 hour",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">Urgent Task Reminder</h2>
        <p>Hi {{firstName}},</p>
        <p><strong>This task is due in 1 hour:</strong></p>
        <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
          <h3>{{title}}</h3>
          <p><strong>Due:</strong> {{dueDate}}</p>
          {{#if priority}}<p><strong>Priority:</strong> <span style="text-transform: uppercase; color: {{#if priorityColor}}{{priorityColor}}{{else}}#64748b{{/if}}">{{priority}}</span></p>{{/if}}
          {{#if category}}<p><strong>Category:</strong> {{category}}</p>{{/if}}
          {{#if notes}}<p><strong>Notes:</strong> {{notes}}</p>{{/if}}
        </div>
        <p>Please complete this task as soon as possible!</p>
        <p><a href="{{todosUrl}}" style="background: #dc2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">View Tasks</a></p>
        <p>Best regards,<br>The Polaris Health Team</p>
      </div>
    `,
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
    subject: "{{patientName}} invited you to join their caregivers",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">You've Been Invited to Caregivers</h2>
        <p>Hi {{caregiverName}},</p>
        <p>{{patientName}} has invited you to join their caregivers on Polaris Health.</p>
        <div style="background: #eff6ff; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2563eb;">
          <p><strong>Patient:</strong> {{patientName}}</p>
          {{#if relationship}}<p><strong>Your role:</strong> {{relationship}}</p>{{/if}}
          <p><strong>Invitation expires:</strong> {{expirationDate}}</p>
        </div>
        <p>As caregivers, you'll be able to:</p>
        <ul style="line-height: 1.8;">
          <li>View medical documents and health records</li>
          <li>Read messages and communications</li>
          <li>See tasks and appointments</li>
        </ul>
        <p><a href="{{acceptInvitationUrl}}" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin-top: 10px;">Accept Invitation</a></p>
        <p>If you don't recognize this patient or don't want to join their caregivers, you can safely ignore this email.</p>
        <p>Best regards,<br>The Polaris Health Team</p>
      </div>
    `,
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
    subject: "{{caregiverName}} accepted your invitation",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #16a34a;">Invitation Accepted</h2>
        <p>Hi {{patientName}},</p>
        <p>{{caregiverName}} has accepted your invitation to join your caregivers.</p>
        <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #16a34a;">
          <p><strong>Caregivers:</strong> {{caregiverName}}</p>
          <p><strong>Email:</strong> {{caregiverEmail}}</p>
          {{#if relationship}}<p><strong>Relationship:</strong> {{relationship}}</p>{{/if}}
          <p><strong>Access level:</strong> View Only</p>
        </div>
        <p>They can now view your health information. You can update their permissions anytime from your caregivers settings.</p>
        <p><a href="{{caregiversUrl}}" style="background: #16a34a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Manage Caregivers</a></p>
        <p>Best regards,<br>The Polaris Health Team</p>
      </div>
    `,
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
    subject: "{{patientName}} cancelled your invitation",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #64748b;">Invitation Cancelled</h2>
        <p>Hi {{caregiverName}},</p>
        <p>{{patientName}} has cancelled their invitation for you to join their caregivers.</p>
        <p>If you have any questions about this, please reach out to them directly.</p>
        <p>Best regards,<br>The Polaris Health Team</p>
      </div>
    `,
    variables: ["caregiverName", "patientName"],
    category: "transactional",
  },

  caregiver_invitation_resent: {
    id: "caregiver_invitation_resent",
    name: "Caregivers Invitation Resent",
    subject: "Reminder: {{patientName}} invited you to their caregivers",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Invitation Reminder</h2>
        <p>Hi {{caregiverName}},</p>
        <p>This is a reminder that {{patientName}} has invited you to join their caregivers on Polaris Health.</p>
        <div style="background: #eff6ff; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2563eb;">
          <p><strong>Patient:</strong> {{patientName}}</p>
          {{#if relationship}}<p><strong>Your role:</strong> {{relationship}}</p>{{/if}}
          <p><strong>Invitation expires:</strong> {{newExpirationDate}}</p>
        </div>
        <p><a href="{{acceptInvitationUrl}}" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Accept Invitation</a></p>
        <p>Best regards,<br>The Polaris Health Team</p>
      </div>
    `,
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
    subject: "Your permissions for {{patientName}} have been updated",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0891b2;">Permissions Updated</h2>
        <p>Hi {{caregiverName}},</p>
        <p>{{patientName}} has updated your permissions for their health information.</p>
        <div style="background: #ecfeff; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #0891b2;">
          <p><strong>Previous permission:</strong> {{previousPermission}}</p>
          <p><strong>New permission:</strong> {{newPermission}}</p>
        </div>
        {{#if newPermission === 'Can Manage'}}
        <p>You can now:</p>
        <ul style="line-height: 1.8;">
          <li>Upload and manage documents</li>
          <li>Send messages to the patient and team</li>
          <li>Create and update tasks</li>
        </ul>
        {{else}}
        <p>You can:</p>
        <ul style="line-height: 1.8;">
          <li>View medical documents and health records</li>
          <li>Read messages and communications</li>
          <li>See tasks and appointments</li>
        </ul>
        {{/if}}
        <p><a href="{{supportWorkspaceUrl}}" style="background: #0891b2; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Open Support Workspace</a></p>
        <p>Best regards,<br>The Polaris Health Team</p>
      </div>
    `,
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
    subject:
      "Your access to {{patientName}}'s health information has been revoked",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">Access Revoked</h2>
        <p>Hi {{caregiverName}},</p>
        <p>{{patientName}} has revoked your access to their health information on Polaris Health.</p>
        <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
          <p>You no longer have access to:</p>
          <ul>
            <li>Medical documents and health records</li>
            <li>Messages and communications</li>
            <li>Tasks and appointments</li>
          </ul>
        </div>
        <p>If you believe this was done in error, please contact {{patientName}} directly.</p>
        <p>Best regards,<br>The Polaris Health Team</p>
      </div>
    `,
    variables: ["caregiverName", "patientName"],
    category: "transactional",
  },

  caregiver_manage_access_approved: {
    id: "caregiver_manage_access_approved",
    name: "Manage Access Request Approved",
    subject: "{{patientName}} approved your manage access request",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #16a34a;">Manage Access Approved</h2>
        <p>Hi {{caregiverName}},</p>
        <p>Good news! {{patientName}} has approved your request for manage-level access.</p>
        <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #16a34a;">
          <p>You can now:</p>
          <ul style="line-height: 1.8;">
            <li>Upload and manage medical documents</li>
            <li>Send messages to the patient and team</li>
            <li>Create, assign, and update tasks</li>
            <li>View all health information</li>
          </ul>
        </div>
        <p><a href="{{supportWorkspaceUrl}}" style="background: #16a34a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Open Support Workspace</a></p>
        <p>Best regards,<br>The Polaris Health Team</p>
      </div>
    `,
    variables: ["caregiverName", "patientName", "supportWorkspaceUrl"],
    category: "transactional",
  },

  caregiver_manage_access_denied: {
    id: "caregiver_manage_access_denied",
    name: "Manage Access Request Denied",
    subject: "{{patientName}} declined your manage access request",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #64748b;">Manage Access Request Declined</h2>
        <p>Hi {{caregiverName}},</p>
        <p>{{patientName}} has declined your request for manage-level access.</p>
        <p>You still have view-only access to their health information. If you have questions about this decision, please reach out to {{patientName}} directly.</p>
        <p><a href="{{supportWorkspaceUrl}}" style="background: #64748b; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Open Support Workspace</a></p>
        <p>Best regards,<br>The Polaris Health Team</p>
      </div>
    `,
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
      },
    });
    if (!owner) {
      return null;
    }
    return {
      userId: owner.id,
      email: owner.email,
      name: owner.name,
      isProxyTarget: true,
    };
  }

  return {
    userId: patient.id,
    email: patient.email,
    name: patient.name,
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
  return Object.values(emailTemplates);
}

export async function queueTestEmailForUser(
  userId: string,
  payload: { template: string; data?: Record<string, unknown> },
): Promise<void> {
  const emailAddress = await resolveUserEmail(userId);
  const template = emailTemplates[payload.template];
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
    const template =
      getLocalizedTemplate(templateId, language) || emailTemplates[templateId];
    if (!template) {
      throw new Error(`Email template ${templateId} not found`);
    }

    const dataWithLanguage = { ...data, language };
    const subject = this.replaceTemplateVariables(
      template.subject,
      dataWithLanguage,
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
      const template =
        getLocalizedTemplate(notification.template, language) ||
        emailTemplates[notification.template];
      const htmlBody = template
        ? this.replaceTemplateVariables(
            template.htmlBody,
            notification.data ?? {},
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
    const apiKey = runtimeEnv.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error("RESEND_API_KEY is not configured");
    }

    const senderName = runtimeEnv.EMAIL_SENDER_NAME ?? "Polaris Health";
    const senderAddress = runtimeEnv.EMAIL_SENDER_ADDRESS ?? "support@dpath.ai";

    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: `${senderName} <${senderAddress}>`,
      to: email.to,
      subject: email.subject,
      html: email.htmlBody,
      text: email.textBody,
    });

    if (error) {
      throw new Error(error.message);
    }

    return Boolean(data?.id);
  }

  private replaceTemplateVariables(
    template: string,
    data: Record<string, unknown>,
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
