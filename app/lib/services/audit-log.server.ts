import type { UserRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { supportAuditEntries } from "~/lib/database/schema";

/**
 * Audit event actions that can be logged
 */
export const AUDIT_ACTIONS = {
  // Workspace access
  VIEWED_WORKSPACE: "viewed_workspace",
  VIEWED_SUMMARY: "viewed_summary",
  VIEWED_DOCUMENTS: "viewed_documents",
  VIEWED_MESSAGES: "viewed_messages",
  VIEWED_TASKS: "viewed_tasks",
  VIEWED_ACCESS: "viewed_access",

  // Document actions
  VIEWED_DOCUMENT: "viewed_document",
  UPLOADED_DOCUMENT: "uploaded_document",
  APPROVED_EXTRACTION: "approved_extraction",
  FLAGGED_DOCUMENT: "flagged_document",
  ARCHIVED_DOCUMENT: "archived_document",
  ADDED_DOCUMENT_NOTE: "added_document_note",

  // Message actions
  SENT_MESSAGE: "sent_message",
  MARKED_MESSAGES_READ: "marked_messages_read",
  ARCHIVED_THREAD: "archived_thread",

  // Task actions
  CREATED_TASK: "created_task",
  UPDATED_TASK: "updated_task",
  MOVED_TASK: "moved_task",
  COMPLETED_TASK: "completed_task",
  ASSIGNED_TASK: "assigned_task",
  DELETED_TASK: "deleted_task",
  ADDED_TASK_NOTE: "added_task_note",

  // Permission actions
  UPDATED_PERMISSIONS: "updated_permissions",
  REQUEST_MANAGE_ACCESS: "request_manage_access",
  APPROVE_MANAGE_ACCESS: "approve_manage_access",
  DENY_MANAGE_ACCESS: "deny_manage_access",
  INVITED_CAREGIVER: "invited_caregiver",
  REVOKED_CAREGIVER: "revoked_caregiver",
  ACCEPTED_INVITATION: "accepted_invitation",

  // Other actions
  EXPORTED_DATA: "exported_data",
  VIEWED_AUDIT_LOG: "viewed_audit_log",
  GRANTED_CAMPAIGN_CONSENT: "granted_campaign_consent",
  REVOKED_CAMPAIGN_CONSENT: "revoked_campaign_consent",
  REQUESTED_CAMPAIGN_EXPORT: "requested_campaign_export",
  UPDATED_CAMPAIGN_STATUS: "updated_campaign_status",
  QUEUED_PAYMENT_BATCH: "queued_payment_batch",
} as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];

/**
 * Resource types that can be audited
 */
export const AUDIT_RESOURCE_TYPES = {
  PATIENT_WORKSPACE: "patient_workspace",
  DOCUMENT: "document",
  MESSAGE: "message",
  MESSAGE_THREAD: "message_thread",
  TASK: "task",
  CAREGIVER_ACCESS: "caregiver_access",
  AUDIT_LOG: "audit_log",
  DATA_CAMPAIGN: "data_campaign",
} as const;

export type AuditResourceType =
  (typeof AUDIT_RESOURCE_TYPES)[keyof typeof AUDIT_RESOURCE_TYPES];

/**
 * Audit entry metadata
 */
export type AuditMetadata = {
  // Common fields
  userAgent?: string;
  ipAddress?: string;
  sessionId?: string;

  // Context-specific fields
  documentTitle?: string;
  messagePreview?: string;
  taskTitle?: string;
  fieldChanged?: string;
  oldValue?: string;
  newValue?: string;
  fromColumn?: string;
  toColumn?: string;
  assigneeId?: string;
  previousLevel?: string;
  requestedLevel?: string;

  // Additional context
  [key: string]: unknown;
};

/**
 * Parameters for creating an audit entry
 */
export type CreateAuditEntryParams = {
  actorId: string;
  patientId: string;
  action: AuditAction;
  resourceType: AuditResourceType;
  resourceId?: string | null;
  metadata?: AuditMetadata;
};

/**
 * Audit entry for display
 */
export type AuditEntryDisplay = {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  createdAt: string;
  actorId: string;
  actorName: string | null;
  actorRole: UserRole | null;
  metadata: AuditMetadata | null;
};

/**
 * Create a new audit entry
 */
