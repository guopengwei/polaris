import type { UserRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { supportAuditEntries } from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";
import {
  type PatientWorkspaceCapability,
  requirePatientWorkspaceCapability,
} from "~/lib/services/patient-workspace-access-request.server";

const logger = /* @__PURE__ */ createLogger("support-workspace-features");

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
  feature,
  requireManage = false,
}: EnsureFeatureAccessParams): Promise<FeatureAccessContext> {
  const capability = resolveFeatureCapability({
    feature,
    mutation: request.method !== "GET" || requireManage,
  });
  const access = await requirePatientWorkspaceCapability(
    request,
    patientId,
    capability,
  );
  const canManage = access.effectiveAccess !== "view";

  return {
    user: {
      id: access.actor.id,
      role: access.actor.role,
    },
    patientId,
    canManage,
  };
}

function resolveFeatureCapability({
  feature,
  mutation,
}: {
  feature: string;
  mutation: boolean;
}): PatientWorkspaceCapability {
  if (feature === "assistant") return "assistant.use";
  if (feature === "tasks") return mutation ? "task.write" : "task.read";
  if (feature === "data-marketplace") {
    return mutation ? "research.consent" : "research.read";
  }
  if (
    feature === "deep-search" ||
    feature === "second-opinion" ||
    feature === "molecular-tumor-board"
  ) {
    return mutation ? "analysis.advanced.run" : "clinical-report.read";
  }
  if (feature === "guidelines" || feature === "trials") {
    return mutation ? "analysis.standard.run" : "clinical-report.read";
  }
  if (feature === "support.translate-ai-report") {
    return mutation ? "document.write" : "clinical-report.read";
  }
  return mutation ? "document.write" : "document.read";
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
    logger.error(
      "Failed to write support audit entry",
      {
        action: context.action,
        resourceType: context.resourceType,
        patientId: context.patientId,
        actorId: context.actorId,
      },
      error,
    );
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
