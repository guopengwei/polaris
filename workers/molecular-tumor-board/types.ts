import type { GroundedEvidenceBundleV1 } from "@workers/shared/grounded-evidence";
import type { MtbExtraction } from "~/lib/analysis-report/mtb-result";
import type { LanguageCode } from "~/lib/i18n/types";
import type { MtbInterpretation } from "./interpretation";

export interface MolecularTumorBoardQueueMessage {
  taskId: string;
  patientId: string;
  language?: string;
  action: "start" | "poll";
}

export type MolecularTumorBoardTaskWriteGuard = {
  expectedAttempts: number;
  expectedTraceId: string;
};

export type MolecularTumorBoardStructuredExtraction = MtbExtraction;

export type MolecularTumorBoardExtractionOutcome = {
  attempted: boolean;
  succeeded: boolean;
  extraction: MolecularTumorBoardStructuredExtraction | null;
  parserError: string | null;
};

export type MolecularTumorBoardWorkerEnv = Env & {
  GEMINI_API_KEY?: string;
  MOLECULAR_TUMOR_BOARD_RELEASE_APPROVED?: string;
  MTB_MAX_PROCESSING_SECONDS?: string;
  MTB_MAX_TOTAL_SECONDS?: string;
  MTB_PROMPT_V5?: string;
  MTB_STRUCTURED_RESULT_V1?: string;
  MTB_TWO_PASS_EXTRACTION?: string;
  ANALYSIS_REPORT_V2_MTB?: string;
  GROUNDED_EVIDENCE_V1_MTB?: string;
  LLM_JOB_RUNTIME_V2_MTB?: string;
};

export type MolecularTumorBoardPayload = {
  googleSearch?: boolean;
  interactionId?: string;
  agent: string;
  promptVersion: number;
  schemaVersion: number;
  language: LanguageCode;
  sourceDocuments: {
    pathologyDocumentId: string;
    genomicsDocumentId: string;
  };
  inputMetrics: {
    pathologyChars: number;
    genomicsChars: number;
    totalChars: number;
  };
  sourcePackage?: { key: string; digest: string; inputHash: string };
  extractionInputDigest?: string;
  structuredExtraction?: MtbExtraction;
  interpretationInputDigest?: string;
  interpretation?: MtbInterpretation | null;
  groundedEvidenceInputDigest?: string;
  groundedEvidenceBundle?: GroundedEvidenceBundleV1;
};

export type TumorBoardSourceDocument = {
  documentId: string;
  documentInsightId: string;
  sourceJobId: string;
  title: string | null;
  documentType: string | null;
  uploadedAt: string | null;
  updatedAt: string | null;
  extractedText: string;
};

export type TumorBoardSources = {
  pathologyReport: TumorBoardSourceDocument | null;
  genomicsReport: TumorBoardSourceDocument | null;
};
