import type { GroundedEvidenceBundleV1 } from "@workers/shared/grounded-evidence";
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
  factProvenance?: Array<{
    fact: string;
    sourceRef: "patient:pathology" | "patient:genomics";
    locator: string;
  }>;
  conflicts?: Array<{
    topic: string;
    pathologyValue: string | null;
    genomicsValue: string | null;
  }>;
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
  ANALYSIS_REPORT_V2_MTB?: string;
  GROUNDED_EVIDENCE_V1_MTB?: string;
  LLM_JOB_RUNTIME_V2_MTB?: string;
};

export type MolecularTumorBoardPayload = {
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
