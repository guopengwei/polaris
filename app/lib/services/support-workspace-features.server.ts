import { isCaregiverRole, type UserRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { supportAuditEntries } from "~/lib/database/schema";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { canManageSupportPatient } from "~/lib/services/support-patient-access.server";
import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";

export type FeatureAccessContext = {
  user: {
    id: string;
    role: UserRole;
  };
  patientId: string;
  canManage: boolean;
};

type EnsureFeatureAccessParams = {
  request: Request;
  patientId: string;
  feature: string;
  requireManage?: boolean;
};

/**
 * Ensures the user has access to a specific feature in the support workspace
 * @param request - The request object
 * @param patientId - The patient ID
 * @param feature - Feature name for logging purposes
 * @param requireManage - If true, requires manage permission (throws 403 if view only)
 * @returns Context with user, patientId, and canManage flag
 */
export async function ensureFeatureAccess({
  request,
  patientId,
  feature: _feature,
  requireManage = false,
}: EnsureFeatureAccessParams): Promise<FeatureAccessContext> {
  // Verify user has access to this patient's workspace
  const user = await requireSupportWorkspaceUser(request, patientId);

  // Check if user has manage permissions
  const rawCanManage = await canManageSupportPatient({
    patientId,
    userId: user.id,
    userRole: user.role as UserRole,
  });

  // Caregivers are read-only in the support workspace, even if an "edit"
  // relationship exists.
  const canManage = isCaregiverRole(user.role as UserRole)
    ? false
    : rawCanManage;

  // If manage permission is required but user only has view access, deny
  if (requireManage && !canManage) {
    const { language } = await resolveRequestLanguage(request);
    const uiCopy = getMergedDictionary(language);
    throw new Response(
      uiCopy.supportWorkspace.messages.errors["manage-required"],
      {
        status: 403,
      },
    );
  }

  return {
    user: {
      id: user.id,
      role: user.role as UserRole,
    },
    patientId,
    canManage,
  };
}

type AuditLogOptions = {
  context: FeatureAccessContext;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown>;
};

async function writeSupportAuditEntry(
  entry: typeof supportAuditEntries.$inferInsert,
  context: {
    action: string;
    resourceType: string;
    patientId: string;
    actorId: string;
  },
) {
  try {
    await db.insert(supportAuditEntries).values(entry);
  } catch (error) {
    console.error("Failed to write support audit entry", {
      action: context.action,
      resourceType: context.resourceType,
      patientId: context.patientId,
      actorId: context.actorId,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

/**
 * Wraps an operation with audit logging
 * @param options - Audit log options including context, action, and resource details
 * @param callback - The operation to perform (will be awaited)
 * @returns The result of the callback
 */
export async function withAuditLog<T>(
  options: AuditLogOptions,
  callback: () => Promise<T>,
): Promise<T> {
  const {
    context,
    action,
    resourceType,
    resourceId = null,
    metadata = {},
  } = options;

  try {
    const result = await callback();
    await writeSupportAuditEntry(
      {
        id: crypto.randomUUID(),
        actorId: context.user.id,
        patientId: context.patientId,
        resourceType,
        resourceId,
        action,
        metadata: JSON.stringify(metadata),
        createdAt: new Date(),
      },
      {
        action,
        resourceType,
        patientId: context.patientId,
        actorId: context.user.id,
      },
    );
    return result;
  } catch (error) {
    await writeSupportAuditEntry(
      {
        id: crypto.randomUUID(),
        actorId: context.user.id,
        patientId: context.patientId,
        resourceType,
        resourceId,
        action: `${action}_failed`,
        metadata: JSON.stringify({
          ...metadata,
          error: error instanceof Error ? error.message : "Unknown error",
        }),
        createdAt: new Date(),
      },
      {
        action: `${action}_failed`,
        resourceType,
        patientId: context.patientId,
        actorId: context.user.id,
      },
    );
    throw error;
  }
}
