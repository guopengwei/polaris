import { data } from "react-router";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  DocumentStorageError,
  uploadPatientDocument,
} from "~/lib/services/document-storage.server";
import {
  acceptManagedPatientUploadLinkAgreement,
  markManagedPatientUploadLinkUsed,
  resolveManagedPatientUploadLinkToken,
  UPLOAD_LINK_AGREEMENT_VERSION,
} from "~/lib/services/managed-patient-upload-link.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import type { DocumentMutationResponse } from "~/types/documents";
import type { Route } from "./+types/managed-patient-upload-links.$token.documents";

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

  const formData = await request.formData();
  const fileEntry = formData.get("file");
  if (!isUploadFile(fileEntry)) {
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message:
          uiCopy.dashboard.documents.upload.messages.documentFileRequired,
      },
      { status: 400 },
    );
  }

  const agreementAlreadyAccepted = link.agreementAccepted;
  const agreementAcceptedNow = formData.get("agreementAccepted") === "true";
  if (!agreementAlreadyAccepted && !agreementAcceptedNow) {
    return data<DocumentMutationResponse>(
      { status: "error", message: copy.agreement.requiredMessage },
      { status: 400 },
    );
  }

  if (!agreementAlreadyAccepted) {
    await acceptManagedPatientUploadLinkAgreement({
      linkId: link.id,
      ipAddress: resolveIpAddress(request),
      userAgent: request.headers.get("user-agent"),
    });
  }

  try {
    const acceptedAt =
      link.agreementAcceptedAt?.toISOString() ?? new Date().toISOString();
    const result = await uploadPatientDocument({
      patientId: link.patient.id,
      billingUserId: link.billingUserId,
      actorId: link.caregiverId,
      userRole: "caregiver_support",
      env: context.cloudflare.env,
      file: fileEntry,
      title: stringFormValue(formData, "title") ?? fileEntry.name,
      documentType: stringFormValue(formData, "documentType") ?? fileEntry.type,
      idempotencyKey: stringFormValue(formData, "idempotencyKey"),
      language: link.language,
      uiLanguage: requestLanguage,
      sourceType: "patient_upload_link",
      sourceMetadata: {
        uploadLinkId: link.id,
        agreementVersion:
          link.agreementVersion ?? UPLOAD_LINK_AGREEMENT_VERSION,
        agreementAcceptedAt: acceptedAt,
      },
    });
    await markManagedPatientUploadLinkUsed(link.id);

    return data<DocumentMutationResponse>(
      {
        status: "success",
        message: uiCopy.dashboard.documents.upload.messages.processingStarted,
        documentId: result.documentId,
        warnings: result.warnings,
      },
      { status: 201 },
    );
  } catch (error) {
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

    if (error instanceof DocumentStorageError) {
      const message =
        error.statusCode === 409
          ? uiCopy.dashboard.documents.upload.messages.duplicate
              .alreadyUploadedToast
          : error.message;
      return data<DocumentMutationResponse>(
        { status: "error", message },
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

function isUploadFile(value: FormDataEntryValue | null): value is File {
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
