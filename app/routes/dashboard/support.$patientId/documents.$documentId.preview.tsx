import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data } from "react-router";

import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCE_TYPES,
  createAuditEntry,
  logDocumentView,
  logExtractionApproval,
} from "~/lib/services/audit-log.server";
import { canManageSupportPatient } from "~/lib/services/support-patient-access.server";
import {
  addSupportDocumentAnnotation,
  approveSupportDocumentExtraction,
  getSupportPatientDocumentDetail,
  updateSupportDocumentStatus,
} from "~/lib/services/support-patient-documents.server";
import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";

type LoaderData = {
  detail: Awaited<ReturnType<typeof getSupportPatientDocumentDetail>>;
  canManage: boolean;
};

type ActionResponse = {
  status: "success" | "error";
  message?: string;
  code?: string;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  const documentId = params.documentId;
  if (!patientId || !documentId) {
    const { language } = await resolveRequestLanguage(request);
    throw new Response(
      getMergedDictionary(language).common.messages.invalidRequest,
      {
        status: 400,
      },
    );
  }

  const user = await requireSupportWorkspaceUser(request, patientId);
  const [detail, canManage] = await Promise.all([
    getSupportPatientDocumentDetail(patientId, documentId),
    canManageSupportPatient({
      patientId,
      userId: user.id,
      userRole: user.role as
        | "admin"
        | "patient"
        | "caregiver_support"
        | "caregiver_family_doctor"
        | "caregiver_oncologist",
    }),
  ]);

  if (!detail) {
    const { language } = await resolveRequestLanguage(request);
    throw new Response(
      getMergedDictionary(language).notFound.pageNotFoundDetail,
      {
        status: 404,
      },
    );
  }

  // Log document view
  await logDocumentView({
    actorId: user.id,
    patientId,
    documentId,
    documentTitle: detail.document.title ?? undefined,
  });

  return data<LoaderData>({ detail, canManage });
}

export async function action({ request, params }: ActionFunctionArgs) {
  const patientId = params.patientId;
  const documentId = params.documentId;
  if (!patientId || !documentId) {
    return data<ActionResponse>(
      { status: "error", code: "missing-context" },
      { status: 400 },
    );
  }

  const { language } = await resolveRequestLanguage(request);
  const user = await requireSupportWorkspaceUser(request, patientId);
  const canManage = await canManageSupportPatient({
    patientId,
    userId: user.id,
    userRole: user.role as
      | "admin"
      | "patient"
      | "caregiver_support"
      | "caregiver_family_doctor"
      | "caregiver_oncologist",
  });
  const formData = await request.formData();
  const intent = formData.get("_intent");

  if (intent === "add-note") {
    if (!canManage) {
      return data<ActionResponse>(
        { status: "error", code: "permission" },
        { status: 403 },
      );
    }
    const body = formData.get("body");
    const excerpt = formData.get("excerpt");
    if (typeof body !== "string" || body.trim().length === 0) {
      return data<ActionResponse>(
        { status: "error", code: "note-required" },
        { status: 400 },
      );
    }
    try {
      await addSupportDocumentAnnotation({
        patientId,
        documentId,
        authorId: user.id,
        body,
        excerpt: typeof excerpt === "string" ? excerpt : undefined,
        uiLanguage: language,
      });

      // Log note addition
      await createAuditEntry({
        actorId: user.id,
        patientId,
        action: AUDIT_ACTIONS.ADDED_DOCUMENT_NOTE,
        resourceType: AUDIT_RESOURCE_TYPES.DOCUMENT,
        resourceId: documentId,
        metadata: {
          excerpt: typeof excerpt === "string" ? excerpt : undefined,
        },
      });

      return data<ActionResponse>({
        status: "success",
        code: "note-added",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : undefined;
      return data<ActionResponse>(
        { status: "error", code: "note-failed", message },
        { status: 400 },
      );
    }
  }

  if (intent === "update-status") {
    if (!canManage) {
      return data<ActionResponse>(
        { status: "error", code: "permission" },
        { status: 403 },
      );
    }
    const status = formData.get("status");
    if (status !== "ready" && status !== "needs_follow_up") {
      return data<ActionResponse>(
        { status: "error", code: "invalid-action" },
        { status: 400 },
      );
    }
    try {
      const newStatus = status === "ready" ? "ready" : "failed";
      await updateSupportDocumentStatus({
        patientId,
        documentId,
        actorId: user.id,
        status: newStatus,
      });

      // Log status change
      await createAuditEntry({
        actorId: user.id,
        patientId,
        action:
          status === "ready"
            ? AUDIT_ACTIONS.APPROVED_EXTRACTION
            : AUDIT_ACTIONS.FLAGGED_DOCUMENT,
        resourceType: AUDIT_RESOURCE_TYPES.DOCUMENT,
        resourceId: documentId,
        metadata: {
          newStatus,
        },
      });

      return data<ActionResponse>({
        status: "success",
        code: status === "ready" ? "status-ready" : "status-flagged",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : undefined;
      return data<ActionResponse>(
        { status: "error", code: "status-failed", message },
        { status: 400 },
      );
    }
  }

  if (intent === "approve-extraction") {
    if (!canManage) {
      return data<ActionResponse>(
        { status: "error", code: "permission" },
        { status: 403 },
      );
    }
    const jobId = formData.get("jobId");
    if (typeof jobId !== "string" || jobId.length === 0) {
      return data<ActionResponse>(
        { status: "error", code: "job-required" },
        { status: 400 },
      );
    }
    try {
      await approveSupportDocumentExtraction({
        patientId,
        documentId,
        jobId,
        reviewerId: user.id,
      });

      // Log extraction approval
      await logExtractionApproval({
        actorId: user.id,
        patientId,
        documentId,
        metadata: { jobId },
      });

      return data<ActionResponse>({
        status: "success",
        code: "extraction-approved",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : undefined;
      return data<ActionResponse>(
        { status: "error", code: "extraction-failed", message },
        { status: 400 },
      );
    }
  }

  return data<ActionResponse>(
    { status: "error", code: "unsupported-action" },
    { status: 400 },
  );
}
