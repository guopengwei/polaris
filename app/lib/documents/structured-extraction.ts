import type { StageCheckpoint } from "@workers/doc/stage-receipts";
import {
  extractDatesFromText,
  findInternationalDateCandidates,
  type InternationalDateCandidate,
  parseInternationalDate,
} from "~/lib/clinical/international-date-parser";
import {
  classifyLabResult,
  type LabResultCategory,
  type LabResultRelevanceReason,
} from "~/lib/clinical/lab-results";
import { parseLocaleAwareFiniteNumber } from "~/lib/clinical/number-parser";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getResponseText } from "~/lib/gemini/response";
import { normalizeLanguage } from "~/lib/i18n/config";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { getLanguageName } from "~/lib/i18n/language-names";
import { normaliseDateLike, normaliseFallbackDate } from "./date-fallback";
import {
  COLLECTION_DATE_LABELS,
  dateLabelPattern,
  EXAM_DATE_LABELS,
  hasLocalizedAdministrativeDateContext,
  hasLocalizedDemographicDateContext,
  hasLocalizedPriorDateContext,
  hasLocalizedSchedulingDateContext,
  isLocalizedHistoryHeading,
  isLocalizedPriorHeading,
  normalizeDateContext,
  REPORT_DATE_LABELS,
} from "./international-date-labels";
import {
  nativePresentation,
  nativePresentationInstruction,
} from "./native-presentation";
import {
  type DocumentOperationObserver,
  measureDocumentOperation,
} from "./processing-metrics";
import {
  repairStructuredDates,
  type StructuredDateRepair,
} from "./structured-date-repair";
import {
  type GeminiStructuredPayload,
  geminiStructuredPayloadSchema,
} from "./structured-extraction-schema";
import { tableDateFieldAt } from "./table-date-context";

export const STRUCTURED_DOCUMENT_MODEL = "gemini-4-hydrogen";
const MAX_CONTEXT_LENGTH = 32_000;
const DATE_SEARCH_WINDOW = 120;
const DATE_CONTEXT_WINDOW = 48;
const PRIOR_SECTION_HEADING_CONTEXT_LINES = 6;
const PRIOR_SECTION_HEADING_CONTEXT_WINDOW = 360;
const PRIOR_DATE_CONTEXT_PATTERN =
  /\b(prior|previous|compare[ds]?|comparison|historical|referenced)\b/u;
const HISTORY_DATE_CONTEXT_PATTERN =
  /(?:^|[\n\r.;|])\s*(?:(?:clinical|medical)\s+)?history(?:\s+(?:date|ct|mri|pet|scan|study|exam|examination|image|images|imaging|report|reports))?\s*(?::|$)/u;
const HISTORY_PROSE_DATE_CONTEXT_PATTERN =
  /\bhistory\s+of\s+(?:(?:prior|previous)\s+)?(?:ct|mri|pet|scans?|stud(?:y|ies)|exams?|examination|images?|imaging|reports?)(?:\s+(?:on|from))?\s*$/u;
const PRIOR_REFERENCE_CONTEXT_PATTERN =
  /\breference(?:d|s)?\s*:?\s+(?:prior\s+)?(?:report|reports|scan|scans|study|studies|ct|mri|pet|exam|examination|image|images|imaging)\b/u;