export async function createAuditEntry(
  params: CreateAuditEntryParams,
): Promise<void> {
  const { actorId, patientId, action, resourceType, resourceId, metadata } =
    params;

  await db.insert(supportAuditEntries).values({
    id: crypto.randomUUID(),
    actorId,
    patientId,
    action,
    resourceType,
    resourceId: resourceId ?? null,
    metadata: metadata ? JSON.stringify(metadata) : null,
    createdAt: new Date(),
  });
}

/**
 * Batch create multiple audit entries (useful for bulk operations)
 */
export async function createAuditEntries(
  entries: CreateAuditEntryParams[],
): Promise<void> {
  if (entries.length === 0) return;

  const values = entries.map((entry) => ({
    id: crypto.randomUUID(),
    actorId: entry.actorId,
    patientId: entry.patientId,
    action: entry.action,
    resourceType: entry.resourceType,
    resourceId: entry.resourceId ?? null,
    metadata: entry.metadata ? JSON.stringify(entry.metadata) : null,
    createdAt: new Date(),
  }));

  await db.insert(supportAuditEntries).values(values);
}

/**
 * Helper functions for common audit scenarios
 */

export async function logWorkspaceView(params: {
  actorId: string;
  patientId: string;
  tab:
    | "summary"
    | "documents"
    | "messages"
    | "tasks"
    | "access"
    | "marketplace"
    | "guidelines"
    | "trials"
    | "biomarkers"
    | "timeline"
    | "assistant"
    | "self-reports"
    | "deep-search"
    | "second-opinion";
  metadata?: AuditMetadata;
}): Promise<void> {
  const actionMap: Record<typeof params.tab, AuditAction> = {
    summary: AUDIT_ACTIONS.VIEWED_SUMMARY,
    documents: AUDIT_ACTIONS.VIEWED_DOCUMENTS,
    messages: AUDIT_ACTIONS.VIEWED_MESSAGES,
    tasks: AUDIT_ACTIONS.VIEWED_TASKS,
    access: AUDIT_ACTIONS.VIEWED_ACCESS,
    marketplace: AUDIT_ACTIONS.VIEWED_WORKSPACE,
    guidelines: AUDIT_ACTIONS.VIEWED_WORKSPACE,
    trials: AUDIT_ACTIONS.VIEWED_WORKSPACE,
    biomarkers: AUDIT_ACTIONS.VIEWED_WORKSPACE,
    timeline: AUDIT_ACTIONS.VIEWED_WORKSPACE,
    assistant: AUDIT_ACTIONS.VIEWED_WORKSPACE,
    "self-reports": AUDIT_ACTIONS.VIEWED_WORKSPACE,
    "deep-search": AUDIT_ACTIONS.VIEWED_WORKSPACE,
    "second-opinion": AUDIT_ACTIONS.VIEWED_WORKSPACE,
  };

  await createAuditEntry({
    actorId: params.actorId,
    patientId: params.patientId,
    action: actionMap[params.tab],
    resourceType: AUDIT_RESOURCE_TYPES.PATIENT_WORKSPACE,
    metadata: params.metadata,
  });
}

export async function logDocumentView(params: {
  actorId: string;
  patientId: string;
  documentId: string;
  documentTitle?: string;
  metadata?: AuditMetadata;
}): Promise<void> {
  await createAuditEntry({
    actorId: params.actorId,
    patientId: params.patientId,
    action: AUDIT_ACTIONS.VIEWED_DOCUMENT,
    resourceType: AUDIT_RESOURCE_TYPES.DOCUMENT,
    resourceId: params.documentId,
    metadata: {
      ...params.metadata,
      documentTitle: params.documentTitle,
    },
  });
}

export async function logDocumentUpload(params: {
  actorId: string;
  patientId: string;
  documentId: string;
  documentTitle?: string;
  metadata?: AuditMetadata;
}): Promise<void> {
  await createAuditEntry({
    actorId: params.actorId,
    patientId: params.patientId,
    action: AUDIT_ACTIONS.UPLOADED_DOCUMENT,
    resourceType: AUDIT_RESOURCE_TYPES.DOCUMENT,
    resourceId: params.documentId,
    metadata: {
      ...params.metadata,
      documentTitle: params.documentTitle,
    },
  });
}

