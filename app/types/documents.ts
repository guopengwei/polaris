export type DocumentMutationResponse = {
  status: "success" | "error";
  message: string;
  errorCode?: "payment_required";
  creditBalance?: number;
  freeTrialRemaining?: number;
  documentId?: string;
  submissionReference?: string;
  submittedAt?: string;
  recoveryBatchId?: string;
  warnings?: string[];
  traceId?: string;
  existingDocumentId?: string;
  impactedAnalyses?: Array<{
    patientId: string;
    contextHash: string;
    analysisType: string;
    analysisRunId: string;
    documentIds: string[];
    documentInsightIds: string[];
  }>;
  impactedAnalysisCount?: number;
};
