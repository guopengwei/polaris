import { data } from "react-router";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  DocumentRecoveryUploadError,
  uploadRecoveredReport,
} from "~/lib/services/document-recovery.server";
import {
  claimManagedPatientUploadLinkSubmission,
  completeManagedPatientUploadLinkSubmission,
  failManagedPatientUploadLinkSubmission,
  MANAGED_PATIENT_UPLOAD_LINK_MAX_BYTES,
  ManagedPatientPublicUploadRequestError,
  parseManagedPatientPublicUploadFormData,
  resolveManagedPatientUploadLinkToken,
  UPLOAD_LINK_AGREEMENT_VERSION,
} from "~/lib/services/managed-patient-upload-link.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import type { DocumentMutationResponse } from "~/types/documents";
import type { Route } from "./+types/managed-patient-upload-links.$token.recovered-reports";

type PublicUploadCopy = {
  paymentRequired: string;
  unavailable: {
    message: string;
  };
  agreement: {
    requiredMessage: string;
  };
};

export async function action({ request, params, context }: Route.ActionArgs) {
  const { language: requestLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(requestLanguage);
  const copy = getPublicUploadCopy(uiCopy);

  if (request.method.toUpperCase() !== "POST") {
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: uiCopy.common.messages.methodNotAllowed,
      },
      { status: 405 },
    );
  }

  const token = params.token;
  if (!token) {
    return data<DocumentMutationResponse>(
      { status: "error", message: copy.unavailable.message },
      { status: 404 },
    );
  }

  const link = await resolveManagedPatientUploadLinkToken(token);
  if (!link) {
    return data<DocumentMutationResponse>(
      { status: "error", message: copy.unavailable.message },
      { status: 410 },
    );
  }

  let formData: FormData;
  try {
    formData = await parseManagedPatientPublicUploadFormData(request);
  } catch (error) {
    if (error instanceof ManagedPatientPublicUploadRequestError) {
      return data<DocumentMutationResponse>(
        { status: "error", message: error.message },
        { status: error.statusCode },
      );
    }
    throw error;
  }
  const pages = formData.getAll("pages").filter(isUploadFile);
  if (pages.length === 0) {
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message:
          uiCopy.dashboard.documents.upload.messages.documentFileRequired,
      },
      { status: 400 },
    );
  }
  if (pages.length < 2 || pages.length > 15) {
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: "Multi-page reports must include 2 to 15 pages.",
      },
      { status: 400 },
    );
  }
  const totalBytes = pages.reduce((sum, page) => sum + page.size, 0);
  if (
    pages.some((page) => page.size <= 0) ||
    totalBytes > MANAGED_PATIENT_UPLOAD_LINK_MAX_BYTES
  ) {
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: uiCopy.dashboard.documents.upload.messages.tooLargeTemplate
          .replace("{file}", pages[0]?.name ?? "Recovered report")
          .replace(
            "{size}",
            String(MANAGED_PATIENT_UPLOAD_LINK_MAX_BYTES / 1024 / 1024),
          ),
      },
      { status: 413 },
    );
  }

  if (formData.get("agreementAccepted") !== "true") {
    return data<DocumentMutationResponse>(
      { status: "error", message: copy.agreement.requiredMessage },
      { status: 400 },
    );
  }

  const agreementAcceptedAt = new Date();
  const submission = await claimManagedPatientUploadLinkSubmission({
    linkId: link.id,
    patientId: link.patient.id,
    billingUserId: link.billingUserId,
    byteCount: totalBytes,
    ipAddress: resolveIpAddress(request),
    userAgent: request.headers.get("user-agent"),
    acceptedAt: agreementAcceptedAt,
  });
  if (!submission) {
    return data<DocumentMutationResponse>(
      { status: "error", message: copy.unavailable.message },
      { status: 410 },
    );
  }

  try {
    const firstPage = pages[0];
    const result = await uploadRecoveredReport({
      patientId: link.patient.id,
      billingUserId: link.billingUserId,
      actorId: null,
      userRole: "caregiver_support",
      env: context.cloudflare.env,
      pages,
      title: stringFormValue(formData, "title") ?? firstPage?.name,
      language: link.language,
      uiLanguage: requestLanguage,
      sourceType: "patient_upload_link",
      sourceMetadata: {
        uploadLinkId: link.id,
        uploadSubmissionId: submission.id,
        submissionPrincipal: "anonymous_upload_link",
        agreementVersion: UPLOAD_LINK_AGREEMENT_VERSION,
        agreementAcceptedAt: agreementAcceptedAt.toISOString(),
      },
    });
    await completeManagedPatientUploadLinkSubmission({
      submissionId: submission.id,
      documentId: result.documentId,
    });

    return data<DocumentMutationResponse>(
      {
        status: "success",
        message: uiCopy.dashboard.documents.upload.messages.processingStarted,
        documentId: result.documentId,
        recoveryBatchId: result.batchId,
        warnings: result.warnings,
      },
      { status: 201 },
    );
  } catch (error) {
    await failManagedPatientUploadLinkSubmission({
      submissionId: submission.id,
      failureCode: resolveFailureCode(error),
    }).catch(() => undefined);

    if (error instanceof PaymentRequiredError) {
      return data<DocumentMutationResponse>(
        {
          status: "error",
          errorCode: "payment_required",
          message: copy.paymentRequired,
        },
        { status: 402 },
      );
    }

    if (error instanceof DocumentRecoveryUploadError) {
      return data<DocumentMutationResponse>(
        { status: "error", message: error.message },
        { status: error.statusCode },
      );
    }

    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: uiCopy.dashboard.documents.upload.messages.uploadFailed,
      },
      { status: 500 },
    );
  }
}

function getPublicUploadCopy(
  uiCopy: ReturnType<typeof getMergedDictionary>,
): PublicUploadCopy {
  const maybeCopy = uiCopy as typeof uiCopy & {
    publicUpload?: Partial<PublicUploadCopy>;
  };
  return {
    paymentRequired:
      maybeCopy.publicUpload?.paymentRequired ??
      "The caregiver needs to add credits before these records can be processed.",
    unavailable: {
      message:
        maybeCopy.publicUpload?.unavailable?.message ??
        "This upload link is unavailable.",
    },
    agreement: {
      requiredMessage:
        maybeCopy.publicUpload?.agreement?.requiredMessage ??
        "Accept the upload agreement before adding files.",
    },
  };
}

function isUploadFile(value: FormDataEntryValue): value is File {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as File).arrayBuffer === "function" &&
    typeof (value as File).name === "string" &&
    typeof (value as File).type === "string"
  );
}

function stringFormValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : null;
}

function resolveIpAddress(request: Request) {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    null
  );
}

function resolveFailureCode(error: unknown) {
  if (error instanceof PaymentRequiredError) return "payment_required";
  if (error instanceof DocumentRecoveryUploadError) {
    return `document_recovery_${error.statusCode}`;
  }
  return "upload_failed";
}
