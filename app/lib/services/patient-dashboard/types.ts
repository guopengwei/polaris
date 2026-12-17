import type {
  LabResultCategory,
  LabResultRelevanceReason,
} from "~/lib/clinical/lab-results";
import type {
  assistantSessions,
  assistantUsageDaily,
  documentProcessingJobs,
  documents,
  guidelineAnalysisRuns,
  guidelineJobs,
} from "~/lib/database/schema";
import type {
  DateConfidence,
  DateSource,
} from "~/lib/documents/structured-extraction";
import type { DocumentAnnotationRecord } from "~/lib/services/document-annotations.server";

const DATE_SOURCES = new Set<string>([
  "document_date",
  "entry_date",
  "title_date",
  "upload_date",
  "model_reference",
  "manual",
  "legacy_unknown",
]);

const DATE_CONFIDENCES = new Set<string>(["high", "medium", "low", "unknown"]);

export type PatientDateDisplay = {
  dateSource?: DateSource;
  dateConfidence?: DateConfidence;
  dateNote?: string | null;
  dateLabel?: string;
  dateDetail?: string | null;
};

export function isLowConfidenceUploadDate(value: PatientDateDisplay): boolean {
  return value.dateSource === "upload_date" && value.dateConfidence === "low";
}

export function formatPatientDateDisplayText(
  value: PatientDateDisplay,
  options: {
    storedDate: string;
    formattedDate?: string | null;
    unknownLabel?: string;
    unknownDetail?: string | null;
    includeDetail?: boolean;
  },
): string {
  if (isLowConfidenceUploadDate(value)) {
    const label = options.unknownLabel ?? value.dateLabel ?? "Date unknown";
    const detail = Object.hasOwn(options, "unknownDetail")
      ? options.unknownDetail
      : (value.dateDetail ??
        (options.storedDate ? `Uploaded ${options.storedDate}` : null));

    if (options.includeDetail === false || !detail) {
      return label;
    }

    return `${label} (${detail})`;
  }

  return options.formattedDate ?? value.dateLabel ?? options.storedDate;
}

export function getPatientDateGroupLabel(
  value: PatientDateDisplay,
  options: {
    storedDate: string;
    formattedDate?: string | null;
    fallbackLabel: string;
    unknownLabel?: string;
  },
): string {
  if (isLowConfidenceUploadDate(value)) {
    return formatPatientDateDisplayText(value, {
      storedDate: options.storedDate,
      unknownLabel: options.unknownLabel,
      includeDetail: false,
    });
  }

  return options.formattedDate ?? options.fallbackLabel;
}

export function normalizePatientDateSource(
  value: string | null | undefined,
): DateSource {
  return value && DATE_SOURCES.has(value)
    ? (value as DateSource)
    : "legacy_unknown";
}

export function normalizePatientDateConfidence(
  value: string | null | undefined,
): DateConfidence {
  return value && DATE_CONFIDENCES.has(value)
    ? (value as DateConfidence)
    : "unknown";
}

export function buildPatientDateDisplay({
  storedDate,
  source,
  confidence,
  note,
}: {
  storedDate: string;
  source: string | null | undefined;
  confidence: string | null | undefined;
  note: string | null | undefined;
}): PatientDateDisplay {
  const dateSource = normalizePatientDateSource(source);
  const dateConfidence = normalizePatientDateConfidence(confidence);
  const dateNote = note ?? null;

  if (dateSource === "upload_date" && dateConfidence === "low") {
    return {
      dateSource,
      dateConfidence,
      dateNote,
      dateLabel: "Date unknown",
      dateDetail: `Uploaded ${storedDate}`,
    };
  }

  return {
    dateSource,
    dateConfidence,
    dateNote,
    dateLabel: storedDate,
    dateDetail: null,
  };
}

export type DocumentJobStatus =
  (typeof documentProcessingJobs.$inferSelect)["status"];
