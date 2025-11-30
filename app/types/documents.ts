export type DocumentMutationResponse = {
  status: "success" | "error";
  message: string;
  documentId?: string;
  warnings?: string[];
  traceId?: string;
  existingDocumentId?: string;
};
