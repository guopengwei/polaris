export type DocumentMutationResponse = {
  status: "success" | "error";
  message: string;
  errorCode?: "payment_required";
  creditBalance?: number;
  freeTrialRemaining?: number;
  documentId?: string;
  recoveryBatchId?: string;
  warnings?: string[];
  traceId?: string;
  existingDocumentId?: string;
};