export type DocumentPriority = (typeof documents.$inferSelect)["priority"];
export type DocumentStatus = (typeof documents.$inferSelect)["status"];
export type AssistantSession = typeof assistantSessions.$inferSelect;
export type AssistantUsageRow = typeof assistantUsageDaily.$inferSelect;
export type GuidelineJobRow = typeof guidelineJobs.$inferSelect;
export type GuidelineAnalysisRow = typeof guidelineAnalysisRuns.$inferSelect;
export type DocumentStatusSummary = {
  total: number;
  perStatus: Record<DocumentStatus, number>;
};

export type PatientDocumentSummary = {
  id: string;
  title: string | null;
  documentType: string | null;
  documentDate: string | null;
  documentDateSource: DateSource | null;
  documentDateConfidence: DateConfidence | null;
  documentDateNote: string | null;
  sourceType: string;
  pageCount: number | null;
  status: DocumentStatus;
  priority: DocumentPriority;
  uploadedAt: string;
  storageKey: string;
  checksum: string;
  latestJob?: {
    nextRetryAt?: string | null;
    lastProgressAt?: string | null;
    id: string;
    status: DocumentJobStatus;
    currentStage: string | null;
    queuedAt: string;
    completedAt: string | null;
    attempts: number;
    lastError: string | null;
  };
  insight?: {
    manualReviewReason?: string | null;
    summary: string | null;
    highlights: string[];
    tokenCount: number | null;
  };
} & PatientDateDisplay;

export type DocumentTextPayload = {
  documentId: string;
  markdown: string | null;
  extractedText: string | null;
  updatedAt: string | null;
};

export type PatientTimelineEvent = {
  automatedTranslation?: boolean;
  id: string;
  eventType: string;
  eventDate: string;
  title: string;
  description: string;
  documentId: string | null;
} & PatientDateDisplay;

export type PatientLabResultReading = {
  id: string;
  biomarker: string;
  resultType: "numeric" | "qualitative";
  value: number | null;
  stringValue: string | null;
  unit: string;
  referenceMin: number | null;
  referenceMax: number | null;
  isFlagged: boolean;
  observedAt: string;
  documentId: string | null;
  category: LabResultCategory;
  relevanceReasons: LabResultRelevanceReason[];
  sourcePanel: string | null;
  clinicalNote: string | null;
} & PatientDateDisplay;

export type PatientBiomarkerReading = PatientLabResultReading;

export type PatientSelfReport = {
  id: string;
  recordedAt: string;
  category: string;
  symptom: string | null;
  severity: string | null;
  notes: string | null;
};

export type PatientTodo = {
  completionConflict?: boolean;
  id: string;
  title: string;
  completed: boolean;
  dueDate: string | null;
  priority: "low" | "normal" | "high" | "urgent";
  category:
    | "medication"
    | "appointment"
    | "exercise"
    | "diet"
    | "lab_work"
    | "other";
  notes: string | null;
  createdAt: string;
};

export type PatientOverviewMetrics = {
  totalDocuments: number;
  pendingDocuments: number;
  readyDocuments: number;
  timelineEventsTracked: number;
  upcomingEvents: number;
  trackedBiomarkers: number;
  assistantPromptsThisWeek: number;
  selfReportsThisWeek: number;
  pendingTodos: number;
  overdueTodos: number;
  conflictingTodos: number;
  totalTodos: number;
};

export type PatientOverviewData = {
  patient: {
    id: string;
    name: string;
    preferredName: string | null;
  };
  metrics: PatientOverviewMetrics;
  recentDocuments: PatientDocumentSummary[];
  recentTimeline: PatientTimelineEvent[];
  biomarkerHighlights: PatientBiomarkerReading[];
  selfReportHighlights: PatientSelfReport[];
  todos: PatientTodo[];
  assistantSummary: {
    lastSessionAt: string | null;
    activeSession: boolean;
  };
  guidelineStatus: {
    state:
      | "not_started"
      | "queued"
      | "processing"
      | "pending"
      | "completed"
      | "failed";
    guidelineId: string | null;
    updatedAt: string | null;
  };
};

export type DocumentsQueryOptions = {
  after?: string;
  limit?: number;
  status?: DocumentStatus;
};

export type DocumentsListResponse = {
  documents: PatientDocumentSummary[];
  statusSummary?: DocumentStatusSummary;
};

export type DocumentAnnotation = DocumentAnnotationRecord;
