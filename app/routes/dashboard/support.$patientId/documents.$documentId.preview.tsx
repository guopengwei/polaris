import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data } from "react-router";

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
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  const documentId = params.documentId;
  if (!patientId || !documentId) {
    throw new Response("Invalid document reference.", { status: 400 });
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
    throw new Response("Document not found.", { status: 404 });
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
      { status: "error", message: "Missing document context." },
      { status: 400 },
    );
  }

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
        { status: "error", message: "Only editors can add notes." },
        { status: 403 },
      );
    }
    const body = formData.get("body");
    const excerpt = formData.get("excerpt");
    if (typeof body !== "string" || body.trim().length === 0) {
      return data<ActionResponse>(
        { status: "error", message: "Note cannot be empty." },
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
        message: "Note added.",
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to add note.";
      return data<ActionResponse>(
        { status: "error", message },
        { status: 400 },
      );
    }
  }

  if (intent === "update-status") {
    if (!canManage) {
      return data<ActionResponse>(
        { status: "error", message: "Only editors can update status." },
        { status: 403 },
      );
    }
    const status = formData.get("status");
    if (status !== "ready" && status !== "needs_follow_up") {
      return data<ActionResponse>(
        { status: "error", message: "Invalid quick action." },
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
        message:
          status === "ready"
            ? "Document marked as ready."
            : "Document flagged for follow-up.",
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to update document status.";
      return data<ActionResponse>(
        { status: "error", message },
        { status: 400 },
      );
    }
  }

  if (intent === "approve-extraction") {
    if (!canManage) {
      return data<ActionResponse>(
        { status: "error", message: "Only editors can approve extractions." },
        { status: 403 },
      );
    }
    const jobId = formData.get("jobId");
    if (typeof jobId !== "string" || jobId.length === 0) {
      return data<ActionResponse>(
        { status: "error", message: "Job ID is required." },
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
        message: "AI extraction approved.",
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to approve extraction.";
      return data<ActionResponse>(
        { status: "error", message },
        { status: 400 },
      );
    }
  }

  return data<ActionResponse>(
    { status: "error", message: "Unsupported action." },
    { status: 400 },
  );
}