export async function logExtractionApproval(params: {
  actorId: string;
  patientId: string;
  documentId: string;
  documentTitle?: string;
  metadata?: AuditMetadata;
}): Promise<void> {
  await createAuditEntry({
    actorId: params.actorId,
    patientId: params.patientId,
    action: AUDIT_ACTIONS.APPROVED_EXTRACTION,
    resourceType: AUDIT_RESOURCE_TYPES.DOCUMENT,
    resourceId: params.documentId,
    metadata: {
      ...params.metadata,
      documentTitle: params.documentTitle,
    },
  });
}

export async function logMessageSent(params: {
  actorId: string;
  patientId: string;
  messageId: string;
  threadId: string;
  messagePreview?: string;
  metadata?: AuditMetadata;
}): Promise<void> {
  await createAuditEntry({
    actorId: params.actorId,
    patientId: params.patientId,
    action: AUDIT_ACTIONS.SENT_MESSAGE,
    resourceType: AUDIT_RESOURCE_TYPES.MESSAGE,
    resourceId: params.messageId,
    metadata: {
      ...params.metadata,
      threadId: params.threadId,
      messagePreview: params.messagePreview,
    },
  });
}

export async function logMessagesRead(params: {
  actorId: string;
  patientId: string;
  threadId: string;
  messageCount?: number;
  metadata?: AuditMetadata;
}): Promise<void> {
  await createAuditEntry({
    actorId: params.actorId,
    patientId: params.patientId,
    action: AUDIT_ACTIONS.MARKED_MESSAGES_READ,
    resourceType: AUDIT_RESOURCE_TYPES.MESSAGE_THREAD,
    resourceId: params.threadId,
    metadata: {
      ...params.metadata,
      messageCount: params.messageCount,
    },
  });
}

export async function logTaskCreated(params: {
  actorId: string;
  patientId: string;
  taskId: string;
  taskTitle?: string;
  metadata?: AuditMetadata;
}): Promise<void> {
  await createAuditEntry({
    actorId: params.actorId,
    patientId: params.patientId,
    action: AUDIT_ACTIONS.CREATED_TASK,
    resourceType: AUDIT_RESOURCE_TYPES.TASK,
    resourceId: params.taskId,
    metadata: {
      ...params.metadata,
      taskTitle: params.taskTitle,
    },
  });
}

export async function logTaskUpdated(params: {
  actorId: string;
  patientId: string;
  taskId: string;
  taskTitle?: string;
  fieldChanged?: string;
  oldValue?: string;
  newValue?: string;
  metadata?: AuditMetadata;
}): Promise<void> {
  await createAuditEntry({
    actorId: params.actorId,
    patientId: params.patientId,
    action: AUDIT_ACTIONS.UPDATED_TASK,
    resourceType: AUDIT_RESOURCE_TYPES.TASK,
    resourceId: params.taskId,
    metadata: {
      ...params.metadata,
      taskTitle: params.taskTitle,
      fieldChanged: params.fieldChanged,
      oldValue: params.oldValue,
      newValue: params.newValue,
    },
  });
}

export async function logTaskMoved(params: {
  actorId: string;
  patientId: string;
  taskId: string;
  taskTitle?: string;
  fromColumn: string;
  toColumn: string;
  metadata?: AuditMetadata;
}): Promise<void> {
  await createAuditEntry({
    actorId: params.actorId,
    patientId: params.patientId,
    action: AUDIT_ACTIONS.MOVED_TASK,
    resourceType: AUDIT_RESOURCE_TYPES.TASK,
    resourceId: params.taskId,
    metadata: {
      ...params.metadata,
      taskTitle: params.taskTitle,
      fromColumn: params.fromColumn,
      toColumn: params.toColumn,
    },
  });
}

export async function logPermissionUpdated(params: {
  actorId: string;
  patientId: string;
  relationshipId: string;
  previousLevel: string;
  newLevel: string;
  metadata?: AuditMetadata;
}): Promise<void> {
  await createAuditEntry({
    actorId: params.actorId,
    patientId: params.patientId,
    action: AUDIT_ACTIONS.UPDATED_PERMISSIONS,
    resourceType: AUDIT_RESOURCE_TYPES.CAREGIVER_ACCESS,
    resourceId: params.relationshipId,
    metadata: {
      ...params.metadata,
      previousLevel: params.previousLevel,
      newLevel: params.newLevel,
    },
  });
}

