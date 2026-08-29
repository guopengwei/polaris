import type { DocumentMutationResponse } from "~/types/documents";

export type DocumentUploadReceipt = {
  fileName: string;
  submissionReference?: string;
  submittedAt?: string;
};

export function toDocumentUploadReceipt(
  fileName: string,
  response: DocumentMutationResponse,
): DocumentUploadReceipt {
  return {
    fileName,
    submissionReference: response.submissionReference,
    submittedAt: response.submittedAt,
  };
}
