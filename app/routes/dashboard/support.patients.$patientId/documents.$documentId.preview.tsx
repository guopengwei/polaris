import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data } from "react-router";

import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCE_TYPES,
  createAuditEntry,
  logDocumentView,
  logSummaryReview,
} from "~/lib/services/audit-log.server";
import { requirePatientWorkspaceCapability } from "~/lib/services/patient-workspace-access-request.server";
import {
  addSupportDocumentAnnotation,
  getSupportPatientDocumentDetail,
  reviewSupportDocumentSummary,
  updateSupportDocumentStatus,
} from "~/lib/services/support-patient-documents.server";

type LoaderData = {
  detail: Awaited<ReturnType<typeof getSupportPatientDocumentDetail>>;
  canManage: boolean;
  canApprove: boolean;
};

type ActionResponse = {
  status: "success" | "error";
  message?: string;
  code?: string;
  operationId?: string;
  patientId?: string;
  documentId?: string;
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

  const access = await requirePatientWorkspaceCapability(
    request,
    patientId,
    "document.read",
  );
  const detail = await getSupportPatientDocumentDetail(patientId, documentId);
  const canManage = access.capabilities["document.review"];
  const canApprove = canManage && access.actor.isProfessional;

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
    actorId: access.actor.id,
    patientId,
    documentId,
    documentTitle: detail.document.title ?? undefined,
  });

  return data<LoaderData>({ detail, canManage, canApprove });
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
  const access = await requirePatientWorkspaceCapability(
    request,
    patientId,
    "document.review",
  );
  const user = access.actor;
  const formData = await request.formData();
  const intent = formData.get("_intent");
  const rawVersion = formData.get("expectedVersion");
  const expectedVersion =
    typeof rawVersion === "string" && /^\d+$/u.test(rawVersion)
      ? Number(rawVersion)
      : -1;
  if (
    (intent === "update-status" || intent === "review-summary") &&
    (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0)
  ) {
    return data<ActionResponse>(
      { status: "error", code: "invalid-action" },
      { status: 400 },
    );
  }

  if (intent === "add-note") {
    const operationId = formData.get("operationId");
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
        operationId:
          typeof operationId === "string" && operationId.length <= 128
            ? operationId
            : undefined,
        patientId,
        documentId,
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
    const status = formData.get("status");
    if (status !== "ready" && status !== "needs_follow_up") {
      return data<ActionResponse>(
        { status: "error", code: "invalid-action" },
        { status: 400 },
      );
    }
    try {
      const newStatus = status === "ready" ? "ready" : "failed";
      const changed = await updateSupportDocumentStatus({
        patientId,
        documentId,
        actorId: user.id,
        status: newStatus,
        expectedVersion,
      });

      // Same-status requests are not transitions.
      if (changed)
        await createAuditEntry({
          actorId: user.id,
          patientId,
          action:
            status === "ready"
              ? AUDIT_ACTIONS.MARKED_DOCUMENT_READY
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
        { status: message === "document_changed" ? 409 : 400 },
      );
    }
  }

  if (intent === "review-summary") {
    const jobId = formData.get("jobId");
    const expectedInsightRevision = formData.get("expectedInsightRevision");
    if (
      typeof expectedInsightRevision !== "string" ||
      !/^[0-9a-f]{64}$/.test(expectedInsightRevision)
    )
      return data<ActionResponse>(
        {
          status: "error",
          code: "summary-review-failed",
          message: "document_changed",
        },
        { status: 409 },
      );
    if (typeof jobId !== "string" || jobId.length === 0) {
      return data<ActionResponse>(
        { status: "error", code: "job-required" },
        { status: 400 },
      );
    }
    try {
      await reviewSupportDocumentSummary({
        patientId,
        documentId,
        jobId,
        reviewerId: user.id,
        expectedVersion,
        expectedInsightRevision,
      });

      // Log only the scope presented in the preview.
      await logSummaryReview({
        actorId: user.id,
        patientId,
        documentId,
        metadata: {
          jobId,
          revision: expectedInsightRevision,
          scope: "summary_and_highlights",
        },
      });

      return data<ActionResponse>({
        status: "success",
        code: "summary-reviewed",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : undefined;
      return data<ActionResponse>(
        { status: "error", code: "summary-review-failed", message },
        { status: message === "document_changed" ? 409 : 400 },
      );
    }
  }

  return data<ActionResponse>(
    { status: "error", code: "unsupported-action" },
    { status: 400 },
  );
}