const REFERENCED_REPORT_SECTION_HEADING_PATTERN =
  /^(?:#{1,6}\s*)?(?:referenced?\s+(?:prior\s+)?reports?|prior\s+reports?|previous\s+reports?)\s*:?\s*$/u;
const ENGLISH_HISTORY_SECTION_HEADING_PATTERN =
  /^(?:#{1,6}\s*)?(?:(?:clinical|medical)\s+history|history)\s*:?\s*$/u;
const PRIOR_REFERENCE_SECTION_HEADING_PATTERN =
  /^(?:#{1,6}\s*)?(?:(?:clinical|medical)\s+history|history|comparison|comparisons|reference|references|referenced?(?:\s+(?:prior\s+)?(?:exam|examination|study|studies|scan|scans|image|images|imaging|ct|mri|pet|report|reports))?|prior(?:\s+(?:exam|examination|study|studies|scan|scans|image|images|imaging|ct|mri|pet|report|reports))?|previous(?:\s+(?:exam|examination|study|studies|scan|scans|image|images|imaging|ct|mri|pet|report|reports))?)\s*:?\s*$/u;
const PRIOR_DATE_SUFFIX_PATTERN =
  /^(?:compare[ds]?|comparison|historical|history|previous|prior|reference|referenced)\b(?!\s*:)/u;
const LAB_REFERENCE_RANGE_PATTERN =
  /^(?:reference\s+(?:range|interval|values?)|ref(?:erence)?\.?\s+range)\b/u;
const BARE_REFERENCE_DATE_LABEL_PATTERN =
  /(?:^|[\n\r.;|])\s*reference(?:\s+date)?\s*[:：]?\s*$/iu;
const BARE_REFERENCE_SECTION_HEADING_PATTERN =
  /^reference(?:\s+date)?\s*[:：]?\s*$/iu;
const UNRELATED_DATE_CONTEXT_PATTERN =
  /\b(?:follow[\s-]?up(?:\s+(?:date|scheduled|appointment|visit|clinic))?|scheduled(?:\s+date)?|appointment(?:\s+date)?|appt\.?|accession(?:\s+(?:date|number|no\.?|#))?)\b\s*(?:[:：#-]|\b(?:for|on)\b|$)/iu;
const SCHEDULING_CURRENT_DATE_FIELD_PATTERN =
  /\b(?:follow[\s-]?up|next|scheduled|upcoming|return)\s+(?:visit|scan|procedure|exam|examination|study|appointment|ct|mri|pet)(?:\s+date)?\s*[:：]?\s*$/iu;
const ADMINISTRATIVE_DATE_FIELD_PATTERN =
  /\b(?:order\s+date|date\s+ordered|release\s+date|date\s+released|released\s+date|specimen\s+date|specimen\s+collection\s+date|specimen\s+collected)\b\s*(?:[:：#-]|\b(?:for|on)\b|$)/iu;
const LOCAL_PRIOR_DATE_CONTEXT_PATTERN =
  /(?:既往|以往|既往检查|既往檢查|既往影像|既往报告|既往報告|参考\s*[:：]|參考\s*[:：]|参考日期|參考日期|参考报告|參考報告|参考检查|參考檢查|参考影像|參考影像|对比|對比|比较|比較|历史|歷史)/u;
const LOCAL_PRIOR_REFERENCE_SECTION_HEADING_PATTERN =
  /^(?:既往|以往|既往(?:检查|檢查|影像|报告|報告)?(?:日期)?|以往(?:检查|檢查|影像|报告|報告)?(?:日期)?|参考|參考|参考(?:日期|报告|報告|检查|檢查|影像)|參考(?:日期|报告|報告|检查|檢查|影像))\s*[:：]?\s*$/u;
const LOCAL_DEMOGRAPHIC_DATE_FIELD_PATTERN =
  /(?:出生日期|出生年月日|出生年月|出生日|生日|生年月日|生年月|생년월일|생년월)\s*[:：]?\s*$/u;
const LOCAL_REPORT_DATE_LABELS = [
  ...REPORT_DATE_LABELS,
  "报告日期",
  "報告日期",
  "报告时间",
  "報告時間",
  "报告日",
  "報告日",
  "发出日期",
  "發出日期",
  "签发日期",
  "簽發日期",
] as const;
const LOCAL_COLLECTION_DATE_LABELS = [
  ...COLLECTION_DATE_LABELS,
  "采集日期",
  "採集日期",
  "收集日期",
] as const;
const LOCAL_SPECIMEN_SAMPLE_DATE_LABELS = [
  "采样日期",
  "採樣日期",
  "取样日期",
  "取樣日期",
  "标本日期",
  "標本日期",
  "标本采集日期",
  "標本採集日期",
  "样本日期",
  "樣本日期",
  "样本采集日期",
  "樣本採集日期",
] as const;
const LOCAL_ADMINISTRATIVE_DATE_FIELD_PATTERN = new RegExp(
  `(?:${LOCAL_SPECIMEN_SAMPLE_DATE_LABELS.map(escapeRegExp).join(
    "|",
  )})\\s*(?:[:：#-]|$)`,
  "u",
);
const LOCAL_EXAM_DATE_LABELS = [
  ...EXAM_DATE_LABELS,
  "检查日期",
  "檢查日期",
  "检查时间",
  "檢查時間",
  "检查日",
  "檢查日",
  "检验日期",
  "檢驗日期",
  "检测日期",
  "檢測日期",
  "就诊日期",
  "就診日期",
] as const;
const LOCAL_CURRENT_DATE_LABEL_PATTERN = dateLabelPattern([
  ...LOCAL_REPORT_DATE_LABELS,
  ...LOCAL_COLLECTION_DATE_LABELS,
  ...LOCAL_EXAM_DATE_LABELS,
]);
const CURRENT_DATE_LABEL_PATTERN =
  /\b(?:date reported|reported date|report date|report time|reported time|report timestamp|report datetime|date of report|date issued|issued date|date signed|signed date|date finalized|date finalised|report finalized|report finalised|finalized date|finalised date|collection date|date collected|collected(?: on)?|service date|procedure date|exam date|examination date|scan date|visit date)\s*[:：]?\s*$/u;
const PUNCTUATED_CURRENT_REPORT_DATE_LABEL_PATTERN =
  /\b(?:finalized|finalised|issued|signed)\s*[:：]\s*$/u;
const STANDALONE_EXAM_LABEL_PATTERN = /(?:^|[\n\r.;|])\s*exam\s*:\s*$/u;
const BLOCKING_DATE_LOOKAHEAD_FIELD_PATTERN =
  /(?:^|[\n\r])\s*(?:patient\s+)?(?:dob|date of birth|birth date|mrn|medical record(?:\s+(?:number|no\.?))?|patient\s*(?:id|identifier|number)|name|sex|gender|age)\b\s*:?/iu;
const DEMOGRAPHIC_DATE_FIELD_PATTERN =
  /\b(?:patient\s+)?(?:dob|d\.?o\.?b\.?|date\s+of\s+birth|birth\s*date|birthdate|born|mrn|medical\s+record(?:\s+(?:number|no\.?|#))?|patient\s*(?:id|identifier|number|no\.?|#)|name|sex|gender|age)\b\s*(?:[:#-]|$)/iu;
const CURRENT_SECTION_HEADING_PATTERN =
  /^(?:#{1,6}\s*)?(?:findings?|results?|report|current\s+(?:study|exam|examination|scan|imaging|report)|impression|conclusion|assessment|procedure|technique|study|exam(?:ination)?|test\s+results?)\s*:?\s*$/iu;
const CURRENT_EXAM_DESCRIPTOR_PATTERN = /^(?:#{1,6}\s*)?exam\s*:\s*\S.+$/iu;
const EXPLICIT_CURRENT_SECTION_HEADING_PATTERN =
  /^(?:#{1,6}\s*)?current\s+(?:study|exam|examination|scan|imaging|report)\s*:?\s*$/iu;
const EXPLICIT_CURRENT_SECTION_PREFIX_PATTERN =
  /^(?:#{1,6}\s*)?current\s+(?:study|exam|examination|scan|imaging|report)\s*:/iu;
const DOCUMENT_DATE_LABEL_PRIORITIES = [
  {
    priority: 1,
    labels: [
      "date reported",
      "reported date",
      "report date",
      "report time",
      "reported time",
      "report timestamp",
      "report datetime",
      "date of report",
      "date issued",
      "issued date",
      "date signed",
      "signed date",
      "date finalized",
      "date finalised",
      "report finalized",
      "report finalised",
      "finalized date",
      "finalised date",
      "finalized",
      "finalised",
      "issued",
      "signed",
      ...LOCAL_REPORT_DATE_LABELS,
    ],
  },
  {
    priority: 2,
    labels: [
      "collection date",
      "date collected",
      "collected on",
      ...LOCAL_COLLECTION_DATE_LABELS,
    ],
  },
  {
    priority: 3,
    labels: [
      "service date",
      "procedure date",
      "exam",
      "exam date",
      "examination date",
      "scan date",
      "visit date",
      ...LOCAL_EXAM_DATE_LABELS,
    ],
  },
] as const;

const ALLOWED_EVENT_TYPES = new Set([
  "diagnosis",
  "treatment",
  "test",
  "scan",
  "consultation",
  "surgery",
  "medication",
]);

export type DateSource =
  | "document_date"
  | "entry_date"
  | "title_date"
  | "upload_date"
  | "model_reference"
  | "manual"
  | "legacy_unknown";

export type DateConfidence = "high" | "medium" | "low" | "unknown";

export type DateFallback = {
  value: string;
  source: Extract<DateSource, "title_date" | "upload_date" | "manual">;
};

export type DateFallbackInput = DateFallback | string | Date | number | null;

export type DateProvenance = {
  value: string;
  source: DateSource;
  confidence: DateConfidence;
  note: string | null;
};

type DateEvidenceCandidate = InternationalDateCandidate;

type LabelOccurrence = {
  index: number;
  length: number;
};

type PriorReferenceSectionState =
  | "none"
  | "history"
  | "prior"
  | "referencedReport";

export type StructuredEntitySet = {
  diagnoses: string[];
  treatments: string[];
  medications: string[];
};

type StructuredLabResultBase = {
  name: string;
  abnormalFlag?: boolean;
  observedAt: string;
  observedAtSource: DateSource;
  observedAtConfidence: DateConfidence;
  observedAtNote?: string | null;
  category?: LabResultCategory;
  relevanceReasons?: LabResultRelevanceReason[];
  sourcePanel?: string | null;
  clinicalNote?: string | null;
};

export type StructuredNumericLabResult = StructuredLabResultBase & {
  type: "numeric";
  value: number;
  unit: string;
  referenceMin?: number;
  referenceMax?: number;
};

export type StructuredQualitativeLabResult = StructuredLabResultBase & {
  type: "qualitative";
  value: string;
};

export type StructuredLabResult =
  | StructuredNumericLabResult
  | StructuredQualitativeLabResult;

export type StructuredNumericBiomarker = StructuredNumericLabResult;
export type StructuredQualitativeBiomarker = StructuredQualitativeLabResult;
export type StructuredBiomarker = StructuredLabResult;

export type StructuredTimelineEvent = {
  eventType: string;
  eventDate: string;
  eventDateSource: DateSource;
  eventDateConfidence: DateConfidence;
  eventDateNote?: string | null;
  title: string;
  description: string;
};

export type StructuredDateReview = {
  omittedLabResultsMissingDate: number;
  omittedTimelineEventsMissingDate: number;
};

export type StructuredExtractionResult = {
  presentation?: ReturnType<typeof nativePresentation>;
  clinicalImplications: string | null;
  documentDate: string | null;
  documentDateSource: DateSource | null;
  documentDateConfidence: DateConfidence | null;
  documentDateNote?: string | null;
  dateRepair?: StructuredDateRepair;
  entities: StructuredEntitySet;
  labResults: StructuredLabResult[];
  biomarkers: StructuredLabResult[];
  timelineEvents: StructuredTimelineEvent[];
  dateReview: StructuredDateReview;
};

type PatientExtractionContextDate = {
  date: string;
  dateSource?: string | null;
  dateConfidence?: string | null;
};

type PatientExtractionContext = {
  biomarkerSignatures: Array<
    {
      name: string;
    } & PatientExtractionContextDate
  >;
  timelineSignatures: Array<
    {
      type: string;
      title: string;
    } & PatientExtractionContextDate
  >;
};

type ExtractionOptions = {
  observe?: DocumentOperationObserver;
  attempt?: number;
  nativeSource?: boolean;
  stages?: {
    checkpoint: StageCheckpoint;
    assertCurrent: () => Promise<void>;
    deadline: number;
  };
  apiKey: string;
  documentTitle: string | null;
  documentText: string;
  language?: string;
  fallbackDate?: DateFallbackInput;
  existingContext?: PatientExtractionContext | null;
};

export function resolveStructuredDateFallback(input: {
  documentTitle?: string | null;
  uploadDate?: string | Date | number | null;
}): DateFallback | null {
  const titleDate = extractClearTitleDate(input.documentTitle);
  if (titleDate) {
    return { value: titleDate, source: "title_date" };
  }

  const uploadDate = normaliseDateLike(input.uploadDate);
  if (uploadDate) {
    return { value: uploadDate, source: "upload_date" };
  }

  return null;
}

export async function extractStructuredInsights(
  options: ExtractionOptions,
): Promise<StructuredExtractionResult> {
  const text = options.documentText.trim();
  if (text.length === 0) {
    return emptyStructuredResult();
  }

  const { GoogleGenAI, ThinkingLevel } = await import("@google/genai");
  const client = new GoogleGenAI({ apiKey: options.apiKey });
  const request = async (
    prompt: string,
    index: number,
    stage: "structured" | "dates",
  ) => {
    const compute = async () => {
      await options.stages?.assertCurrent();
      const timeout = options.stages
        ? options.stages.deadline - Date.now()
        : null;
      if (timeout !== null && timeout < 1000)
        throw new Error("document_deadline_exhausted");
      const response = await measureDocumentOperation(
        options.observe,
        stage === "dates" ? "date_repair" : "structured_extraction",
        STRUCTURED_DOCUMENT_MODEL,
        options.attempt ?? 1,
        () =>
          client.models.generateContent({
            model: STRUCTURED_DOCUMENT_MODEL,
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            config: {
              ...(timeout
                ? {
                    abortSignal: AbortSignal.timeout(timeout),
                    httpOptions: { timeout, retryOptions: { attempts: 1 } },
                  }
                : {}),
              maxOutputTokens: 16000,
              responseMimeType: "application/json",
              thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
            },
          }),
      );
      return {
        text: getResponseText(response),
        finishReason: response.candidates?.[0]?.finishReason ?? null,
      };
    };
    return options.stages
      ? options.stages.checkpoint(
          stage,
          index,
          JSON.stringify([prompt, options.fallbackDate]),
          compute,
        )
      : compute();
  };
  const chunks = chunkClinicalDocument(text, MAX_CONTEXT_LENGTH, 1_500);
  const results: StructuredExtractionResult[] = [];
  let presentation: ReturnType<typeof nativePresentation> | undefined;
  for (const [index, extractionText] of chunks.entries()) {
    const prompt = buildStructuredPrompt(
      options.documentTitle,
      extractionText,
      options.language,
      // Cross-document context must never suppress source occurrences.
      null,
    );
    const response = await request(
      options.nativeSource ? prompt + nativePresentationInstruction : prompt,
      index,
      "structured",
    );
    const finishReason = response.finishReason;
    if (
      finishReason &&
      finishReason !== "STOP" &&
      finishReason !== "FINISH_REASON_UNSPECIFIED"
    ) {
      throw new Error(
        `Structured extraction chunk ${index + 1}/${chunks.length} did not complete (${finishReason})`,
      );
    }
    const rawText = response.text;
    const json = parseGeminiJson(rawText);
    if (options.nativeSource) {
      if (chunks.length !== 1)
        throw new Error("document_native_input_too_long");
      presentation = nativePresentation(json, extractionText);
    }
    const parsedResult = geminiStructuredPayloadSchema.safeParse(json);
    if (!parsedResult.success) {
      throw new Error(
        `Structured extraction chunk ${index + 1}/${chunks.length} returned invalid JSON`,
      );
    }
    let parsed = parsedResult.data;
    const normalize = () =>
      normaliseStructuredPayload(
        parsed,
        options.fallbackDate,
        extractionText,
        options.documentTitle,
        options.language,
      );
    let normalized = normalize();
    if (
      (normalized.dateReview.omittedLabResultsMissingDate > 0 ||
        normalized.dateReview.omittedTimelineEventsMissingDate > 0) &&
      resolveDocumentDate(null, extractionText)
    ) {
      const bodyDates = collectBodyDateEvidence(extractionText, {
        includeAmbiguousNumeric: false,
      });
      const fallbackDate = normaliseFallbackDate(options.fallbackDate);
      const titleDates = collectTitleDateEvidence(
        options.documentTitle,
        fallbackDate,
      );
      const repaired = await repairStructuredDates({
        propagateRequestFailure: Boolean(options.stages),
        payload: parsed,
        documentText: extractionText,
        supportedBodyDates: bodyDates,
        needsDateCorrection: (date) =>
          !resolveObservedDate(date, fallbackDate, bodyDates, titleDates),
        request: async (prompt) => {
          const response = await request(prompt, index, "dates");
          if (
            response.finishReason &&
            response.finishReason !== "STOP" &&
            response.finishReason !== "FINISH_REASON_UNSPECIFIED"
          )
            return null;
          return parseGeminiJson(response.text);
        },
      });
      parsed = repaired.payload;
      normalized = { ...normalize(), dateRepair: repaired.diagnostics };
    }
    results.push(normalized);
  }
  const merged = mergeStructuredExtractionResults(results);
  return presentation ? { ...merged, presentation } : merged;
}

function chunkClinicalDocument(
  text: string,
  maxLength: number,
  overlap: number,
): string[] {
  if (text.length <= maxLength) return [text];
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + maxLength, text.length);
    if (end < text.length) {
      const boundary = Math.max(
        text.lastIndexOf("\n\n", end),
        text.lastIndexOf("\n", end),
      );
      if (boundary > start + Math.floor(maxLength * 0.6)) end = boundary;
    }
    chunks.push(text.slice(start, end));
    if (end >= text.length) break;
    start = Math.max(start + 1, end - overlap);
  }
  return chunks;
}

function mergeStructuredExtractionResults(
  results: StructuredExtractionResult[],
): StructuredExtractionResult {
  if (results.length === 0) return emptyStructuredResult();
  const exactUnique = <T>(values: T[]): T[] => {
    const seen = new Set<string>();
    return values.filter((value) => {
      const key = JSON.stringify(value);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };
  const firstDocumentDate = results.find((result) => result.documentDate);
  const clinicalImplications = exactUnique(
    results
      .map((result) => result.clinicalImplications?.trim())
      .filter((value): value is string => Boolean(value)),
  ).join("\n\n");
  const labResults = exactUnique(
    results.flatMap((result) => result.labResults),
  );
  return {
    clinicalImplications: clinicalImplications || null,
    documentDate: firstDocumentDate?.documentDate ?? null,
    documentDateSource: firstDocumentDate?.documentDateSource ?? null,
    documentDateConfidence: firstDocumentDate?.documentDateConfidence ?? null,
    documentDateNote: firstDocumentDate?.documentDateNote ?? null,
    ...(results.some((result) => result.dateRepair)
      ? {
          dateRepair: {
            attempts: results.reduce(
              (total, result) => total + (result.dateRepair?.attempts ?? 0),
              0,
            ),
            appliedCorrections: results.reduce(
              (total, result) =>
                total + (result.dateRepair?.appliedCorrections ?? 0),
              0,
            ),
          },
        }
      : {}),
    entities: {
      diagnoses: exactUnique(
        results.flatMap((result) => result.entities.diagnoses),
      ),
      treatments: exactUnique(
        results.flatMap((result) => result.entities.treatments),
      ),
      medications: exactUnique(
        results.flatMap((result) => result.entities.medications),
      ),
    },
    labResults,
    biomarkers: labResults,
    timelineEvents: exactUnique(
      results.flatMap((result) => result.timelineEvents),
    ),
    dateReview: {
      omittedLabResultsMissingDate: results.reduce(
        (total, result) =>
          total + result.dateReview.omittedLabResultsMissingDate,
        0,
      ),
      omittedTimelineEventsMissingDate: results.reduce(
        (total, result) =>
          total + result.dateReview.omittedTimelineEventsMissingDate,
        0,
      ),
    },
  };
}

function buildContextHeader(context?: PatientExtractionContext | null): string {
  if (!context) return "";
  const { biomarkerSignatures, timelineSignatures } = context;
  if (biomarkerSignatures.length === 0 && timelineSignatures.length === 0) {
    return "";
  }

  const lines: string[] = [
    "",
    "Already recorded for this patient (do NOT re-extract these):",
  ];

  if (timelineSignatures.length > 0) {
    const items = timelineSignatures
      .map((s) => `${s.type} ${formatContextDate(s)} "${s.title}"`)
      .join(" | ");
    lines.push(`Timeline: ${items}`);
  }

  if (biomarkerSignatures.length > 0) {
    const items = biomarkerSignatures
      .map((s) => `${s.name} @ ${formatContextDate(s)}`)
      .join(" | ");
    lines.push(`Biomarkers: ${items}`);
  }

  lines.push(
    "Extract ONLY new findings from this document." +
      " If the document references a prior event or result" +
      " that matches an entry above, skip it.",
    "",
  );

  return lines.join("\n");
}

function formatContextDate(signature: PatientExtractionContextDate): string {
  if (
    signature.dateSource === "upload_date" &&
    signature.dateConfidence === "low"
  ) {
    return `date unknown (stored under upload date ${signature.date}; review needed)`;
  }

  return signature.date;
}

function buildStructuredPrompt(
  title: string | null,
  text: string,
  language?: string,
  existingContext?: PatientExtractionContext | null,
): string {
  const languageInstruction = `IMPORTANT: Provide ALL human-facing text (clinicalImplications, title, description) in ${getLanguageName(language ?? "en")}, including diagnoses, staging, treatments, and explanations. The source document language does not override this output language. Preserve only immutable identifiers, codes, citation keys, and verbatim source quotations.\n\n`;

  const contextHeader = buildContextHeader(existingContext);

  return `${languageInstruction}You are a clinical documentation AI assistant. Read the medical document below and return structured JSON describing ONLY what this specific document confirms.

Document Title: ${title ?? "Untitled Medical Document"}
${contextHeader}
Document Body:
${text}

Rules:
- timelineEvents contains only actual patient clinical events explicitly reported by this document. A primary report event is optional. Test-panel coverage lists, methodology appendices, reference explanations and administrative receipts do not establish a performed test or clinical event; use [] when no actual clinical event is stated. Do not fabricate a placeholder event for every page.
- Event types must be one of: diagnosis, treatment, test, scan, consultation, surgery, medication.
- Use an explicit report/issue date for the primary report event. For other events and lab rows, use dates explicitly linked to that event or panel. Received/receipt, birth, identifiers, scheduled appointments and referenced reports do not establish a current clinical date, even when they are the only dates present.
- For labResults.date and timelineEvents.eventDate, preserve table and panel date relationships, including compact dates under merged OCR headings. If the body has no supported clinical date, leave the row date fields absent. Filename dates are metadata and do not establish an observation date. Never use upload time or upload metadata as a clinical, report, lab, or event date. Do NOT fabricate or guess dates. Keep actual clinical findings with unknown dates undated for review; do not remove findings to avoid review.
- Do NOT create timeline events or lab results for prior results merely referenced or compared against in this document (e.g., "compared to prior CT from Nov 2024" or "rising CA 19-9"). Only extract findings that this document itself reports.
- Lab results must include only findings that meet at least one relevance reason:
  1. outside_range: the report marks the row high, low, abnormal, positive, detected, critical, or the value is outside a stated reference range.
  2. oncology_relevant: tumor markers, IHC, molecular/genomic findings, MSI/MMR/TMB, PD-L1, germline/somatic cancer variants, and cancer-associated markers.
  3. cancer_care_monitoring: CBC/differential, ANC, hemoglobin, platelets, kidney function, liver function, electrolytes, albumin/protein, bilirubin, LDH, thyroid monitoring, coagulation studies, inflammatory markers, and nutritional markers commonly followed during cancer care.
- Do NOT extract every normal routine lab row. Normal routine labs should be skipped unless they are oncology-relevant or common cancer-care monitoring labs.
- For numeric lab results, provide 'value', 'unit', and optionally 'referenceMin' and 'referenceMax' if the document states reference ranges.
- Set 'abnormalFlag' only when the source explicitly marks the result high, low, critical, or abnormal; never infer it from the test name.
- For qualitative, IHC, and genetic results, provide 'qualitativeValue' with the finding.
- Include explicitly stated negative/normal oncology-relevant molecular findings when clinically meaningful.
- A list of genes covered by a panel or an explanatory example is not a positive or negative patient finding. Extract molecular findings only when this page reports the patient's actual result.
- If the report contains a very large gene panel, do not output hundreds of individual negative genes. Summarize long negative lists in clinicalImplications and output only genes called out in the report interpretation/summary.
- Standardize lab result names: use canonical analyte names without specimen/method qualifiers.
- Clinical implications should be a concise Markdown block that starts with "**Report Date:**" only when an explicit report/body date appears in the document body. If the only available date is from the title/filename, describe it as approximate metadata or omit the date line; never present title/filename-only fallback as the report date. Follow with 3-5 bullet points covering findings, treatments, and next steps. Aim for 200-300 words to capture complex reports adequately.

DOCUMENT DATE EXTRACTION (CRITICAL):
Extract the document/report date as "documentDate" in YYYY-MM-DD format using this strict priority order:

Priority 1: Report finalized/issued/signed/reported date (e.g., "Report Date:", "Date Reported:", "Date Issued:", "Finalized:", "Date Signed:")
Priority 2: Collection date (ONLY if no report date exists, e.g., "Collection Date:", "Date Collected:"; do not use specimen-specific, order, or release dates)
Priority 3: Service/procedure date (ONLY if neither above exists, e.g., "Exam Date:", "Procedure Date:", "Service Date:")

CRITICAL RULES:
- Use ONLY dates explicit in THIS document body, never from the title/filename metadata or referenced prior reports
- If a document says "compared to prior CT from Nov 2024", do NOT use Nov 2024
- For pathology reports: prefer "Report Date" over "Collection Date"
- For radiology reports: prefer "Report Date" over "Exam Date"
- For lab results: prefer "Report Date" over "Collection Date"
- If no date can be determined with confidence, set "documentDate" to null

INTERNATIONAL DATE FORMAT SUPPORT:
The system supports various international date formats. When you encounter dates, extract them as-is and the system will normalize them:
- US format: MM/DD/YYYY, MM-DD-YYYY (e.g., "01/15/2025")
- European format: DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY (e.g., "15/01/2025", "15.01.2025")
- ISO format: YYYY-MM-DD, YYYY/MM/DD, YYYYMMDD (e.g., "2025-01-15", "20250916")
- Text format: "January 15, 2025", "15 Jan 2025", "Jan 15 2025"
- Lab format: DD-Mon-YYYY (e.g., "15-Jan-2025", "15-JAN-2025")
- Asian format: YYYY年MM月DD日 (e.g., "2025年01月15日")
- Multilingual: Dates in Spanish, French, German, Portuguese, Italian (e.g., "15 enero 2025", "15 janvier 2025")
- Unicode decimal digits, localized Gregorian month names, Korean year/month/day fields, and known OCR separator variants are supported.
- Explicitly named Japanese eras, ROC/Minguo years, and modern Buddhist Era dates can be converted to Gregorian dates. Never infer a calendar from script, patient location, or Requested Language.

IMPORTANT: Always output dates in YYYY-MM-DD format regardless of the input format.
If both day/month orders are valid and different (e.g., 03/04/2025 or 03.04.2025), leave the date absent/null instead of guessing. A year or year-month does not establish a day. Unsupported or uncertain calendars (including Hijri, Persian/Jalali, or lunar dates without verified conversion) need review. For a timestamp, preserve the calendar day printed in the source instead of shifting it to UTC. Do not use a birth date, identifier, prior report, or scheduled appointment as the current clinical date, in any language.

EXAMPLES:
✓ CORRECT: Pathology report with "Report Date: 2025-01-15" and "Collection Date: 2025-01-10" → use "2025-01-15"
✓ CORRECT: Radiology report with "Exam Date: 2025-02-01" and "Report Date: 2025-02-03" → use "2025-02-03"
✓ CORRECT: Lab report with "Report Date: 01/15/2025" (US format) → convert to "2025-01-15"
✓ CORRECT: European lab with "Date: 15.01.2025" → convert to "2025-01-15"
✓ CORRECT: LabCorp format "15-Jan-2025" → convert to "2025-01-15"
✓ CORRECT: Asian hospital "報告日期: 2025年1月15日" → convert to "2025-01-15"
✗ WRONG: Report mentions "compared to prior scan from 2024-12-01" → do NOT use "2024-12-01"
✗ WRONG: Using specimen collection date when report date is available
✗ WRONG: Using dates in non-ISO format (always convert to YYYY-MM-DD)

Return ONLY JSON with this exact shape (no prose):
{
 "clinicalImplications": "Markdown (200-300 words) summarising key takeaways for the patient/care team.",
 "documentDate": "2025-01-15",
 "entities": {
 "diagnoses": ["confirmed diagnoses"],
 "treatments": ["specific therapies administered or planned"],
 "medications": ["active medications named in this document"]
 },
 "labResults": [
 {
 "name": "CA 19-9",
 "value": 45.2,
 "unit": "U/mL",
 "referenceMin": 0,
 "referenceMax": 37,
 "date": "2025-01-15",
 "category": "cancer_biomarker",
 "relevanceReasons": ["outside_range", "oncology_relevant"],
 "sourcePanel": "Tumor markers",
 "clinicalNote": "Above reference range"
 },
 {
 "name": "PD-L1",
 "qualitativeValue": "Positive (10%)",
 "date": "2025-01-15",
 "category": "cancer_biomarker",
 "relevanceReasons": ["oncology_relevant"]
 }
 ],
 "timelineEvents": [
 {
 "eventType": "scan",
 "eventDate": "2025-02-04",
 "title": "PET/CT staging scan",
 "description": "Summarise what happened in this document in one sentence."
 }
 ]
}`;
}

function normaliseStructuredPayload(
  payload: GeminiStructuredPayload,
  fallbackDate?: DateFallbackInput,
  documentText?: string | null,
  documentTitle?: string | null,
  language?: string,
): StructuredExtractionResult {
  const numberLocale = getIntlLocaleTag(normalizeLanguage(language));
  const fallbackObserved = normaliseFallbackDate(fallbackDate);
  const bodyDateEvidence =
    typeof documentText === "string" && documentText.trim()
      ? collectBodyDateEvidence(documentText, {
          includeAmbiguousNumeric: false,
        })
      : undefined;
  const titleDateEvidence = collectTitleDateEvidence(
    documentTitle,
    fallbackObserved,
  );
  const clinicalImplications =
    typeof payload.clinicalImplications === "string" &&
    payload.clinicalImplications.trim().length > 0
      ? payload.clinicalImplications.trim()
      : null;
  const documentDateProvenance =
    resolveDocumentDate(payload.documentDate, documentText, bodyDateEvidence) ??
    (fallbackObserved?.source === "manual" ? fallbackObserved : null);

  const entities: StructuredEntitySet = {
    diagnoses: normaliseStringArray(payload.entities?.diagnoses),
    treatments: normaliseStringArray(payload.entities?.treatments),
    medications: normaliseStringArray(payload.entities?.medications),
  };

  const rawLabResults = Array.isArray(payload.labResults)
    ? payload.labResults
    : Array.isArray(payload.biomarkers)
      ? payload.biomarkers
      : [];

  const dateReview: StructuredDateReview = createEmptyDateReview();
  const labResults: StructuredLabResult[] = [];
  for (const entry of rawLabResults) {
    if (!entry?.name) continue;

    const numericValue = parseLocaleAwareFiniteNumber(
      entry.value,
      numberLocale,
    );

    const rawQualitative =
      typeof entry.qualitativeValue === "string" &&
      entry.qualitativeValue.trim().length > 0
        ? entry.qualitativeValue.trim()
        : typeof entry.value === "string" &&
            entry.value.trim().length > 0 &&
            numericValue === null &&
            (!/\p{Number}/u.test(entry.value) ||
              /^[+-]?\p{Number}+(?:[.,]\p{Number}+)?(?:%|\+)$/u.test(
                entry.value.trim(),
              ))
          ? entry.value.trim()
          : null;

    if (rawQualitative) {
      const classification = classifyLabResult({
        name: entry.name,
        resultType: "qualitative",
        stringValue: rawQualitative,
        abnormalFlag: entry.abnormalFlag,
        relevanceReasons: normaliseRelevanceReasons(entry.relevanceReasons),
      });
      if (!classification.eligible) continue;
      const observedAt = resolveObservedDate(
        entry.date,
        fallbackObserved,
        bodyDateEvidence,
        titleDateEvidence,
      );
      if (!observedAt) {
        dateReview.omittedLabResultsMissingDate += 1;
        continue;
      }
      labResults.push({
        type: "qualitative",
        name: classification.name,
        value: rawQualitative,
        ...(typeof entry.abnormalFlag === "boolean"
          ? { abnormalFlag: entry.abnormalFlag }
          : {}),
        observedAt: observedAt.value,
        observedAtSource: observedAt.source,
        observedAtConfidence: observedAt.confidence,
        observedAtNote: observedAt.note,
        category: classification.category,
        relevanceReasons: classification.relevanceReasons,
        sourcePanel: normaliseNullableString(entry.sourcePanel),
        clinicalNote: normaliseNullableString(entry.clinicalNote),
      });
      continue;
    }

    if (numericValue === null) continue;

    const unit = (entry.unit ?? "").trim();
    if (!unit) continue;

    const parsedReferenceMin = parseLocaleAwareFiniteNumber(
      entry.referenceMin,
      numberLocale,
    );
    const parsedReferenceMax = parseLocaleAwareFiniteNumber(
      entry.referenceMax,
      numberLocale,
    );
    const referenceMin = parsedReferenceMin ?? undefined;
    const referenceMax = parsedReferenceMax ?? undefined;

    const classification = classifyLabResult({
      name: entry.name,
      resultType: "numeric",
      value: numericValue,
      unit,
      referenceMin,
      referenceMax,
      abnormalFlag: entry.abnormalFlag,
      relevanceReasons: normaliseRelevanceReasons(entry.relevanceReasons),
    });
    if (!classification.eligible) continue;

    const observedAt = resolveObservedDate(
      entry.date,
      fallbackObserved,
      bodyDateEvidence,
      titleDateEvidence,
    );
    if (!observedAt) {
      dateReview.omittedLabResultsMissingDate += 1;
      continue;
    }

    labResults.push({
      type: "numeric",
      name: classification.name,
      value: numericValue,
      unit,
      ...(typeof entry.abnormalFlag === "boolean"
        ? { abnormalFlag: entry.abnormalFlag }
        : {}),
      observedAt: observedAt.value,
      observedAtSource: observedAt.source,
      observedAtConfidence: observedAt.confidence,
      observedAtNote: observedAt.note,
      referenceMin,
      referenceMax,
      category: classification.category,
      relevanceReasons: classification.relevanceReasons,
      sourcePanel: normaliseNullableString(entry.sourcePanel),
      clinicalNote: normaliseNullableString(entry.clinicalNote),
    });
  }

  const timelineEvents: StructuredTimelineEvent[] = [];
  if (Array.isArray(payload.timelineEvents)) {
    for (const event of payload.timelineEvents) {
      if (!event?.title) continue;
      const eventType = (event.eventType ?? "").toLowerCase();
      const normalizedType = ALLOWED_EVENT_TYPES.has(eventType)
        ? eventType
        : "consultation";
      const eventDate = resolveObservedDate(
        event.eventDate,
        fallbackObserved,
        bodyDateEvidence,
        titleDateEvidence,
      );
      if (!eventDate) {
        dateReview.omittedTimelineEventsMissingDate += 1;
        continue;
      }
      timelineEvents.push({
        eventType: normalizedType,
        eventDate: eventDate.value,
        eventDateSource: eventDate.source,
        eventDateConfidence: eventDate.confidence,
        eventDateNote: eventDate.note,
        title: event.title.trim() || "Medical Event",
        description: (event.description ?? "").trim(),
      });
    }
  }

  return {
    clinicalImplications,
    documentDate: documentDateProvenance?.value ?? null,
    documentDateSource: documentDateProvenance?.source ?? null,
    documentDateConfidence: documentDateProvenance?.confidence ?? null,
    documentDateNote: documentDateProvenance?.note ?? null,
    entities,
    labResults,
    biomarkers: labResults,
    timelineEvents,
    dateReview,
  };
}

function normaliseStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((entry) =>
      typeof entry === "string" ? entry.trim() : String(entry ?? "").trim(),
    )
    .filter((entry) => entry.length > 0);
}

function createEmptyDateReview(): StructuredDateReview {
  return {
    omittedLabResultsMissingDate: 0,
    omittedTimelineEventsMissingDate: 0,
  };
}

function emptyStructuredResult(): StructuredExtractionResult {
  return {
    clinicalImplications: null,
    documentDate: null,
    documentDateSource: null,
    documentDateConfidence: null,
    documentDateNote: null,
    entities: { diagnoses: [], treatments: [], medications: [] },
    labResults: [],
    biomarkers: [],
    timelineEvents: [],
    dateReview: createEmptyDateReview(),
  };
}

function normaliseNullableString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normaliseRelevanceReasons(value: unknown): LabResultRelevanceReason[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry): entry is LabResultRelevanceReason =>
      entry === "outside_range" ||
      entry === "oncology_relevant" ||
      entry === "cancer_care_monitoring",
  );
}

function resolveObservedDate(
  value: unknown,
  fallback?: DateProvenance | null,
  bodyDateEvidence?: ReadonlySet<string>,
  titleDateEvidence?: ReadonlySet<string>,
): DateProvenance | null {
  // Try international date parser first
  if (typeof value === "string" && value.trim()) {
    const trimmed = value.trim();
    const parsed = parseInternationalDate(trimmed);
    if (parsed) {
      return resolveEntryDateProvenance(
        parsed,
        fallback,
        bodyDateEvidence,
        titleDateEvidence,
      );
    }
  }

  return fallback ?? null;
}

function resolveEntryDateProvenance(
  value: string,
  fallback?: DateProvenance | null,
  bodyDateEvidence?: ReadonlySet<string>,
  titleDateEvidence?: ReadonlySet<string>,
): DateProvenance | null {
  if (bodyDateEvidence && !bodyDateEvidence.has(value)) {
    return fallback ?? null;
  }

  if (isUnsupportedTitleEcho(value, bodyDateEvidence, titleDateEvidence)) {
    return fallback ?? null;
  }

  return {
    value,
    source: "entry_date",
    confidence: "high",
    note: null,
  };
}

function collectBodyDateEvidence(
  documentText?: string | null,
  options?: { includeAmbiguousNumeric?: boolean },
): ReadonlySet<string> {
  if (typeof documentText !== "string" || !documentText.trim()) {
    return new Set();
  }

  const includeAmbiguousNumeric = options?.includeAmbiguousNumeric ?? true;
  const dates = new Set<string>();
  for (const candidate of extractDateEvidenceCandidates(documentText)) {
    if (!hasSupportedCompactDateContext(documentText, candidate)) {
      continue;
    }
    if (
      hasPriorDateContext(documentText, candidate.index, candidate.length) ||
      hasUnrelatedDateContext(documentText, candidate.index) ||
      hasDemographicDateContext(documentText, candidate.index)
    ) {
      continue;
    }
    if (candidate.ambiguousNumeric && !includeAmbiguousNumeric) {
      continue;
    }
    for (const value of candidate.values) {
      dates.add(value);
    }
  }
  return dates;
}

function collectTitleDateEvidence(
  documentTitle?: string | null,
  fallback?: DateProvenance | null,
): ReadonlySet<string> {
  const dates = new Set<string>();

  if (typeof documentTitle === "string" && documentTitle.trim()) {
    const title = documentTitle.trim();
    const direct = parseInternationalDate(title);
    if (direct) {
      dates.add(direct);
    }
    for (const date of extractDatesFromText(title)) {
      dates.add(date);
    }
  }

  if (fallback?.source === "title_date") {
    dates.add(fallback.value);
  }

  return dates;
}

const extractDateEvidenceCandidates = findInternationalDateCandidates;

function hasSupportedCompactDateContext(
  text: string,
  candidate: DateEvidenceCandidate,
): boolean {
  if (!candidate.compactNumeric) {
    return true;
  }

  const tableField = tableDateFieldAt(text, candidate.index, candidate.length);
  if (tableField !== null) return currentTableDateLabel(tableField) !== null;

  // Eight-digit identifiers can look like valid dates. Require a recognized
  // clinical date label, allowing OCR Markdown and a bare next-line value.
  const lineStart = text.lastIndexOf("\n", candidate.index) + 1;
  const prefix = text
    .slice(lineStart, candidate.index)
    .replace(/[*`]/gu, "")
    .trim()
    .toLowerCase();
  if (hasCurrentDateLabel(prefix)) {
    return true;
  }
  if (prefix || lineStart === 0) {
    return false;
  }
  const previousLineStart = text.lastIndexOf("\n", lineStart - 2) + 1;
  const previousLine = text
    .slice(previousLineStart, lineStart - 1)
    .replace(/[*`]/gu, "")
    .trim()
    .toLowerCase();
  return hasCurrentDateLabel(previousLine);
}

function hasPriorDateContext(
  text: string,
  dateIndex: number,
  dateLength: number,
): boolean {
  const lineStart = text.lastIndexOf("\n", dateIndex) + 1;
  const nextLineBreak = text.indexOf("\n", dateIndex + dateLength);
  const lineEnd = nextLineBreak === -1 ? text.length : nextLineBreak;
  const prefix = text.slice(
    Math.max(lineStart, dateIndex - DATE_CONTEXT_WINDOW),
    dateIndex,
  );
  const suffix = text.slice(
    dateIndex + dateLength,
    Math.min(lineEnd, dateIndex + dateLength + DATE_CONTEXT_WINDOW),
  );
  const normalizedPrefix = normalizeDateContext(prefix);
  const tableField = tableDateFieldAt(text, dateIndex, dateLength);
  if (
    tableField !== null &&
    tableDateHeaderParts(tableField).some(hasPriorDateContextTerms)
  ) {
    return true;
  }
  const hasCurrentLabel = hasCurrentDateLabel(
    (tableField !== null ? currentTableDateLabel(tableField) : null) ??
      normalizedPrefix,
  );
  const sectionState = getPriorReferenceSectionStateAt(text, dateIndex);

  if (sectionState !== "none") {
    if (sectionState === "history" && hasCurrentLabel) {
      return false;
    }
    return true;
  }

  if (hasPriorSectionHeadingContext(text, dateIndex, hasCurrentLabel)) {
    return true;
  }

  if (hasCurrentLabel) {
    return false;
  }

  return (
    hasPriorDateContextTerms(normalizedPrefix) ||
    hasPriorDateSuffixContextTerms(suffix.toLowerCase())
  );
}

function hasUnrelatedDateContext(text: string, dateIndex: number): boolean {
  const tableField = tableDateFieldAt(text, dateIndex, 1);
  if (tableField !== null) {
    const parts = tableDateHeaderParts(tableField);
    if (parts.filter(hasCurrentDateLabel).length > 1) return true;
    if (
      parts.some(
        (field) =>
          hasLocalizedSchedulingDateContext(field) ||
          hasLocalizedAdministrativeDateContext(field) ||
          SCHEDULING_CURRENT_DATE_FIELD_PATTERN.test(field) ||
          ADMINISTRATIVE_DATE_FIELD_PATTERN.test(field) ||
          LOCAL_ADMINISTRATIVE_DATE_FIELD_PATTERN.test(field) ||
          UNRELATED_DATE_CONTEXT_PATTERN.test(field),
      )
    )
      return true;
  }
  const lineStart = text.lastIndexOf("\n", dateIndex) + 1;
  const prefix = text.slice(lineStart, dateIndex);
  const segmentStart = Math.max(
    prefix.lastIndexOf("."),
    prefix.lastIndexOf(";"),
    prefix.lastIndexOf("|"),
  );
  const fieldPrefix = normalizeDateContext(prefix.slice(segmentStart + 1));
  if (!fieldPrefix) {
    return false;
  }
  const normalizedFieldPrefix = fieldPrefix.toLowerCase();
  if (
    hasLocalizedSchedulingDateContext(fieldPrefix) ||
    SCHEDULING_CURRENT_DATE_FIELD_PATTERN.test(normalizedFieldPrefix)
  ) {
    return true;
  }
  if (
    hasLocalizedAdministrativeDateContext(fieldPrefix) ||
    ADMINISTRATIVE_DATE_FIELD_PATTERN.test(normalizedFieldPrefix)
  ) {
    return true;
  }
  if (LOCAL_ADMINISTRATIVE_DATE_FIELD_PATTERN.test(fieldPrefix)) {
    return true;
  }
  if (hasCurrentDateLabel(normalizedFieldPrefix)) {
    return false;
  }
  return UNRELATED_DATE_CONTEXT_PATTERN.test(fieldPrefix);
}

function hasCurrentDateLabel(prefix: string): boolean {
  prefix = normalizeDateContext(prefix);
  const match =
    CURRENT_DATE_LABEL_PATTERN.exec(prefix) ??
    PUNCTUATED_CURRENT_REPORT_DATE_LABEL_PATTERN.exec(prefix) ??
    LOCAL_CURRENT_DATE_LABEL_PATTERN.exec(prefix) ??
    STANDALONE_EXAM_LABEL_PATTERN.exec(prefix);
  if (!match) {
    return false;
  }

  return !hasPriorDateContextTerms(extractCurrentLabelLeadIn(prefix, match));
}

function tableDateHeaderParts(field: string): string[] {
  return normalizeDateContext(field)
    .replace(/<br\s*\/?\s*>/giu, "/")
    .split(/[/;|]/u)
    .map((part) => part.replace(/\s+/gu, " ").trim())
    .filter(Boolean);
}

function currentTableDateLabel(field: string): string | null {
  const labels = tableDateHeaderParts(field).filter(hasCurrentDateLabel);
  // OCR may merge a date and result heading. Multiple date roles stay ambiguous.
  return labels.length === 1 ? (labels[0] ?? null) : null;
}

function hasDemographicDateContext(text: string, dateIndex: number): boolean {
  const tableField = tableDateFieldAt(text, dateIndex, 1);
  if (
    tableField !== null &&
    tableDateHeaderParts(tableField).some(
      (field) =>
        hasLocalizedDemographicDateContext(field) ||
        DEMOGRAPHIC_DATE_FIELD_PATTERN.test(field) ||
        LOCAL_DEMOGRAPHIC_DATE_FIELD_PATTERN.test(field),
    )
  )
    return true;
  const lineStart = text.lastIndexOf("\n", dateIndex) + 1;
  const prefix = text.slice(lineStart, dateIndex);
  const segmentStart = Math.max(
    prefix.lastIndexOf(";"),
    prefix.lastIndexOf("|"),
  );
  const fieldPrefix = normalizeDateContext(prefix.slice(segmentStart + 1));
  if (!fieldPrefix) {
    return false;
  }
  if (hasCurrentDateLabel(fieldPrefix.toLowerCase())) {
    return false;
  }
  return (
    hasLocalizedDemographicDateContext(fieldPrefix) ||
    DEMOGRAPHIC_DATE_FIELD_PATTERN.test(fieldPrefix) ||
    LOCAL_DEMOGRAPHIC_DATE_FIELD_PATTERN.test(fieldPrefix)
  );
}

function hasPriorSectionHeadingContext(
  text: string,
  dateIndex: number,
  allowHistoryHeading = false,
): boolean {
  const context = text.slice(
    Math.max(0, dateIndex - PRIOR_SECTION_HEADING_CONTEXT_WINDOW),
    dateIndex,
  );
  const lines = context.split(/\r?\n/u);
  lines.pop();

  let inspectedLines = 0;
  for (
    let lineIndex = lines.length - 1;
    lineIndex >= 0 && inspectedLines < PRIOR_SECTION_HEADING_CONTEXT_LINES;
    lineIndex -= 1
  ) {
    const line = lines[lineIndex]?.trim().toLowerCase();
    if (!line) {
      continue;
    }
    inspectedLines += 1;

    if (isPriorReferenceSectionHeading(line)) {
      if (
        allowHistoryHeading &&
        (ENGLISH_HISTORY_SECTION_HEADING_PATTERN.test(line) ||
          isLocalizedHistoryHeading(line))
      ) {
        return false;
      }
      return true;
    }
    if (
      isCurrentSectionTransition(lines, lineIndex) ||
      hasCurrentDateLabel(line)
    ) {
      return false;
    }
  }

  return false;
}

function getPriorReferenceSectionStateAt(
  text: string,
  targetIndex: number,
): PriorReferenceSectionState {
  let state: PriorReferenceSectionState = "none";
  let lineStart = 0;

  while (lineStart <= targetIndex && lineStart <= text.length) {
    const nextLineBreak = text.indexOf("\n", lineStart);
    const lineEnd = nextLineBreak === -1 ? text.length : nextLineBreak;
    const line = text.slice(lineStart, lineEnd).trim().toLowerCase();

    if (line.length > 0) {
      const sectionState = getPriorReferenceSectionState(line);
      if (sectionState !== "none") {
        state = state === "referencedReport" ? state : sectionState;
      } else if (isCurrentSectionTransitionForState(line, state)) {
        state = "none";
      }
    }

    if (targetIndex <= lineEnd) {
      return state;
    }

    if (nextLineBreak === -1) {
      break;
    }
    lineStart = lineEnd + 1;
  }

  return state;
}

function getPriorReferenceSectionState(
  line: string,
): PriorReferenceSectionState {
  line = normalizeDateContext(line);
  if (!isPriorReferenceSectionHeading(line)) {
    return "none";
  }
  if (REFERENCED_REPORT_SECTION_HEADING_PATTERN.test(line)) {
    return "referencedReport";
  }
  if (
    ENGLISH_HISTORY_SECTION_HEADING_PATTERN.test(line) ||
    isLocalizedHistoryHeading(line)
  ) {
    return "history";
  }
  return "prior";
}

function isCurrentSectionTransitionForState(
  line: string,
  state: PriorReferenceSectionState,
): boolean {
  if (state === "none") {
    return false;
  }
  if (isExplicitCurrentSectionBoundary(line)) {
    return true;
  }
  if (state === "referencedReport") {
    return false;
  }
  if (state === "history" && hasCurrentDateLabelInLine(line)) {
    return true;
  }
  return (
    isCurrentSectionHeading(line) || CURRENT_EXAM_DESCRIPTOR_PATTERN.test(line)
  );
}

function hasCurrentDateLabelInLine(line: string): boolean {
  const [candidate] = extractDateEvidenceCandidates(line);
  if (!candidate) {
    return hasCurrentDateLabel(line);
  }
  return hasCurrentDateLabel(line.slice(0, candidate.index).toLowerCase());
}

function isPriorReferenceSectionHeading(line: string): boolean {
  line = normalizeDateContext(line);
  return (
    PRIOR_REFERENCE_SECTION_HEADING_PATTERN.test(line) ||
    BARE_REFERENCE_SECTION_HEADING_PATTERN.test(line) ||
    LOCAL_PRIOR_REFERENCE_SECTION_HEADING_PATTERN.test(line) ||
    isLocalizedPriorHeading(line)
  );
}

function isCurrentSectionHeading(line: string): boolean {
  return CURRENT_SECTION_HEADING_PATTERN.test(line);
}

function isExplicitCurrentSectionBoundary(line: string): boolean {
  return (
    EXPLICIT_CURRENT_SECTION_HEADING_PATTERN.test(line) ||
    EXPLICIT_CURRENT_SECTION_PREFIX_PATTERN.test(line)
  );
}

function isCurrentSectionTransition(
  lines: readonly string[],
  lineIndex: number,
): boolean {
  const line = lines[lineIndex]?.trim().toLowerCase();
  if (!line) {
    return false;
  }
  if (isExplicitCurrentSectionBoundary(line)) {
    return true;
  }
  if (isCurrentSectionHeading(line)) {
    return !hasReferencedReportSectionHeadingBefore(lines, lineIndex);
  }
  return (
    CURRENT_EXAM_DESCRIPTOR_PATTERN.test(line) &&
    !hasReferencedReportSectionHeadingBefore(lines, lineIndex)
  );
}

function hasReferencedReportSectionHeadingBefore(
  lines: readonly string[],
  lineIndex: number,
): boolean {
  for (let index = lineIndex - 1; index >= 0; index -= 1) {
    const line = lines[index]?.trim().toLowerCase();
    if (!line) {
      continue;
    }
    if (REFERENCED_REPORT_SECTION_HEADING_PATTERN.test(line)) {
      return true;
    }
    if (
      isPriorReferenceSectionHeading(line) ||
      EXPLICIT_CURRENT_SECTION_HEADING_PATTERN.test(line)
    ) {
      return false;
    }
  }
  return false;
}

function extractCurrentLabelLeadIn(
  prefix: string,
  match: RegExpExecArray,
): string {
  const beforeLabel = prefix.slice(0, match.index);
  const boundaryIndex = Math.max(
    beforeLabel.lastIndexOf("."),
    beforeLabel.lastIndexOf(";"),
    beforeLabel.lastIndexOf("|"),
  );
  return beforeLabel.slice(boundaryIndex + 1);
}

function hasPriorDateContextTerms(context: string): boolean {
  const separatorNormalizedContext = context.replace(/[_-]+/gu, " ");
  return (
    PRIOR_DATE_CONTEXT_PATTERN.test(context) ||
    PRIOR_DATE_CONTEXT_PATTERN.test(separatorNormalizedContext) ||
    HISTORY_DATE_CONTEXT_PATTERN.test(context) ||
    HISTORY_DATE_CONTEXT_PATTERN.test(separatorNormalizedContext) ||
    HISTORY_PROSE_DATE_CONTEXT_PATTERN.test(context) ||
    HISTORY_PROSE_DATE_CONTEXT_PATTERN.test(separatorNormalizedContext) ||
    PRIOR_REFERENCE_CONTEXT_PATTERN.test(context) ||
    PRIOR_REFERENCE_CONTEXT_PATTERN.test(separatorNormalizedContext) ||
    BARE_REFERENCE_DATE_LABEL_PATTERN.test(context) ||
    BARE_REFERENCE_DATE_LABEL_PATTERN.test(separatorNormalizedContext) ||
    LOCAL_PRIOR_DATE_CONTEXT_PATTERN.test(context) ||
    hasLocalizedPriorDateContext(context)
  );
}

function hasPriorDateSuffixContextTerms(context: string): boolean {
  const lead = context
    .trimStart()
    .replace(/^[,;.-]\s*/u, "")
    .replace(/^[([（【]\s*/u, "");
  const separatorNormalizedLead = lead
    .replace(/^[_-]+\s*/u, "")
    .replace(/_/gu, " ");
  if (
    LAB_REFERENCE_RANGE_PATTERN.test(lead) ||
    LAB_REFERENCE_RANGE_PATTERN.test(separatorNormalizedLead)
  ) {
    return false;
  }
  return (
    PRIOR_DATE_SUFFIX_PATTERN.test(lead) ||
    PRIOR_DATE_SUFFIX_PATTERN.test(separatorNormalizedLead)
  );
}

function isUnsupportedTitleEcho(
  value: string | null,
  bodyDateEvidence?: ReadonlySet<string>,
  titleDateEvidence?: ReadonlySet<string>,
): boolean {
  return (
    typeof value === "string" &&
    Boolean(titleDateEvidence?.has(value)) &&
    !bodyDateEvidence?.has(value)
  );
}

function extractClearTitleDate(
  title: string | null | undefined,
): string | null {
  if (typeof title !== "string") {
    return null;
  }
  const trimmed = title.trim();
  if (!trimmed) {
    return null;
  }

  const dates = extractClearTitleDateCandidates(trimmed);
  if (dates.length !== 1) {
    return null;
  }
  return dates[0] ?? null;
}

function extractClearTitleDateCandidates(title: string): string[] {
  return [
    ...new Set(
      findInternationalDateCandidates(title)
        .filter(
          (candidate) =>
            !candidate.ambiguousNumeric &&
            !hasPriorDateContext(title, candidate.index, candidate.length) &&
            !hasUnrelatedDateContext(title, candidate.index) &&
            !hasDemographicDateContext(title, candidate.index),
        )
        .map((candidate) => candidate.value),
    ),
  ];
}

function isStrictNumericString(value: string, language?: string): boolean {
  const locale = getIntlLocaleTag(normalizeLanguage(language));
  return parseLocaleAwareFiniteNumber(value, locale) !== null;
}

function normaliseDateOnly(value: unknown): string | null {
  return typeof value === "string" ? parseInternationalDate(value) : null;
}

function resolveDocumentDate(
  value: unknown,
  documentText?: string | null,
  bodyDateEvidence?: ReadonlySet<string>,
): DateProvenance | null {
  const normalizedValue = normaliseDateOnly(value);
  const inferred = inferDocumentDateFromText(documentText);
  const nonAmbiguousBodyDateEvidence =
    bodyDateEvidence ??
    collectBodyDateEvidence(documentText, {
      includeAmbiguousNumeric: false,
    });

  // Conflicting current dates in a table cannot define one document date.
  if (inferred && inferred.date === null) return null;

  if (inferred?.priority === 1 && inferred.date) {
    return createDocumentDateProvenance(inferred.date);
  }

  if (
    shouldAcceptModelDocumentDateBeforeInferred(
      normalizedValue,
      inferred,
      documentText,
      nonAmbiguousBodyDateEvidence,
    )
  ) {
    return createDocumentDateProvenance(normalizedValue);
  }

  if (inferred?.date) {
    return createDocumentDateProvenance(inferred.date);
  }

  return null;
}

function shouldAcceptModelDocumentDateBeforeInferred(
  normalizedValue: string | null,
  inferred: { date: string | null; priority: number } | null,
  documentText: string | null | undefined,
  bodyDateEvidence: ReadonlySet<string>,
): normalizedValue is string {
  if (!normalizedValue || !bodyDateEvidence.has(normalizedValue)) {
    return false;
  }
  if (!inferred) {
    return true;
  }

  const modelLabelPriority = inferDocumentDateLabelPriorityForValue(
    normalizedValue,
    documentText,
  );
  return modelLabelPriority === null || modelLabelPriority <= inferred.priority;
}

function inferDocumentDateLabelPriorityForValue(
  value: string,
  documentText?: string | null,
): number | null {
  if (typeof documentText !== "string") {
    return null;
  }

  for (const config of DOCUMENT_DATE_LABEL_PRIORITIES) {
    if (hasDateNearLabelsValue(documentText, config.labels, value)) {
      return config.priority;
    }
  }

  return null;
}

function createDocumentDateProvenance(value: string): DateProvenance {
  return {
    value,
    source: "document_date",
    confidence: "high",
    note: null,
  };
}

function inferDocumentDateFromText(
  documentText?: string | null,
): { date: string | null; priority: number } | null {
  if (typeof documentText !== "string") {
    return null;
  }

  const lines = documentText
    .split(/\r?\n/gu)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return null;
  }

  const candidates = findInternationalDateCandidates(documentText);
  for (const config of DOCUMENT_DATE_LABEL_PRIORITIES) {
    const tableDates = findTableDatesNearLabels(
      documentText,
      config.labels,
      candidates,
    );
    if (tableDates.size > 1) return { date: null, priority: config.priority };
    if (tableDates.size === 1)
      return { date: [...tableDates][0] ?? "", priority: config.priority };
    const date = findDateNearLabels(documentText, config.labels);
    if (date) {
      return {
        date,
        priority: config.priority,
      };
    }
  }

  return null;
}

function findTableDatesNearLabels(
  text: string,
  labels: readonly string[],
  candidates = findInternationalDateCandidates(text),
): Set<string> {
  return new Set(
    candidates
      .filter((candidate) => {
        const header = tableDateFieldAt(
          text,
          candidate.index,
          candidate.length,
        );
        const field = header !== null ? currentTableDateLabel(header) : null;
        return (
          field !== null &&
          !candidate.ambiguousNumeric &&
          labels.includes(
            normalizeDateContext(field)
              .replace(/[:：]$/u, "")
              .trim(),
          ) &&
          !hasPriorDateContext(text, candidate.index, candidate.length) &&
          !hasUnrelatedDateContext(text, candidate.index) &&
          !hasDemographicDateContext(text, candidate.index)
        );
      })
      .map((candidate) => candidate.value),
  );
}

function findDateNearLabels(
  text: string,
  labels: readonly string[],
): string | null {
  return findDateNearLabelsMatching(text, labels);
}

function hasDateNearLabelsValue(
  text: string,
  labels: readonly string[],
  expectedValue: string,
): boolean {
  return (
    findTableDatesNearLabels(text, labels).has(expectedValue) ||
    findDateNearLabelsMatching(text, labels, expectedValue) !== null
  );
}

function findDateNearLabelsMatching(
  text: string,
  labels: readonly string[],
  expectedValue?: string,
): string | null {
  const labelOccurrences = labels
    .flatMap((label) => findLabelOccurrences(text, label))
    .sort(
      (left, right) => left.index - right.index || right.length - left.length,
    );

  for (const labelOccurrence of labelOccurrences) {
    const labelEnd = labelOccurrence.index + labelOccurrence.length;
    if (
      hasPriorLabelContext(text, labelOccurrence.index, labelOccurrence.length)
    ) {
      continue;
    }

    const window = text.slice(labelEnd, labelEnd + DATE_SEARCH_WINDOW);
    for (const candidate of extractDateEvidenceCandidates(window)) {
      const candidateIndex = labelEnd + candidate.index;
      // Table values are associated with their column, never a nearby header.
      if (tableDateFieldAt(text, candidateIndex, candidate.length) !== null) {
        continue;
      }
      if (
        !hasSupportedCompactDateContext(text, {
          ...candidate,
          index: candidateIndex,
        })
      ) {
        continue;
      }
      const intervening = text.slice(labelEnd, candidateIndex);
      if (hasInterveningDateLookaheadBoundary(intervening)) {
        break;
      }
      if (hasUnrelatedBlankLabelLookaheadContext(intervening)) {
        break;
      }
      if (
        hasPriorDateContext(text, candidateIndex, candidate.length) ||
        hasUnrelatedDateContext(text, candidateIndex) ||
        hasDemographicDateContext(text, candidateIndex)
      ) {
        continue;
      }
      if (candidate.ambiguousNumeric) {
        continue;
      }
      if (expectedValue !== undefined && candidate.value !== expectedValue) {
        continue;
      }
      return candidate.value;
    }
  }

  return null;
}

function findLabelOccurrences(text: string, label: string): LabelOccurrence[] {
  if (label === "exam") {
    return findStandaloneExamLabelOccurrences(text);
  }
  if (isPunctuatedReportDateLabel(label)) {
    return findPunctuatedLabelOccurrences(text, label);
  }

  const escapedLabel = label
    .trim()
    .split(/\s+/u)
    .map(escapeRegExp)
    .join("\\s+");
  const hasAsciiWordBoundaries = isAsciiLabel(label);
  const pattern = new RegExp(
    hasAsciiWordBoundaries ? `\\b${escapedLabel}\\b` : escapedLabel,
    "giu",
  );
  const occurrences: LabelOccurrence[] = [];

  for (const match of text.matchAll(pattern)) {
    if (typeof match.index === "number") {
      occurrences.push({
        index: match.index,
        length: match[0]?.length ?? 0,
      });
    }
  }

  return occurrences;
}

function isPunctuatedReportDateLabel(label: string): boolean {
  return (
    label === "finalized" ||
    label === "finalised" ||
    label === "issued" ||
    label === "signed"
  );
}

function findPunctuatedLabelOccurrences(
  text: string,
  label: string,
): LabelOccurrence[] {
  const escapedLabel = escapeRegExp(label);
  const pattern = new RegExp(`\\b${escapedLabel}\\b\\s*[:：]`, "giu");
  const occurrences: LabelOccurrence[] = [];

  for (const match of text.matchAll(pattern)) {
    if (typeof match.index === "number") {
      occurrences.push({
        index: match.index,
        length: match[0]?.length ?? 0,
      });
    }
  }

  return occurrences;
}

function isAsciiLabel(label: string): boolean {
  return [...label].every((character) => character.charCodeAt(0) <= 0x7f);
}

function findStandaloneExamLabelOccurrences(text: string): LabelOccurrence[] {
  const pattern = /(^|[\n\r.;|])(\s*exam\s*:)/giu;
  const occurrences: LabelOccurrence[] = [];

  for (const match of text.matchAll(pattern)) {
    if (typeof match.index !== "number") {
      continue;
    }

    const boundaryLength = match[1]?.length ?? 0;
    const rawLabel = match[2] ?? "";
    const leadingWhitespaceLength =
      rawLabel.length - rawLabel.trimStart().length;
    const label = rawLabel.trimStart();
    occurrences.push({
      index: match.index + boundaryLength + leadingWhitespaceLength,
      length: label.length,
    });
  }

  return occurrences;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

function hasPriorLabelContext(
  text: string,
  labelIndex: number,
  labelLength: number,
): boolean {
  const label = text.slice(labelIndex, labelIndex + labelLength).toLowerCase();
  if (
    hasCurrentDateLabel(label) &&
    getPriorReferenceSectionStateAt(text, labelIndex) === "history"
  ) {
    return false;
  }

  const lineStart = text.lastIndexOf("\n", labelIndex) + 1;
  const labelContext = text
    .slice(
      Math.max(lineStart, labelIndex - DATE_CONTEXT_WINDOW),
      labelIndex + labelLength,
    )
    .toLowerCase();
  return hasPriorDateContextTerms(normalizeDateContext(labelContext));
}

function hasInterveningDateLookaheadBoundary(context: string): boolean {
  const normalized = normalizeDateContext(context);
  return (
    hasLocalizedDemographicDateContext(normalized) ||
    hasLocalizedSchedulingDateContext(normalized) ||
    CURRENT_DATE_LABEL_PATTERN.test(normalized) ||
    PUNCTUATED_CURRENT_REPORT_DATE_LABEL_PATTERN.test(normalized) ||
    LOCAL_CURRENT_DATE_LABEL_PATTERN.test(normalized) ||
    ADMINISTRATIVE_DATE_FIELD_PATTERN.test(normalized) ||
    LOCAL_ADMINISTRATIVE_DATE_FIELD_PATTERN.test(context) ||
    BLOCKING_DATE_LOOKAHEAD_FIELD_PATTERN.test(context)
  );
}

function hasUnrelatedBlankLabelLookaheadContext(context: string): boolean {
  if (!/[\n\r]/u.test(context)) {
    return false;
  }

  const lines = context.split(/\r?\n/u);
  const firstLine = lines[0] ?? "";
  const middleLines = lines.slice(1, -1);
  const candidateLinePrefix = lines.at(-1) ?? "";

  return [firstLine, ...middleLines, candidateLinePrefix].some(
    (line) => line.trim().length > 0 && !isDateOnlyContinuationPrefix(line),
  );
}

function isDateOnlyContinuationPrefix(value: string): boolean {
  value = normalizeDateContext(value);
  return /^[\s:：,;.\-()[\]]*$/u.test(value);
}

function normaliseStructuredPayloadForTests(
  payload: unknown,
  fallbackDate?: DateFallbackInput,
  documentText?: string | null,
  documentTitle?: string | null,
  language?: string,
): StructuredExtractionResult {
  return normaliseStructuredPayload(
    payload as GeminiStructuredPayload,
    fallbackDate,
    documentText,
    documentTitle,
    language,
  );
}

export type { PatientExtractionContext };

export const __private__ = {
  buildStructuredPrompt,
  buildContextHeader,
  normaliseStructuredPayload: normaliseStructuredPayloadForTests,
  resolveStructuredDateFallback,
  resolveDocumentDate,
  isStrictNumericString,
};