export async function logAuditLogView(params: {
  actorId: string;
  patientId: string;
  filters?: Record<string, unknown>;
  metadata?: AuditMetadata;
}): Promise<void> {
  await createAuditEntry({
    actorId: params.actorId,
    patientId: params.patientId,
    action: AUDIT_ACTIONS.VIEWED_AUDIT_LOG,
    resourceType: AUDIT_RESOURCE_TYPES.AUDIT_LOG,
    metadata: {
      ...params.metadata,
      filters: params.filters,
    },
  });
}

/**
 * Parse metadata from JSON string
 */
export function parseAuditMetadata(
  value: string | null | undefined,
): AuditMetadata | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as AuditMetadata;
  } catch {
    return null;
  }
}

/**
 * Format audit action for display
 */
export function formatAuditAction(action: string): string {
  return action
    .split("_")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

/**
 * Format resource type for display
 */
export function formatResourceType(resourceType: string): string {
  return resourceType
    .split("_")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

/**
 * Get human-readable description of audit entry
 */
export function getAuditDescription(
  action: string,
  _resourceType: string,
  metadata: AuditMetadata | null,
): string {
  // Workspace views
  if (action === AUDIT_ACTIONS.VIEWED_WORKSPACE) {
    return "Viewed patient workspace";
  }
  if (action === AUDIT_ACTIONS.VIEWED_SUMMARY) {
    return "Viewed patient summary";
  }
  if (action === AUDIT_ACTIONS.VIEWED_DOCUMENTS) {
    return "Viewed documents tab";
  }
  if (action === AUDIT_ACTIONS.VIEWED_MESSAGES) {
    return "Viewed messages tab";
  }
  if (action === AUDIT_ACTIONS.VIEWED_TASKS) {
    return "Viewed tasks tab";
  }
  if (action === AUDIT_ACTIONS.VIEWED_ACCESS) {
    return "Viewed access tab";
  }

  // Document actions
  if (action === AUDIT_ACTIONS.VIEWED_DOCUMENT) {
    const title = metadata?.documentTitle;
    return title ? `Viewed document: ${title}` : "Viewed document";
  }
  if (action === AUDIT_ACTIONS.UPLOADED_DOCUMENT) {
    const title = metadata?.documentTitle;
    return title ? `Uploaded document: ${title}` : "Uploaded document";
  }
  if (action === AUDIT_ACTIONS.APPROVED_EXTRACTION) {
    const title = metadata?.documentTitle;
    return title
      ? `Approved AI extraction for: ${title}`
      : "Approved AI extraction";
  }

  // Message actions
  if (action === AUDIT_ACTIONS.SENT_MESSAGE) {
    return "Sent message";
  }
  if (action === AUDIT_ACTIONS.MARKED_MESSAGES_READ) {
    const count = metadata?.messageCount;
    return count ? `Marked ${count} messages as read` : "Marked messages read";
  }

  // Task actions
  if (action === AUDIT_ACTIONS.CREATED_TASK) {
    const title = metadata?.taskTitle;
    return title ? `Created task: ${title}` : "Created task";
  }
  if (action === AUDIT_ACTIONS.UPDATED_TASK) {
    const title = metadata?.taskTitle;
    const field = metadata?.fieldChanged;
    if (title && field) {
      return `Updated ${field} for task: ${title}`;
    }
    return title ? `Updated task: ${title}` : "Updated task";
  }
  if (action === AUDIT_ACTIONS.MOVED_TASK) {
    const title = metadata?.taskTitle;
    const from = metadata?.fromColumn;
    const to = metadata?.toColumn;
    if (title && from && to) {
      return `Moved task "${title}" from ${from} to ${to}`;
    }
    return "Moved task";
  }

  // Permission actions
  if (action === AUDIT_ACTIONS.UPDATED_PERMISSIONS) {
    const prev = metadata?.previousLevel;
    const newLevel = metadata?.newLevel;
    if (prev && newLevel) {
      return `Changed access from ${prev} to ${newLevel}`;
    }
    return "Updated permissions";
  }
  if (action === AUDIT_ACTIONS.REQUEST_MANAGE_ACCESS) {
    return "Requested manage access";
  }
  if (action === AUDIT_ACTIONS.APPROVE_MANAGE_ACCESS) {
    return "Approved manage access request";
  }
  if (action === AUDIT_ACTIONS.DENY_MANAGE_ACCESS) {
    return "Denied manage access request";
  }

  // Default fallback
  return formatAuditAction(action);
}
