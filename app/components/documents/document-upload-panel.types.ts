import type { DocumentUploadReceipt } from "~/lib/documents/upload-receipt";

export type DocumentUploadPanelProps = {
  onUploadComplete?: (receipt: DocumentUploadReceipt) => void;
  onPaymentRequired?: () => void;
  documentsBasePath?: string;
  targetPatientId?: string;
  showDetailLinks?: boolean;
  uploadEndpoint?: string;
  recoveredReportEndpoint?: string;
  getAdditionalFormFields?: () => Record<string, string> | null;
  disabled?: boolean;
  disabledMessage?: string;
  showFeatures?: boolean;
  singleSubmission?: boolean;
  maxFileSizeMb?: number;
};

type UploadStatus = "pending" | "uploading" | "success" | "error" | "duplicate";

export type UploadEntry = {
  id: string;
  recoveredReport?: boolean;
  fileName: string;
  size: number;
  progress: number;
  status: UploadStatus;
  error?: string;
  warning?: string;
  existingDocumentId?: string;
};
