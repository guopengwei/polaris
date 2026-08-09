import type { LanguageCode } from "~/lib/i18n/types";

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

export type MolecularTumorBoardStructuredExtraction = {
  tumorContext: {
    tumorType: string | null;
    histology: string | null;
    stageOrGrade: string | null;
  };
  specimen: {
    type: string | null;
    collectionDate: string | null;
  };
  assay: {
    platform: string | null;
  };
  biomarkers: {
    msi: string | null;
    tmb: string | null;
    pdl1: string | null;
    er: string | null;
    pr: string | null;
    her2: string | null;
    other: string[];
  };
  alterations: {
    snvIndel: Array<Record<string, string | null>>;
    cnv: Array<Record<string, string | null>>;
    fusionRearrangement: Array<Record<string, string | null>>;
    signatures: Array<Record<string, string | null>>;
  };
  notReportedOrNotFound: string[];
  sourceGaps: string[];
};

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
  MTB_TWO_PASS_EXTRACTION?: string;
  LLM_JOB_RUNTIME_V2_MTB?: string;
};

export type MolecularTumorBoardPayload = {
  interactionId?: string;
  agent: string;
  promptVersion: number;
  language: LanguageCode;
  sourceDocuments: {
    pathologyDocumentId: string;
    genomicsDocumentId: string;
    pathologySource?: MolecularTumorBoardSourceReference;
    genomicsSource?: MolecularTumorBoardSourceReference;
  };
  inputMetrics: {
    pathologyChars: number;
    genomicsChars: number;
    totalChars: number;
  };
};

/**
 * Immutable source identity captured before a task is queued. The worker must
 * read this exact insight instead of silently switching to a newer extraction.
 * Optionality on the payload is retained only so already-queued legacy tasks
 * can fail with an explicit migration error rather than failing JSON parsing.
 */
export type MolecularTumorBoardSourceReference = {
  documentId: string;
  insightId: string;
  sourceJobId: string;
  documentVersion: number;
  documentChecksum: string;
  contentChecksum: string;
};

export type TumorBoardSourceDocument = {
  documentId: string;
  documentInsightId: string;
  sourceJobId: string;
  documentVersion: number;
  documentChecksum: string;
  contentChecksum: string;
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
