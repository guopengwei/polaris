import {
  ApiError,
  type GenerateContentResponse,
  GoogleGenAI,
  ThinkingLevel,
  type ToolListUnion,
} from "@google/genai";
import {
  createWorkerContext,
  type WorkerContext,
} from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError, isHttpError } from "@workers/shared/errors";
import { jsonResponse } from "@workers/shared/http";
import { shouldApplyLanguageGuardrail } from "@workers/shared/language-guardrail";
import { isLlmJobRuntimeV2MtbEnabled } from "@workers/shared/llm-jobs/flags";
import {
  claimLlmJob,
  completeLlmJob,
  failLlmJob,
  rescheduleLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import { sweepStuckLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import {
  createMetricsDispatcher,
  type MetricsDispatcher,
} from "@workers/shared/metrics";
import { finalizeJobPayment } from "@workers/shared/payment";
import {
  assertLlmJobQueueMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { and, desc, eq, inArray, lt } from "drizzle-orm";

import { PhiAnonymizer } from "~/lib/anonymization/phi-anonymization";
import {
  aiTaskOutputs,
  aiTasks,
  documentInsights,
  documents,
  molecularTumorBoardReports,
} from "~/lib/database/schema";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getLanguageName } from "~/lib/i18n/language-names";
import type { LanguageCode } from "~/lib/i18n/types";
import { cleanMolecularTumorBoardReportMarkdown } from "~/lib/services/molecular-tumor-board-report-cleanup";
import {
  DEFAULT_MAX_MTB_PROCESSING_SECONDS,
  DEFAULT_MAX_MTB_TOTAL_SECONDS,
  MAX_MTB_QUEUED_STALENESS_MS,
  MAX_MTB_SWEEP_ATTEMPTS,
  MAX_MTB_SWEEP_GRACE_MS,
  STALE_MOLECULAR_TUMOR_BOARD_TASK_ERROR,
  sweepStuckMolecularTumorBoardTasks,
} from "./sweeper";
import type { MolecularTumorBoardQueueMessage } from "./types";

const MOLECULAR_TUMOR_BOARD_QUEUE_NAME = "polaris-molecular-tumor-board";
const MOLECULAR_TUMOR_BOARD_TASK_TYPE = "molecular_tumor_board";
const MOLECULAR_TUMOR_BOARD_MODEL = "gemini-3.5-flash" as const;
const GOOGLE_SEARCH_TOOL = { googleSearch: {} } as const;
const PROMPT_VERSION = 5;
const LEGACY_PROMPT_VERSION = 4;
const MAX_QUEUE_ATTEMPTS = 5;
const RETRY_DELAY_SECONDS = 60;
const DEFAULT_MAX_PROCESSING_SECONDS = 45 * 60;
const DEFAULT_MAX_TOTAL_SECONDS = 6 * 60 * 60;
const MTB_PROMPT_V5_FLAG = "MTB_PROMPT_V5";
const MTB_TWO_PASS_EXTRACTION_FLAG = "MTB_TWO_PASS_EXTRACTION";

type MolecularTumorBoardPromptV5Headings = {
  patientBottomLine: string;
  caseFacts: string;
  keyTakeaways: string;
  variantInterpretation: string;
  pathway: string;
  treatment: string;
  immunotherapy: string;
  cellTherapy: string;
  hereditary: string;
  trials: string;
  nextSteps: string;
  uncertainty: string;
  references: string;
};

const ENGLISH_MTB_PROMPT_V5_HEADINGS: MolecularTumorBoardPromptV5Headings = {
  patientBottomLine: "Patient-Friendly Bottom Line",
  caseFacts: "What We Read In Your Reports (Facts Only)",
  keyTakeaways: "Key Takeaways (What matters most right now)",
  variantInterpretation: "Variant-by-Variant Interpretation (Per Alteration)",
  pathway: "Pathways and Tumor Biology (How these changes may work together)",
  treatment: "Treatment Implications",
  immunotherapy: "Immunotherapy Assessment",
  cellTherapy: "Cell Therapy Assessment",
  hereditary: "Hereditary / Germline Considerations",
  trials: "Clinical Trials",
  nextSteps: "Suggested Next Steps + Questions for Your Care Team",
  uncertainty: "Missing Data / Uncertainty",
  references: "References",
};

type ReportSectionRequirement = {
  key: string;
  heading: string;
  matchers: string[];
  minWords: number;
};

type MolecularTumorBoardQualityProfile = {
  minWords: number;
  minInlineCitations: number;
  minReferences: number;
  requiredSections: ReportSectionRequirement[];
};

const MTB_QUALITY_PROFILE_V5: MolecularTumorBoardQualityProfile = {
  minWords: 700,
  minInlineCitations: 8,
  minReferences: 6,
  requiredSections: [
    {
      key: "patient-bottom-line",
      heading: "Patient-Friendly Bottom Line",
      matchers: ["patient friendly bottom line"],
      minWords: 30,
    },
    {
      key: "case-facts",
      heading: "What We Read In Your Reports (Facts Only)",
      matchers: ["what we read in your reports", "facts only"],
      minWords: 25,
    },
    {
      key: "takeaways",
      heading: "Key Takeaways (What matters most right now)",
      matchers: ["key takeaways", "what matters most right now"],
      minWords: 45,
    },
    {
      key: "variant-interpretation",
      heading: "Variant-by-Variant Interpretation (Per Alteration)",
      matchers: ["variant by variant interpretation", "per alteration"],
      minWords: 90,
    },
    {
      key: "pathways",
      heading: "Pathways and Tumor Biology",
      matchers: ["pathways and tumor biology"],
      minWords: 70,
    },
    {
      key: "treatment",
      heading: "Treatment Implications",
      matchers: ["treatment implications"],
      minWords: 90,
    },
    {
      key: "immunotherapy",
      heading: "Immunotherapy Assessment",
      matchers: ["immunotherapy assessment"],
      minWords: 55,
    },
    {
      key: "cell-therapy",
      heading: "Cell Therapy Assessment",
      matchers: ["cell therapy assessment"],
      minWords: 45,
    },
    {
      key: "hereditary",
      heading: "Hereditary / Germline Considerations",
      matchers: ["hereditary", "germline considerations"],
      minWords: 45,
    },
    {
      key: "trials",
      heading: "Clinical Trials",
      matchers: ["clinical trials"],
      minWords: 70,
    },
    {
      key: "next-steps",
      heading: "Suggested Next Steps + Questions for Your Care Team",
      matchers: ["suggested next steps", "questions for your care team"],
      minWords: 55,
    },
    {
      key: "uncertainty",
      heading: "Missing Data / Uncertainty",
      matchers: ["missing data", "uncertainty"],
      minWords: 45,
    },
    {
      key: "references",
      heading: "References",
      matchers: ["references"],
      minWords: 0,
    },
  ],
};

const MTB_QUALITY_PROFILE_V4: MolecularTumorBoardQualityProfile = {
  minWords: 450,
  minInlineCitations: 5,
  minReferences: 4,
  requiredSections: [
    {
      key: "executive",
      heading: "Executive Clinical Summary",
      matchers: ["executive clinical summary", "executive summary"],
      minWords: 70,
    },
    {
      key: "variants",
      heading: "Variant Analysis & Biological Significance",
      matchers: ["variant analysis", "biological significance"],
      minWords: 90,
    },
    {
      key: "pathway",
      heading: "Pathway Analysis",
      matchers: ["pathway analysis", "pathway"],
      minWords: 70,
    },
    {
      key: "therapeutic",
      heading: "Therapeutic Implications",
      matchers: ["therapeutic implications", "treatment implications"],
      minWords: 85,
    },
    {
      key: "immunotherapy",
      heading: "Immunotherapy Assessment",
      matchers: ["immunotherapy assessment", "immunotherapy"],
      minWords: 50,
    },
    {
      key: "cell-therapy",
      heading: "Cell Therapy Assessment",
      matchers: ["cell therapy assessment", "cell therapy"],
      minWords: 40,
    },
    {
      key: "hereditary",
      heading: "Hereditary Cancer Risk",
      matchers: ["hereditary cancer risk", "hereditary", "germline"],
      minWords: 40,
    },
    {
      key: "references",
      heading: "References",
      matchers: ["references"],
      minWords: 0,
    },
  ],
};

type ReportSectionDepthIssue = {
  key: string;
  heading: string;
  minWords: number;
  actualWords: number;
};

type ReportSectionCoverage = {
  matched: number;
  required: number;
  missingKeys: string[];
  missingHeadings: string[];
  underDepthKeys: string[];
  underDepthHeadings: string[];
  underDepthDetails: ReportSectionDepthIssue[];
};

type MolecularTumorBoardQualityAssessment = {
  isValid: boolean;
  wordCount: number;
  inlineCitationCount: number;
  referenceCount: number;
  sectionCoverage: ReportSectionCoverage;
};

type MolecularTumorBoardQualityResolution = {
  reportMarkdown: string;
  quality: MolecularTumorBoardQualityAssessment;
  retryUsed: boolean;
  selectedAttempt: "initial" | "regenerated";
};

type MolecularTumorBoardTaskWriteGuard = {
  expectedAttempts: number;
  expectedTraceId: string;
};

type MolecularTumorBoardStructuredExtraction = {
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

type MolecularTumorBoardExtractionOutcome = {
  attempted: boolean;
  succeeded: boolean;
  extraction: MolecularTumorBoardStructuredExtraction | null;
  parserError: string | null;
};

export type MolecularTumorBoardWorkerEnv = Env & {
  GEMINI_API_KEY?: string;
  MTB_MAX_PROCESSING_SECONDS?: string;
  MTB_MAX_TOTAL_SECONDS?: string;
  MTB_PROMPT_V5?: string;
  MTB_TWO_PASS_EXTRACTION?: string;
  LLM_JOB_RUNTIME_V2_MTB?: string;
};

function createGeminiClient(env: MolecularTumorBoardWorkerEnv): {
  google: GoogleGenAI;
} {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured for molecular tumor board worker",
    );
  }
  const google = new GoogleGenAI({ apiKey });
  return { google };
}

function getResponseText(response: GenerateContentResponse): string | null {
  try {
    return response.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
  } catch {
    return null;
  }
}

function resolveTumorBoardModel(agent: unknown): string {
  if (typeof agent === "string" && agent.startsWith("gemini-")) {
    return agent;
  }
  return MOLECULAR_TUMOR_BOARD_MODEL;
}

async function generateMolecularTumorBoardReport(
  client: { google: GoogleGenAI },
  input: { prompt: string; model: string },
): Promise<string> {
  const tools: ToolListUnion = [GOOGLE_SEARCH_TOOL];

  let response: GenerateContentResponse;
  try {
    response = await client.google.models.generateContent({
      model: input.model,
      contents: [{ role: "user", parts: [{ text: input.prompt }] }],
      config: {
        maxOutputTokens: 65536,
        tools,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MEDIUM,
        },
      },
    });
  } catch (error) {
    if (error instanceof HttpError) {
      throw new HttpError(
        error.status,
        `Gemini failed to generate molecular tumor board report (status ${error.status}): ${error.message}`,
        { cause: error },
      );
    }
    if (error instanceof ApiError) {
      throw new HttpError(
        error.status,
        `Gemini failed to generate molecular tumor board report (status ${error.status}): ${error.message}`,
        { cause: error },
      );
    }
    const message = error instanceof Error ? error.message : "Unknown error";
    throw new Error(
      `Gemini failed to generate molecular tumor board report: ${message}`,
      { cause: error },
    );
  }

  const firstCandidate = response.candidates?.[0];
  if (firstCandidate?.finishReason === "MAX_TOKENS") {
    console.warn("Gemini molecular tumor board report truncated (MAX_TOKENS)");
  }

  const text = getResponseText(response);
  if (text) {
    return text.trim();
  }

  throw new Error("Gemini did not return a molecular tumor board report");
}

function normalizeHeadingForMatch(value: string): string {
  return value
    .toLowerCase()
    .replaceAll(/[\\*_`~]/g, "")
    .replace(/^[\s\d.)-]+/, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseMarkdownSectionNumber(heading: string): number | null {
  const match = /^\s*(\d+)\s*[.)-]\s*/.exec(heading);
  if (!match) return null;
  const parsed = Number.parseInt(match[1] ?? "", 10);
  return Number.isFinite(parsed) ? parsed : null;
}

type ParsedMarkdownSection = {
  heading: string;
  normalizedHeading: string;
  markdown: string;
  wordCount: number;
};

function resolvePrimaryHeadingLevel(markdown: string): number | null {
  for (const level of [2, 3, 4, 5, 6]) {
    const headingPrefix = "#".repeat(level);
    const headingRegex = new RegExp(`^\\s*${headingPrefix}(?!#)\\s+`, "m");
    if (headingRegex.test(markdown)) {
      return level;
    }
  }

  return null;
}

function extractMarkdownSections(markdown: string): ParsedMarkdownSection[] {
  const headingLevel = resolvePrimaryHeadingLevel(markdown);
  if (!headingLevel) return [];

  const headingPrefix = "#".repeat(headingLevel);
  const headingRegex = new RegExp(`^\\s*${headingPrefix}(?!#)\\s+(.+)$`, "u");
  const lines = markdown.split(/\r?\n/);

  const sections: Array<{ heading: string; lines: string[] }> = [];
  let current: { heading: string; lines: string[] } | null = null;

  for (const line of lines) {
    const match = headingRegex.exec(line);
    if (match) {
      if (current) sections.push(current);
      current = { heading: match[1]?.trim() ?? "", lines: [] };
      continue;
    }

    if (current) {
      current.lines.push(line);
    }
  }

  if (current) sections.push(current);

  return sections
    .map((section) => {
      const sectionMarkdown = section.lines.join("\n").trim();
      return {
        heading: section.heading,
        normalizedHeading: normalizeHeadingForMatch(section.heading),
        markdown: sectionMarkdown,
        wordCount: countWords(sectionMarkdown),
      } satisfies ParsedMarkdownSection;
    })
    .filter((section) => section.heading.length > 0);
}

function countWords(markdown: string): number {
  const words = markdown.match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.length;
}

function countInlineCitations(markdown: string): number {
  const citationRegex = /\[(\d+(?:\s*,\s*\d+)*)\]/g;
  const seen = new Set<number>();

  for (const match of markdown.matchAll(citationRegex)) {
    const ids = (match[1] ?? "")
      .split(",")
      .map((value) => Number.parseInt(value.trim(), 10))
      .filter((value) => Number.isFinite(value));
    for (const id of ids) {
      seen.add(id);
    }
  }

  return seen.size;
}

function countReferences(markdown: string): number {
  const sections = extractMarkdownSections(markdown);
  if (sections.length === 0) return 0;

  const sectionNumbers = sections
    .map((section) => parseMarkdownSectionNumber(section.heading))
    .filter((sectionNumber): sectionNumber is number => sectionNumber != null);
  const maxSectionNumber =
    sectionNumbers.length > 0 ? Math.max(...sectionNumbers) : 0;
  const expectedReferenceSectionNumber =
    maxSectionNumber >= 13 ? 13 : maxSectionNumber >= 8 ? 8 : null;

  const referenceSection = sections.find((section) => {
    const sectionNumber = parseMarkdownSectionNumber(section.heading);
    const hasReferenceHeading = [
      "references",
      "reference",
      "citations",
      "sources",
      "参考文献",
      "參考文獻",
    ].some((matcher) => section.normalizedHeading.includes(matcher));

    return (
      hasReferenceHeading ||
      (expectedReferenceSectionNumber != null &&
        sectionNumber === expectedReferenceSectionNumber)
    );
  });
  if (!referenceSection) return 0;

  const referenceMatches =
    referenceSection.markdown.match(/^\s*\d+\s*[.)-]\s*\S.*$/gm) ?? [];
  return referenceMatches.length;
}

function resolveQualityProfile(
  promptVersion: number,
): MolecularTumorBoardQualityProfile {
  return promptVersion >= PROMPT_VERSION
    ? MTB_QUALITY_PROFILE_V5
    : MTB_QUALITY_PROFILE_V4;
}

function assessMolecularTumorBoardReportQuality(input: {
  reportMarkdown: string;
  promptVersion: number;
}): MolecularTumorBoardQualityAssessment {
  const qualityProfile = resolveQualityProfile(input.promptVersion);
  const sections = extractMarkdownSections(input.reportMarkdown);
  const matchedIndexes = new Set<number>();
  const missingKeys: string[] = [];
  const missingHeadings: string[] = [];
  const underDepthKeys: string[] = [];
  const underDepthHeadings: string[] = [];
  const underDepthDetails: ReportSectionDepthIssue[] = [];

  for (const [
    requiredIndex,
    section,
  ] of qualityProfile.requiredSections.entries()) {
    const requiredSectionNumber = requiredIndex + 1;
    const matchedIndex = sections.findIndex((candidate, index) => {
      if (matchedIndexes.has(index)) return false;

      const candidateSectionNumber = parseMarkdownSectionNumber(
        candidate.heading,
      );
      if (candidateSectionNumber === requiredSectionNumber) {
        return true;
      }

      return section.matchers.some((matcher) =>
        candidate.normalizedHeading.includes(matcher),
      );
    });

    if (matchedIndex === -1) {
      missingKeys.push(section.key);
      missingHeadings.push(section.heading);
      continue;
    }

    matchedIndexes.add(matchedIndex);

    const matchedSection = sections[matchedIndex];
    if (!matchedSection) continue;

    if (section.minWords > 0 && matchedSection.wordCount < section.minWords) {
      underDepthKeys.push(section.key);
      underDepthHeadings.push(section.heading);
      underDepthDetails.push({
        key: section.key,
        heading: section.heading,
        minWords: section.minWords,
        actualWords: matchedSection.wordCount,
      });
    }
  }

  const sectionCoverage: ReportSectionCoverage = {
    matched: qualityProfile.requiredSections.length - missingHeadings.length,
    required: qualityProfile.requiredSections.length,
    missingKeys,
    missingHeadings,
    underDepthKeys,
    underDepthHeadings,
    underDepthDetails,
  };

  const wordCount = countWords(input.reportMarkdown);
  const inlineCitationCount = countInlineCitations(input.reportMarkdown);
  const referenceCount = countReferences(input.reportMarkdown);

  const isValid =
    missingHeadings.length === 0 &&
    underDepthDetails.length === 0 &&
    wordCount >= qualityProfile.minWords &&
    inlineCitationCount >= qualityProfile.minInlineCitations &&
    referenceCount >= qualityProfile.minReferences;

  return {
    isValid,
    wordCount,
    inlineCitationCount,
    referenceCount,
    sectionCoverage,
  };
}

function calculateMolecularTumorBoardQualityScore(
  quality: MolecularTumorBoardQualityAssessment,
): number {
  return (
    quality.sectionCoverage.matched * 1_000 +
    quality.referenceCount * 100 +
    quality.inlineCitationCount * 50 +
    Math.min(quality.wordCount, 3_000) -
    quality.sectionCoverage.underDepthDetails.length * 200
  );
}

function buildQualityCorrectionPrompt(input: {
  language: LanguageCode;
  originalPrompt: string;
  currentReport: string;
  quality: MolecularTumorBoardQualityAssessment;
  promptVersion: number;
}): string {
  const quality = input.quality;
  const languageName = getLanguageName(input.language);
  const qualityProfile = resolveQualityProfile(input.promptVersion);

  return [
    "Your previous molecular tumor board report failed quality checks.",
    "Regenerate the full report and satisfy every requirement below.",
    "",
    "QUALITY FEEDBACK:",
    `- Word count: ${quality.wordCount} (required >= ${qualityProfile.minWords})`,
    `- Inline citation count: ${quality.inlineCitationCount} (required >= ${qualityProfile.minInlineCitations})`,
    `- Reference count: ${quality.referenceCount} (required >= ${qualityProfile.minReferences})`,
    quality.sectionCoverage.missingHeadings.length > 0
      ? `- Missing required sections: ${quality.sectionCoverage.missingHeadings.join("; ")}`
      : "- Missing required sections: none",
    quality.sectionCoverage.underDepthDetails.length > 0
      ? `- Under-depth sections: ${quality.sectionCoverage.underDepthDetails
          .map(
            (section) =>
              `${section.heading} (${section.actualWords}/${section.minWords} words)`,
          )
          .join("; ")}`
      : "- Under-depth sections: none",
    "",
    "REWRITE RULES:",
    "- Keep all section headings exactly as specified in the original prompt.",
    `- Keep report body language in ${languageName}.`,
    "- Keep gene symbols, HGVS, drug names, and trial IDs in English.",
    "- Cite key therapeutic/guideline claims with inline [n] citations.",
    "- End with the numbered references section from the original prompt, with direct URLs.",
    "- Do NOT add any preface. Output markdown report only.",
    "",
    "ORIGINAL INSTRUCTIONS AND SOURCE MATERIAL:",
    input.originalPrompt,
    "",
    "PREVIOUS INCOMPLETE REPORT:",
    input.currentReport,
  ].join("\n");
}

function recordReportQualityMetrics(
  metrics: MetricsDispatcher,
  input: {
    taskId: string;
    requestId: string;
    stage: "initial" | "regenerated" | "selected";
    quality: MolecularTumorBoardQualityAssessment;
    retryUsed: boolean;
  },
) {
  metrics.record("report.quality", {
    dims: {
      worker: "molecular-tumor-board",
      stage: input.stage,
      retryUsed: input.retryUsed ? "yes" : "no",
      valid: input.quality.isValid ? "yes" : "no",
    },
    values: {
      sectionCoverage: input.quality.sectionCoverage.matched,
      requiredSections: input.quality.sectionCoverage.required,
      missingSections: input.quality.sectionCoverage.missingHeadings.length,
      underDepthSections:
        input.quality.sectionCoverage.underDepthDetails.length,
      inlineCitationCount: input.quality.inlineCitationCount,
      referenceCount: input.quality.referenceCount,
      wordCount: input.quality.wordCount,
    },
    traceId: input.taskId,
    requestId: input.requestId,
  });
}

async function ensureMolecularTumorBoardReportQuality(
  client: { google: GoogleGenAI },
  input: {
    taskId: string;
    model: string;
    language: LanguageCode;
    promptVersion: number;
    originalPrompt: string;
    initialReport: string;
    logger: WorkerContext<MolecularTumorBoardWorkerEnv>["logger"];
    metrics: MetricsDispatcher;
    requestId: string;
  },
): Promise<MolecularTumorBoardQualityResolution> {
  const initialQuality = assessMolecularTumorBoardReportQuality({
    reportMarkdown: input.initialReport,
    promptVersion: input.promptVersion,
  });

  recordReportQualityMetrics(input.metrics, {
    taskId: input.taskId,
    requestId: input.requestId,
    stage: "initial",
    quality: initialQuality,
    retryUsed: false,
  });

  if (initialQuality.isValid) {
    return {
      reportMarkdown: input.initialReport,
      quality: initialQuality,
      retryUsed: false,
      selectedAttempt: "initial",
    };
  }

  input.logger.warn(
    "Molecular tumor board report failed quality checks; retrying once",
    {
      missingSections: initialQuality.sectionCoverage.missingHeadings,
      underDepthSections: initialQuality.sectionCoverage.underDepthDetails,
      wordCount: initialQuality.wordCount,
      inlineCitationCount: initialQuality.inlineCitationCount,
      referenceCount: initialQuality.referenceCount,
    },
  );

  try {
    const correctionPrompt = buildQualityCorrectionPrompt({
      language: input.language,
      promptVersion: input.promptVersion,
      originalPrompt: input.originalPrompt,
      currentReport: input.initialReport,
      quality: initialQuality,
    });

    const regeneratedReport = await generateMolecularTumorBoardReport(client, {
      prompt: correctionPrompt,
      model: input.model,
    });

    const regeneratedQuality = assessMolecularTumorBoardReportQuality({
      reportMarkdown: regeneratedReport,
      promptVersion: input.promptVersion,
    });

    recordReportQualityMetrics(input.metrics, {
      taskId: input.taskId,
      requestId: input.requestId,
      stage: "regenerated",
      quality: regeneratedQuality,
      retryUsed: true,
    });

    const selectRegenerated =
      calculateMolecularTumorBoardQualityScore(regeneratedQuality) >=
      calculateMolecularTumorBoardQualityScore(initialQuality);

    const selectedReport = selectRegenerated
      ? regeneratedReport
      : input.initialReport;
    const selectedQuality = selectRegenerated
      ? regeneratedQuality
      : initialQuality;

    recordReportQualityMetrics(input.metrics, {
      taskId: input.taskId,
      requestId: input.requestId,
      stage: "selected",
      quality: selectedQuality,
      retryUsed: true,
    });

    if (!selectedQuality.isValid) {
      input.logger.warn(
        "Molecular tumor board report remains below quality target",
        {
          selectedAttempt: selectRegenerated ? "regenerated" : "initial",
          missingSections: selectedQuality.sectionCoverage.missingHeadings,
          underDepthSections: selectedQuality.sectionCoverage.underDepthDetails,
          wordCount: selectedQuality.wordCount,
          inlineCitationCount: selectedQuality.inlineCitationCount,
          referenceCount: selectedQuality.referenceCount,
        },
      );
    }

    return {
      reportMarkdown: selectedReport,
      quality: selectedQuality,
      retryUsed: true,
      selectedAttempt: selectRegenerated ? "regenerated" : "initial",
    };
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    input.logger.warn(
      "Molecular tumor board quality regeneration failed; keeping initial report",
      {
        error: failure.message,
      },
    );

    input.metrics.record("report.quality.retry_failed", {
      dims: {
        worker: "molecular-tumor-board",
      },
      traceId: input.taskId,
      requestId: input.requestId,
      error: failure.message,
    });

    recordReportQualityMetrics(input.metrics, {
      taskId: input.taskId,
      requestId: input.requestId,
      stage: "selected",
      quality: initialQuality,
      retryUsed: true,
    });

    return {
      reportMarkdown: input.initialReport,
      quality: initialQuality,
      retryUsed: true,
      selectedAttempt: "initial",
    };
  }
}

async function applyLanguageGuardrail(
  client: { google: GoogleGenAI },
  input: { taskId: string; expectedLanguage: LanguageCode },
  report: string,
  logger: WorkerContext<MolecularTumorBoardWorkerEnv>["logger"],
  metrics: MetricsDispatcher,
  requestId: string,
): Promise<string> {
  const decision = shouldApplyLanguageGuardrail(report, input.expectedLanguage);
  if (!decision.apply) {
    return report;
  }

  logger.warn("Molecular tumor board report language mismatch detected", {
    expectedLanguage: input.expectedLanguage,
    reason: decision.reason,
  });

  metrics.record("language.guardrail.triggered", {
    dims: {
      worker: "molecular-tumor-board",
      artifact: "report",
      expectedLanguage: input.expectedLanguage,
      reason: decision.reason,
      action: "translate",
    },
    traceId: input.taskId,
    requestId,
  });

  const translationStartedAt = Date.now();
  try {
    const translated = await translateMarkdownReport(
      client,
      report,
      input.expectedLanguage,
    );
    metrics.record("language.guardrail.corrected", {
      dims: {
        worker: "molecular-tumor-board",
        artifact: "report",
        expectedLanguage: input.expectedLanguage,
        action: "translate",
      },
      values: {
        durationMs: Date.now() - translationStartedAt,
      },
      traceId: input.taskId,
      requestId,
    });
    return translated;
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    logger.warn("Molecular tumor board language guardrail translation failed", {
      expectedLanguage: input.expectedLanguage,
      error: failure.message,
    });
    metrics.record("language.guardrail.failed", {
      dims: {
        worker: "molecular-tumor-board",
        artifact: "report",
        expectedLanguage: input.expectedLanguage,
        action: "translate",
      },
      traceId: input.taskId,
      requestId,
      error: failure.message,
    });
    return report;
  }
}

async function translateMarkdownReport(
  client: { google: GoogleGenAI },
  report: string,
  language: LanguageCode,
): Promise<string> {
  const languageName = getLanguageName(language);
  const prompt = [
    `Translate the following Markdown report to ${languageName}.`,
    "",
    "Rules:",
    "- Preserve Markdown structure and formatting.",
    "- Translate Markdown headings into the target language while preserving heading levels and numbering.",
    "- Do NOT use tables.",
    "- Preserve inline citation markers exactly (e.g., [1], [2, 3]).",
    "- Preserve reference numbering and URLs exactly as written.",
    "- Keep medical terminology (drug names, gene symbols, variants, biomarkers, trial identifiers) in English.",
    "- Output ONLY the translated Markdown. Do not add commentary.",
    "",
    "Report:",
    report,
  ].join("\n");

  const response = await client.google.models.generateContent({
    model: "gemini-3.5-flash",
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      maxOutputTokens: 65536,
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.MEDIUM,
      },
    },
  });

  const text = getResponseText(response);
  if (text) {
    return text.trim();
  }

  throw new Error("Gemini did not return translated content");
}

// ---------------------------------------------------------------------------
// Worker Logic
// ---------------------------------------------------------------------------

export default {
  async fetch(request: Request, _env: MolecularTumorBoardWorkerEnv) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return jsonResponse({ status: "ok" as const });
    }
    return new Response("Not found", { status: 404 });
  },

  async queue(
    batch: MessageBatch<unknown>,
    env: MolecularTumorBoardWorkerEnv,
    execution: ExecutionContext,
  ) {
    const context = createWorkerContext(
      "molecular-tumor-board-worker",
      new Request("https://queue.internal"),
      env,
      execution,
    );
    const metrics = createMetricsDispatcher({
      dataset: context.bindings.metrics,
      scope: "molecular-tumor-board",
      logger: context.logger.child({ channel: "queue" }),
    });
    const db = getWorkerDb(env);
    const runtimeV2Enabled = isMtbRuntimeV2Enabled(env);
    const maxProcessingSeconds =
      parsePositiveInt(env.MTB_MAX_PROCESSING_SECONDS) ??
      DEFAULT_MAX_PROCESSING_SECONDS;
    const leaseMs = maxProcessingSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS;

    for (const msg of batch.messages) {
      let payload: MolecularTumorBoardQueueMessage;
      let canonicalGuard: {
        jobId: string;
        attempt: number;
        traceId: string;
      } | null = null;
      const startedAt = Date.now();

      if (runtimeV2Enabled) {
        try {
          const canonicalMessage = assertLlmJobQueueMessage(msg.body);
          if (canonicalMessage.worker !== "molecular-tumor-board") {
            msg.ack();
            context.logger.warn("Skipping non-MTB canonical queue message", {
              messageId: msg.id,
              worker: canonicalMessage.worker,
              jobId: canonicalMessage.jobId,
            });
            continue;
          }

          const claimed = await claimLlmJob(
            db,
            {
              jobId: canonicalMessage.jobId,
              worker: "molecular-tumor-board",
              traceId: canonicalMessage.traceId,
              leaseMs,
              nowMs: Date.now(),
            },
            {
              metrics,
              logger: context.logger,
              requestId: context.requestId,
              traceId: canonicalMessage.traceId,
            },
          );

          if (!claimed || !claimed.job.traceId) {
            metrics.record("llm_job.stale_write_skipped", {
              dims: {
                worker: "molecular-tumor-board",
                jobType: canonicalMessage.jobType,
                phase: canonicalMessage.phase,
                status: "claim_conflict",
              },
              values: { count: 1 },
              traceId: canonicalMessage.traceId,
              requestId: context.requestId,
            });
            msg.ack();
            context.logger.info(
              "Skipping stale canonical MTB queue message (claim did not acquire row)",
              {
                messageId: msg.id,
                jobId: canonicalMessage.jobId,
              },
            );
            continue;
          }

          payload = hydrateMtbMessageFromCanonicalJob(claimed.job);
          canonicalGuard = {
            jobId: claimed.job.id,
            attempt: claimed.job.attempt,
            traceId: claimed.job.traceId,
          };
        } catch {
          try {
            payload = parseMtbQueueMessage(msg.body);
          } catch (error) {
            msg.ack();
            context.logger.error("Invalid MTB queue message", {
              messageId: msg.id,
              error: error instanceof Error ? error.message : String(error),
            });
            continue;
          }
        }
      } else {
        try {
          payload = parseMtbQueueMessage(msg.body);
        } catch (error) {
          msg.ack();
          context.logger.error("Invalid MTB queue message", {
            messageId: msg.id,
            error: error instanceof Error ? error.message : String(error),
          });
          continue;
        }
      }

      try {
        await processTask(
          context,
          payload,
          metrics,
          canonicalGuard?.attempt ?? msg.attempts,
        );

        if (canonicalGuard) {
          const completed = await completeLlmJob(
            db,
            {
              jobId: canonicalGuard.jobId,
              attempt: canonicalGuard.attempt,
              traceId: canonicalGuard.traceId,
            },
            {
              metrics,
              logger: context.logger,
              requestId: context.requestId,
              traceId: payload.taskId,
            },
          );
          if (!completed) {
            context.logger.warn(
              "Skipping stale canonical completion write for MTB job",
              {
                taskId: payload.taskId,
                jobId: canonicalGuard.jobId,
                attempt: canonicalGuard.attempt,
              },
            );
          }
        }

        msg.ack();
        metrics.queueJob({
          queue: MOLECULAR_TUMOR_BOARD_QUEUE_NAME,
          jobType: "molecular-tumor-board",
          status: "succeeded",
          durationMs: Date.now() - startedAt,
          attempts: msg.attempts,
          traceId: payload.taskId,
          requestId: context.requestId,
        });
      } catch (error) {
        const failure =
          error instanceof Error ? error : new Error(String(error));
        const retryable =
          isRetryableMolecularTumorBoardError(failure) &&
          msg.attempts < MAX_QUEUE_ATTEMPTS;
        const taskWriteGuard = readTaskWriteGuard(failure);
        context.logger.error("Molecular Tumor Board task failed", {
          taskId: payload.taskId,
          patientId: payload.patientId,
          error: failure.message,
          stack: failure.stack,
        });
        metrics.queueJob({
          queue: MOLECULAR_TUMOR_BOARD_QUEUE_NAME,
          jobType: "molecular-tumor-board",
          status: "failed",
          durationMs: Date.now() - startedAt,
          attempts: msg.attempts,
          traceId: payload.taskId,
          requestId: context.requestId,
          error: failure.message,
        });

        if (canonicalGuard) {
          if (retryable) {
            const availableAt = new Date(
              Date.now() + RETRY_DELAY_SECONDS * 1000,
            );
            const rescheduled = await rescheduleLlmJob(
              db,
              {
                jobId: canonicalGuard.jobId,
                attempt: canonicalGuard.attempt,
                traceId: canonicalGuard.traceId,
                availableAt,
                error: failure.message,
              },
              {
                metrics,
                logger: context.logger,
                requestId: context.requestId,
                traceId: payload.taskId,
              },
            );

            if (rescheduled) {
              const now = new Date();
              const retriedTask = await db
                .update(aiTasks)
                .set({
                  status: "queued",
                  lastError: null,
                  startedAt: null,
                  updatedAt: now,
                })
                .where(
                  buildMolecularTumorBoardTaskWhere({
                    taskId: payload.taskId,
                    patientId: payload.patientId,
                    statuses: ["queued", "processing"],
                    guard: taskWriteGuard,
                  }),
                )
                .returning({ id: aiTasks.id });
              if (retriedTask.length > 0) {
                await db
                  .update(molecularTumorBoardReports)
                  .set({
                    status: "queued",
                    lastError: null,
                    startedAt: null,
                    updatedAt: now,
                  })
                  .where(
                    and(
                      eq(molecularTumorBoardReports.id, payload.taskId),
                      eq(
                        molecularTumorBoardReports.patientId,
                        payload.patientId,
                      ),
                      inArray(molecularTumorBoardReports.status, [
                        "queued",
                        "processing",
                      ]),
                    ),
                  );
              }
            }

            msg.retry({ delaySeconds: RETRY_DELAY_SECONDS });
            context.logger.warn(
              "Retrying Molecular Tumor Board task after failure",
              {
                taskId: payload.taskId,
                patientId: payload.patientId,
                attempts: msg.attempts,
                retryDelaySeconds: RETRY_DELAY_SECONDS,
              },
            );
            continue;
          }

          const failedCanonical = await failLlmJob(
            db,
            {
              jobId: canonicalGuard.jobId,
              attempt: canonicalGuard.attempt,
              traceId: canonicalGuard.traceId,
              error: failure.message,
            },
            {
              metrics,
              logger: context.logger,
              requestId: context.requestId,
              traceId: payload.taskId,
            },
          );
          const markedFailed = await markMolecularTumorBoardFailure(db, {
            taskId: payload.taskId,
            patientId: payload.patientId,
            error: failure.message,
            expectedAttempts: taskWriteGuard?.expectedAttempts,
            expectedTraceId: taskWriteGuard?.expectedTraceId,
          });
          if (!failedCanonical) {
            context.logger.warn(
              "Skipping stale canonical failure write for MTB job",
              {
                taskId: payload.taskId,
                jobId: canonicalGuard.jobId,
                attempt: canonicalGuard.attempt,
              },
            );
          }
          if (!markedFailed && taskWriteGuard) {
            context.logger.warn(
              "Skipping stale failure write for reclaimed MTB attempt",
              {
                taskId: payload.taskId,
                patientId: payload.patientId,
                attempts: msg.attempts,
              },
            );
          }
          msg.ack();
          continue;
        }

        if (retryable) {
          const now = new Date();
          const retriedTask = await db
            .update(aiTasks)
            .set({
              status: "queued",
              lastError: null,
              startedAt: null,
              updatedAt: now,
            })
            .where(
              buildMolecularTumorBoardTaskWhere({
                taskId: payload.taskId,
                patientId: payload.patientId,
                statuses: ["queued", "processing"],
                guard: taskWriteGuard,
              }),
            )
            .returning({ id: aiTasks.id });
          if (retriedTask.length === 0) {
            msg.ack();
            context.logger.warn(
              "Skipping retry reset for stale reclaimed MTB attempt",
              {
                taskId: payload.taskId,
                patientId: payload.patientId,
                attempts: msg.attempts,
              },
            );
            continue;
          }
          await db
            .update(molecularTumorBoardReports)
            .set({
              status: "queued",
              lastError: null,
              startedAt: null,
              updatedAt: now,
            })
            .where(
              and(
                eq(molecularTumorBoardReports.id, payload.taskId),
                eq(molecularTumorBoardReports.patientId, payload.patientId),
                inArray(molecularTumorBoardReports.status, [
                  "queued",
                  "processing",
                ]),
              ),
            );
          msg.retry({ delaySeconds: RETRY_DELAY_SECONDS });
          context.logger.warn(
            "Retrying Molecular Tumor Board task after failure",
            {
              taskId: payload.taskId,
              patientId: payload.patientId,
              attempts: msg.attempts,
              retryDelaySeconds: RETRY_DELAY_SECONDS,
            },
          );
          continue;
        }
        const markedFailed = await markMolecularTumorBoardFailure(db, {
          taskId: payload.taskId,
          patientId: payload.patientId,
          error: failure.message,
          expectedAttempts: taskWriteGuard?.expectedAttempts,
          expectedTraceId: taskWriteGuard?.expectedTraceId,
        });
        if (!markedFailed && taskWriteGuard) {
          context.logger.warn(
            "Skipping stale failure write for reclaimed MTB attempt",
            {
              taskId: payload.taskId,
              patientId: payload.patientId,
              attempts: msg.attempts,
            },
          );
        }
        msg.ack();
      }
    }
  },

  async scheduled(
    event: ScheduledEvent,
    env: MolecularTumorBoardWorkerEnv,
    execution: ExecutionContext,
  ) {
    await handleScheduled(event, env, execution);
  },
};

async function handleScheduled(
  event: ScheduledEvent,
  env: MolecularTumorBoardWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext(
    "molecular-tumor-board-worker",
    new Request("https://scheduled.internal/molecular-tumor-board"),
    env,
    execution,
  );
  const logger = context.logger.child({
    channel: "scheduled",
    cron: event.cron,
  });
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "molecular-tumor-board",
    logger,
  });
  const startedAt = Date.now();
  const queue = context.env.MOLECULAR_TUMOR_BOARD_QUEUE;
  const runtimeV2Enabled = isMtbRuntimeV2Enabled(context.env);

  if (!queue) {
    const error = new Error(
      "Molecular Tumor Board queue binding missing for scheduled sweep",
    );
    logger.error("MTB stuck-task sweep cannot run without queue binding", {
      error: error.message,
    });
    metrics.record("molecular_tumor_board.stuck_task_sweep", {
      dims: { status: "failed" },
      values: { durationMs: Date.now() - startedAt },
      traceId: context.traceId,
      requestId: context.requestId,
      error: error.message,
    });
    throw error;
  }

  const maxProcessingSeconds =
    parsePositiveInt(context.env.MTB_MAX_PROCESSING_SECONDS) ??
    DEFAULT_MAX_MTB_PROCESSING_SECONDS;
  const maxTotalSeconds =
    parsePositiveInt(context.env.MTB_MAX_TOTAL_SECONDS) ??
    DEFAULT_MAX_MTB_TOTAL_SECONDS;

  try {
    const db = getWorkerDb(context.env);
    const sweep = runtimeV2Enabled
      ? await (async () => {
          const canonicalSweep = await sweepStuckLlmJobs(db, queue, {
            worker: "molecular-tumor-board",
            nowMs: event.scheduledTime,
            maxQueuedStalenessMs: MAX_MTB_QUEUED_STALENESS_MS,
            maxProcessingStalenessMs:
              maxProcessingSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
            maxSweepAttempts: MAX_MTB_SWEEP_ATTEMPTS,
            metrics,
            requestId: context.requestId,
            traceId: context.traceId,
          });
          const legacySweep = await sweepStuckMolecularTumorBoardTasks(
            db,
            queue,
            {
              nowMs: event.scheduledTime,
              maxProcessingStalenessMs:
                maxProcessingSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
              maxTotalStalenessMs:
                maxTotalSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
              skipCanonicalOwned: true,
            },
          );
          return {
            requeued: canonicalSweep.requeued + legacySweep.requeued,
            markedFailed:
              canonicalSweep.markedFailed + legacySweep.markedFailed,
          };
        })()
      : await sweepStuckMolecularTumorBoardTasks(db, queue, {
          nowMs: event.scheduledTime,
          maxProcessingStalenessMs:
            maxProcessingSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
          maxTotalStalenessMs: maxTotalSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
        });

    metrics.record("molecular_tumor_board.stuck_task_sweep", {
      dims: { status: "succeeded" },
      values: {
        durationMs: Date.now() - startedAt,
        requeued: sweep.requeued,
        markedFailed: sweep.markedFailed,
      },
      traceId: context.traceId,
      requestId: context.requestId,
    });

    if (sweep.requeued > 0 || sweep.markedFailed > 0) {
      logger.warn("MTB stuck-task sweep completed with changes", {
        reason: STALE_MOLECULAR_TUMOR_BOARD_TASK_ERROR,
        runtimeV2Enabled,
        requeued: sweep.requeued,
        markedFailed: sweep.markedFailed,
        maxQueuedStalenessMs: MAX_MTB_QUEUED_STALENESS_MS,
        maxProcessingStalenessMs:
          maxProcessingSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
        maxTotalStalenessMs: maxTotalSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
        maxSweepAttempts: MAX_MTB_SWEEP_ATTEMPTS,
      });
      return;
    }

    logger.info("MTB stuck-task sweep completed", {
      runtimeV2Enabled,
      requeued: 0,
      markedFailed: 0,
      maxQueuedStalenessMs: MAX_MTB_QUEUED_STALENESS_MS,
      maxProcessingStalenessMs:
        maxProcessingSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
      maxTotalStalenessMs: maxTotalSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
      maxSweepAttempts: MAX_MTB_SWEEP_ATTEMPTS,
    });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    logger.error("MTB stuck-task sweep failed", {
      error: failure.message,
      stack: failure.stack,
    });
    metrics.record("molecular_tumor_board.stuck_task_sweep", {
      dims: { status: "failed" },
      values: { durationMs: Date.now() - startedAt },
      traceId: context.traceId,
      requestId: context.requestId,
      error: failure.message,
    });
    throw failure;
  }
}

type MolecularTumorBoardPayload = {
  interactionId?: string;
  agent: string;
  promptVersion: number;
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
};

function isMtbRuntimeV2Enabled(env: MolecularTumorBoardWorkerEnv): boolean {
  return isLlmJobRuntimeV2MtbEnabled(env);
}

function parseCanonicalMtbPayload(payload: string | null): {
  language?: string;
} {
  if (!payload) {
    return {};
  }

  const parsed = safeParseJson<Record<string, unknown>>(payload);
  if (!parsed) {
    return {};
  }

  return {
    language: typeof parsed.language === "string" ? parsed.language : undefined,
  };
}

function hydrateMtbMessageFromCanonicalJob(job: {
  id: string;
  patientId: string;
  payload: string | null;
}): MolecularTumorBoardQueueMessage {
  const canonicalPayload = parseCanonicalMtbPayload(job.payload);
  return {
    taskId: job.id,
    patientId: job.patientId,
    language: canonicalPayload.language,
    action: "start",
  };
}

function parseMtbQueueMessage(body: unknown): MolecularTumorBoardQueueMessage {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Molecular tumor board queue payload must be an object");
  }

  const record = body as Record<string, unknown>;
  const taskId =
    typeof record.taskId === "string" && record.taskId.length > 0
      ? record.taskId
      : null;
  const patientId =
    typeof record.patientId === "string" && record.patientId.length > 0
      ? record.patientId
      : null;
  const action =
    record.action === "start" || record.action === "poll"
      ? record.action
      : null;

  if (!taskId || !patientId || !action) {
    throw new Error("Molecular tumor board queue payload is invalid");
  }

  return {
    taskId,
    patientId,
    language: typeof record.language === "string" ? record.language : undefined,
    action,
  };
}

async function processTask(
  context: WorkerContext<MolecularTumorBoardWorkerEnv>,
  message: MolecularTumorBoardQueueMessage,
  metrics: MetricsDispatcher,
  messageAttempts: number,
) {
  const db = getWorkerDb(context.env);
  const logger = context.logger.child({
    taskId: message.taskId,
    patientId: message.patientId,
    attempts: messageAttempts,
  });

  const [task] = await db
    .select()
    .from(aiTasks)
    .where(
      and(
        eq(aiTasks.id, message.taskId),
        eq(aiTasks.patientId, message.patientId),
        eq(aiTasks.taskType, MOLECULAR_TUMOR_BOARD_TASK_TYPE),
      ),
    )
    .limit(1);

  if (!task) {
    logger.error("Task not found in database");
    return; // Don't retry, it's gone
  }

  if (task.status === "completed" || task.status === "failed") {
    logger.info("Task already final", {
      taskStatus: task.status,
      taskLastError: task.status === "failed" ? task.lastError : undefined,
    });
    return;
  }

  let payload = safeParseJson<MolecularTumorBoardPayload>(task.payload);
  if (!payload) {
    throw new Error("Invalid task payload");
  }
  if (!payload.sourceDocuments) {
    throw new Error("Task payload missing source documents");
  }

  const jobLanguage = normalizeQueueLanguage(
    message.language || payload.language,
  );
  const now = new Date();
  const nowMs = now.getTime();

  const maxProcessingSeconds =
    parsePositiveInt(context.env.MTB_MAX_PROCESSING_SECONDS) ??
    DEFAULT_MAX_PROCESSING_SECONDS;
  const maxTotalSeconds =
    parsePositiveInt(context.env.MTB_MAX_TOTAL_SECONDS) ??
    DEFAULT_MAX_TOTAL_SECONDS;

  if (task.status === "processing") {
    const queuedAtMs = toEpochMs(task.queuedAt) ?? nowMs;
    const startedAtMs = toEpochMs(task.startedAt);
    const totalAgeMs = nowMs - queuedAtMs;
    const processingAgeMs = startedAtMs ? nowMs - startedAtMs : null;

    if (processingAgeMs && processingAgeMs > maxProcessingSeconds * 1000) {
      const minutes = Math.round(maxProcessingSeconds / 60);
      const error = `Molecular tumor board generation timed out after ${minutes}m.`;
      logger.error("Molecular Tumor Board task timed out", {
        taskId: message.taskId,
        reason: "processing_timeout",
        maxProcessingSeconds,
        processingAgeSeconds: Math.round(processingAgeMs / 1000),
      });
      await markMolecularTumorBoardFailure(db, {
        taskId: message.taskId,
        patientId: message.patientId,
        error,
        completedAt: now,
      });
      return;
    }

    if (totalAgeMs > maxTotalSeconds * 1000) {
      const hours = Math.round(maxTotalSeconds / 3600);
      const error = `Molecular tumor board task exceeded max age (${hours}h).`;
      logger.error("Molecular Tumor Board task timed out", {
        taskId: message.taskId,
        reason: "total_timeout",
        maxTotalSeconds,
        totalAgeSeconds: Math.round(totalAgeMs / 1000),
      });
      await markMolecularTumorBoardFailure(db, {
        taskId: message.taskId,
        patientId: message.patientId,
        error,
        completedAt: now,
      });
      return;
    }
  }

  if (message.action === "poll") {
    await db
      .update(aiTasks)
      .set({ updatedAt: now })
      .where(eq(aiTasks.id, message.taskId));
    await db
      .update(molecularTumorBoardReports)
      .set({ updatedAt: now })
      .where(eq(molecularTumorBoardReports.id, message.taskId));
    logger.info("Molecular Tumor Board poll received", { status: task.status });
    return;
  }

  const model = resolveTumorBoardModel(payload.agent);
  const client = createGeminiClient(context.env);
  const traceId =
    typeof task.traceId === "string" && task.traceId.trim().length > 0
      ? task.traceId
      : crypto.randomUUID();

  const requestedPromptVersion =
    typeof payload.promptVersion === "number" &&
    Number.isFinite(payload.promptVersion)
      ? payload.promptVersion
      : PROMPT_VERSION;
  const maxAllowedPromptVersion = resolvePromptVersionForTask(context.env);
  const resolvedPromptVersion =
    Math.min(requestedPromptVersion, maxAllowedPromptVersion) >= PROMPT_VERSION
      ? PROMPT_VERSION
      : LEGACY_PROMPT_VERSION;

  // Normalize payload upfront so any retries have consistent agent/language.
  payload = {
    ...payload,
    agent: model,
    language: jobLanguage,
    promptVersion: resolvedPromptVersion,
  };

  // Backfill legacy tasks: older code paths didn't record attempts on ai_tasks.
  // If we see a first-attempt delivery for an already-processing task, treat it
  // as an in-flight duplicate and avoid restarting work.
  if (
    task.status === "processing" &&
    task.startedAt &&
    task.attempts === 0 &&
    messageAttempts === 1
  ) {
    await db
      .update(aiTasks)
      .set({ attempts: 1 })
      .where(
        and(
          eq(aiTasks.id, message.taskId),
          eq(aiTasks.patientId, message.patientId),
          eq(aiTasks.taskType, MOLECULAR_TUMOR_BOARD_TASK_TYPE),
          eq(aiTasks.status, "processing"),
          eq(aiTasks.attempts, 0),
        ),
      );

    logger.info("Skipping duplicate queue message for in-flight legacy task", {
      taskStatus: task.status,
      recordedAttempts: task.attempts,
      messageAttempts,
    });
    return;
  }

  // Idempotency guard: queue messages can be delivered more than once. Claim
  // the next attempt once, and skip concurrent duplicate deliveries.
  const claimResult = await db
    .update(aiTasks)
    .set({
      status: "processing",
      attempts: messageAttempts,
      lastError: null,
      traceId,
      payload: JSON.stringify(payload),
      startedAt: now,
      completedAt: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(aiTasks.id, message.taskId),
        eq(aiTasks.patientId, message.patientId),
        eq(aiTasks.taskType, MOLECULAR_TUMOR_BOARD_TASK_TYPE),
        inArray(aiTasks.status, ["queued", "processing"]),
        lt(aiTasks.attempts, messageAttempts),
      ),
    );

  const claimChanges = resolveD1Changes(claimResult);
  if (!claimChanges) {
    logger.info("Skipping duplicate queue message for in-flight task", {
      taskStatus: task.status,
      recordedAttempts: task.attempts,
      messageAttempts,
    });
    return;
  }

  const taskWriteGuard: MolecularTumorBoardTaskWriteGuard = {
    expectedAttempts: messageAttempts,
    expectedTraceId: traceId,
  };

  await db
    .update(molecularTumorBoardReports)
    .set({
      status: "processing",
      lastError: null,
      agent: model,
      language: jobLanguage,
      promptVersion: payload.promptVersion,
      startedAt: now,
      completedAt: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(molecularTumorBoardReports.id, message.taskId),
        eq(molecularTumorBoardReports.patientId, message.patientId),
        inArray(molecularTumorBoardReports.status, ["queued", "processing"]),
      ),
    );

  logger.info("Generating Molecular Tumor Board report", {
    language: jobLanguage,
    model,
  });

  try {
    const sources = await getTumorBoardSourcesById(
      db,
      message.patientId,
      payload.sourceDocuments,
    );
    const pathology = sources.pathologyReport;
    const genomics = sources.genomicsReport;

    if (!pathology || !genomics) {
      const error =
        "Missing required pathology or genomics report for task input.";
      logger.error(error, {
        hasPathology: !!pathology,
        hasGenomics: !!genomics,
      });
      throw new Error(error);
    }

    const anonymizer = new PhiAnonymizer();
    const anonymizedPathology = anonymizeTumorBoardDocument(
      pathology,
      anonymizer,
    );
    const anonymizedGenomics = anonymizeTumorBoardDocument(
      genomics,
      anonymizer,
    );

    const runExtractionPass = shouldRunTwoPassExtraction(
      context.env,
      payload.promptVersion,
    );
    const extractionOutcome = runExtractionPass
      ? await runMolecularTumorBoardExtractionPass(client, {
          model,
          language: jobLanguage,
          pathologyReport: anonymizedPathology,
          genomicsReport: anonymizedGenomics,
          logger,
        })
      : ({
          attempted: false,
          succeeded: false,
          extraction: null,
          parserError: null,
        } satisfies MolecularTumorBoardExtractionOutcome);

    if (extractionOutcome.attempted && !extractionOutcome.succeeded) {
      logger.warn("Molecular tumor board extraction JSON unavailable", {
        parserError: extractionOutcome.parserError,
      });
    }

    const prompt = buildMolecularTumorBoardPrompt({
      promptVersion: payload.promptVersion,
      language: jobLanguage,
      pathologyReport: anonymizedPathology,
      genomicsReport: anonymizedGenomics,
      extraction: extractionOutcome.extraction,
    });

    const extractionPromptChars = runExtractionPass
      ? buildMolecularTumorBoardExtractionPrompt({
          language: jobLanguage,
          pathologyReport: anonymizedPathology,
          genomicsReport: anonymizedGenomics,
        }).length
      : 0;

    payload = {
      ...payload,
      inputMetrics: {
        pathologyChars: anonymizedPathology.extractedText.length,
        genomicsChars: anonymizedGenomics.extractedText.length,
        totalChars: prompt.length + extractionPromptChars,
      },
    };

    await db
      .update(aiTasks)
      .set({
        payload: JSON.stringify(payload),
        updatedAt: new Date(),
      })
      .where(
        buildMolecularTumorBoardTaskWhere({
          taskId: message.taskId,
          patientId: message.patientId,
          statuses: ["processing"],
          guard: taskWriteGuard,
        }),
      );

    const initialReport = await generateMolecularTumorBoardReport(client, {
      prompt,
      model,
    });

    const qualityResolution = await ensureMolecularTumorBoardReportQuality(
      client,
      {
        taskId: message.taskId,
        model,
        language: jobLanguage,
        promptVersion: payload.promptVersion,
        originalPrompt: prompt,
        initialReport,
        logger,
        metrics,
        requestId: context.requestId,
      },
    );

    let reportMarkdown = qualityResolution.reportMarkdown;

    reportMarkdown = await applyLanguageGuardrail(
      client,
      {
        taskId: message.taskId,
        expectedLanguage: jobLanguage,
      },
      reportMarkdown,
      logger,
      metrics,
      context.requestId,
    );

    reportMarkdown = cleanMolecularTumorBoardReportMarkdown(reportMarkdown);

    const completedAt = new Date();

    const finalizedTask = await db
      .update(aiTasks)
      .set({
        status: "completed",
        lastError: null,
        completedAt,
        updatedAt: completedAt,
      })
      .where(
        buildMolecularTumorBoardTaskWhere({
          taskId: message.taskId,
          patientId: message.patientId,
          statuses: ["processing"],
          guard: taskWriteGuard,
        }),
      )
      .returning({ id: aiTasks.id });

    if (finalizedTask.length === 0) {
      logger.warn("Skipping stale completion for reclaimed MTB attempt", {
        taskId: message.taskId,
        patientId: message.patientId,
        attempts: messageAttempts,
      });
      return;
    }

    await db
      .update(molecularTumorBoardReports)
      .set({
        status: "completed",
        reportMarkdown,
        lastError: null,
        completedAt,
        updatedAt: completedAt,
      })
      .where(eq(molecularTumorBoardReports.id, message.taskId));

    await upsertTumorBoardOutput(db, {
      taskId: message.taskId,
      reportMarkdown,
      extraction: extractionOutcome.extraction,
      metadata: {
        model,
        language: jobLanguage,
        generatedAt: completedAt.toISOString(),
        promptVersion: payload.promptVersion,
        searchTool: "googleSearch",
        extraction: {
          attempted: extractionOutcome.attempted,
          succeeded: extractionOutcome.succeeded,
          parserError: extractionOutcome.parserError,
          summary: extractionOutcome.extraction
            ? summarizeStructuredExtraction(extractionOutcome.extraction)
            : null,
        },
        quality: {
          isValid: qualityResolution.quality.isValid,
          retryUsed: qualityResolution.retryUsed,
          selectedAttempt: qualityResolution.selectedAttempt,
          wordCount: qualityResolution.quality.wordCount,
          inlineCitationCount: qualityResolution.quality.inlineCitationCount,
          referenceCount: qualityResolution.quality.referenceCount,
          sectionCoverage: qualityResolution.quality.sectionCoverage.matched,
          requiredSections: qualityResolution.quality.sectionCoverage.required,
          missingSectionKeys:
            qualityResolution.quality.sectionCoverage.missingKeys,
          underDepthSectionKeys:
            qualityResolution.quality.sectionCoverage.underDepthKeys,
        },
      },
    });

    await finalizeJobPayment(db, message.taskId, "molecular_tumor_board", true);

    await enqueueReportPdfJob({
      queue: context.bindings.queues.pdf,
      logger,
      reportType: "mtb",
      reportId: message.taskId,
      patientId: message.patientId,
      language: jobLanguage,
      traceId: message.taskId,
      metadata: {
        model,
        promptVersion: payload.promptVersion,
      },
    });

    logger.info("Molecular Tumor Board report completed successfully", {
      model,
    });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    throw attachTaskWriteGuard(failure, taskWriteGuard);
  }
}

// ---------------------------------------------------------------------------
// Business Logic Helpers (Adapted for Worker)
// ---------------------------------------------------------------------------

type TumorBoardSourceDocument = {
  documentId: string;
  title: string | null;
  documentType: string | null;
  uploadedAt: string | null;
  updatedAt: string | null;
  extractedText: string;
};

type TumorBoardSources = {
  pathologyReport: TumorBoardSourceDocument | null;
  genomicsReport: TumorBoardSourceDocument | null;
};

async function getTumorBoardSourcesById(
  db: ReturnType<typeof getWorkerDb>,
  patientId: string,
  sourceDocuments: MolecularTumorBoardPayload["sourceDocuments"],
): Promise<TumorBoardSources> {
  const documentIds = [
    sourceDocuments.pathologyDocumentId,
    sourceDocuments.genomicsDocumentId,
  ].filter(Boolean);

  if (documentIds.length === 0) {
    return { pathologyReport: null, genomicsReport: null };
  }

  const candidateDocs = await db.query.documents.findMany({
    where: and(
      eq(documents.patientId, patientId),
      eq(documents.status, "ready"),
      inArray(documents.id, documentIds),
    ),
    limit: documentIds.length,
  });

  if (candidateDocs.length === 0) {
    return { pathologyReport: null, genomicsReport: null };
  }

  const insights = await loadLatestDocumentInsights(db, documentIds);
  const docsById = new Map(candidateDocs.map((doc) => [doc.id, doc]));
  const resolveDoc = (documentId: string): TumorBoardSourceDocument | null => {
    const doc = docsById.get(documentId);
    if (!doc) return null;
    const insight = insights.get(documentId);
    const extractedText = insight?.markdown ?? insight?.extractedText ?? null;
    if (!extractedText) return null;

    return {
      documentId: doc.id,
      title: doc.title,
      documentType: doc.documentType,
      uploadedAt: toIsoString(doc.uploadedAt),
      updatedAt: toIsoString(insight?.updatedAt) ?? toIsoString(doc.updatedAt),
      extractedText,
    };
  };

  return {
    pathologyReport: resolveDoc(sourceDocuments.pathologyDocumentId),
    genomicsReport: resolveDoc(sourceDocuments.genomicsDocumentId),
  };
}

async function loadLatestDocumentInsights(
  db: ReturnType<typeof getWorkerDb>,
  documentIds: readonly string[],
): Promise<
  Map<
    string,
    {
      extractedText: string | null;
      markdown: string | null;
      updatedAt: number | Date | string | null;
    }
  >
> {
  if (documentIds.length === 0) return new Map();
  const rows = await db
    .select({
      documentId: documentInsights.documentId,
      extractedText: documentInsights.extractedText,
      markdown: documentInsights.markdown,
      updatedAt: documentInsights.updatedAt,
    })
    .from(documentInsights)
    .where(inArray(documentInsights.documentId, [...documentIds]))
    .orderBy(desc(documentInsights.updatedAt));

  const latest = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    if (!latest.has(row.documentId)) {
      latest.set(row.documentId, row);
    }
  }

  return new Map(
    [...latest.entries()].map(([documentId, row]) => [
      documentId,
      {
        extractedText: row.extractedText,
        markdown: row.markdown,
        updatedAt: row.updatedAt,
      },
    ]),
  );
}

function anonymizeTumorBoardDocument(
  document: TumorBoardSourceDocument,
  anonymizer: PhiAnonymizer,
): TumorBoardSourceDocument {
  const anonymizeField = (value: string | null) =>
    value ? anonymizer.anonymize(value, { removeAllDates: true }) : value;

  return {
    ...document,
    title: anonymizeField(document.title),
    documentType: anonymizeField(document.documentType),
    uploadedAt: null,
    updatedAt: null,
    extractedText: anonymizer.anonymize(document.extractedText, {
      removeAllDates: true,
    }),
  };
}

function buildMolecularTumorBoardPrompt(input: {
  promptVersion: number;
  language: LanguageCode;
  pathologyReport: TumorBoardSourceDocument;
  genomicsReport: TumorBoardSourceDocument;
  extraction: MolecularTumorBoardStructuredExtraction | null;
}) {
  return input.promptVersion >= PROMPT_VERSION
    ? buildMolecularTumorBoardPromptV5(input)
    : buildMolecularTumorBoardPromptV4(input);
}

function buildMolecularTumorBoardExtractionPrompt(input: {
  language: LanguageCode;
  pathologyReport: TumorBoardSourceDocument;
  genomicsReport: TumorBoardSourceDocument;
}) {
  const languageInstruction =
    input.language !== "en"
      ? `Output all extracted values in ${getLanguageName(input.language)} when values are not proper nouns. Keep genes, variants, therapies, and trial IDs in English.`
      : "Output values in English.";

  return `You are extracting structured oncology facts from OCR text.
Return STRICT JSON only. No markdown. No commentary.

${languageInstruction}

Schema:
{
  "tumorContext": { "tumorType": string|null, "histology": string|null, "stageOrGrade": string|null },
  "specimen": { "type": string|null, "collectionDate": string|null },
  "assay": { "platform": string|null },
  "biomarkers": {
    "msi": string|null,
    "tmb": string|null,
    "pdl1": string|null,
    "er": string|null,
    "pr": string|null,
    "her2": string|null,
    "other": string[]
  },
  "alterations": {
    "snvIndel": Array<Record<string, string|null>>,
    "cnv": Array<Record<string, string|null>>,
    "fusionRearrangement": Array<Record<string, string|null>>,
    "signatures": Array<Record<string, string|null>>
  },
  "notReportedOrNotFound": string[],
  "sourceGaps": string[]
}

Rules:
- Extract only what appears in OCR source text.
- Use null when a field is not reported.
- Keep alteration records compact; include keys such as gene, alteration,
  hgvs, proteinChange, vaf, copyNumber, classification when present.
- Do NOT infer treatment implications in this extraction pass.

<PATHOLOGY_REPORT>
${input.pathologyReport.extractedText}
</PATHOLOGY_REPORT>

<GENOMICS_REPORT>
${input.genomicsReport.extractedText}
</GENOMICS_REPORT>`;
}

function getMolecularTumorBoardPromptV5Headings(
  language: LanguageCode,
): MolecularTumorBoardPromptV5Headings {
  if (language === "en") {
    return ENGLISH_MTB_PROMPT_V5_HEADINGS;
  }

  const sections =
    getMergedDictionary(language).dashboard.molecularTumorBoard.sections;

  return {
    patientBottomLine: sections.patientBottomLine,
    caseFacts: sections.caseFacts,
    keyTakeaways: sections.keyTakeaways,
    variantInterpretation: sections.variantInterpretation,
    pathway: sections.pathway,
    treatment: sections.therapeutic,
    immunotherapy: sections.immunotherapy,
    cellTherapy: sections.cellTherapy,
    hereditary: sections.hereditary,
    trials: sections.trials,
    nextSteps: sections.nextSteps,
    uncertainty: sections.uncertainty,
    references: sections.references,
  };
}

function formatMolecularTumorBoardHeading(
  sectionNumber: number,
  heading: string,
) {
  return `## ${sectionNumber}. ${heading}`;
}

function buildLanguageInstruction(language: LanguageCode) {
  if (language === "en") return "";

  return `
# LANGUAGE
Write the report body and markdown section headings in ${getLanguageName(language)}.
Use the localized markdown headings exactly as listed in REPORT STRUCTURE.
Keep gene symbols, HGVS/protein notation, drug names, biomarker labels,
and trial IDs in English.
`;
}

function buildMolecularTumorBoardPromptV5(input: {
  language: LanguageCode;
  pathologyReport: TumorBoardSourceDocument;
  genomicsReport: TumorBoardSourceDocument;
  extraction: MolecularTumorBoardStructuredExtraction | null;
}) {
  const extractionBlock = input.extraction
    ? `
# STRUCTURED EXTRACTION (PASS 1)
Use this extracted JSON as a high-priority guide for completeness.
Still verify against raw OCR when conflicts appear.

<STRUCTURED_EXTRACTION_JSON>
${JSON.stringify(input.extraction, null, 2)}
</STRUCTURED_EXTRACTION_JSON>
`
    : `
# STRUCTURED EXTRACTION (PASS 1)
Extraction JSON was unavailable. Use raw OCR carefully and explicitly call out uncertainty.
`;
  const headings = getMolecularTumorBoardPromptV5Headings(input.language);

  return `${buildLanguageInstruction(input.language)}# ROLE
You are a **Molecular Tumor Board** assistant for precision oncology.
Your output is patient-facing first, with clinician-level depth.

# AUDIENCE
- Primary audience: patient/family member preparing for oncology discussion.
- Secondary audience: oncology clinician reviewing molecular evidence.

# IMPORTANT SAFETY + PRIVACY
- Do NOT output patient names, addresses, phone numbers, MRNs, or other identifiers.
- OCR text can contain errors. If data is ambiguous, call it out and
  recommend verification in the original source reports.
- This is informational and not medical advice. Encourage shared
  decision-making with the treating oncology team.

# DISCIPLINE: FACTS VS INTERPRETATION
- Separate extracted report facts from interpretation.
- Never invent findings that are not present in OCR input.
- If a field is missing, explicitly say "Not reported in source text".

# INPUT (RAW OCR)
Below are raw OCR extractions for key reports.
Use OCR as primary ground truth for patient-specific findings.
Use external sources only for evidence interpretation (guidelines,
therapies, resistance biology, and trials).

<PATHOLOGY_REPORT>
${input.pathologyReport.extractedText}
</PATHOLOGY_REPORT>

<GENOMICS_REPORT>
${input.genomicsReport.extractedText}
</GENOMICS_REPORT>
${extractionBlock}
# OBJECTIVE
Produce a comprehensive **Molecular Tumor Board Analysis Report**.
Prioritize completeness and clarity over brevity.

# EVIDENCE GATHERING (GOOGLE SEARCH)
Use Google Search grounding to cite reputable, current clinical evidence:
- NCCN / ESMO / ASCO guidance when applicable.
- FDA/EMA labels for approved indications and biomarker requirements.
- PubMed/DOI sources for pivotal trials and resistance mechanisms.
- ClinicalTrials.gov for trial options.

Prefer recent high-quality evidence (roughly last 3 years) unless an
older landmark trial/guideline is essential.

# CITATION RULES
- Use inline citations like [1], [2, 3] for load-bearing claims.
- End with the numbered references section shown in REPORT STRUCTURE.
- Every reference item must include a direct URL.
- Do NOT use redirect/grounding URLs.

# OUTPUT REQUIREMENTS (MARKDOWN)
Use markdown headings exactly as provided below. DO NOT use tables.
Do NOT add preface text outside the report body.
For patient-facing sections, define clinical jargon in plain language.

# REPORT STRUCTURE

${formatMolecularTumorBoardHeading(1, headings.patientBottomLine)}
- 5-8 bullets in plain language.
- Cover what was found, what matters most now, and why follow-up is needed.

${formatMolecularTumorBoardHeading(2, headings.caseFacts)}
- List extracted factual findings only (no interpretation):
  tumor type/histology, specimen, assay/platform, key biomarkers,
  and detected alterations exactly as reported.
- Mark missing fields as "Not reported in source text".

${formatMolecularTumorBoardHeading(3, headings.keyTakeaways)}
- 4-6 bullets linking high-impact findings to care-team discussions.

${formatMolecularTumorBoardHeading(4, headings.variantInterpretation)}
- For each pathogenic/likely pathogenic/actionable alteration:
  biological role, pathway context, clinical relevance,
  sensitivity/resistance implications, evidence level, and citation(s).

${formatMolecularTumorBoardHeading(5, headings.pathway)}
- Explain likely pathway effects (activation/loss) and interactions.
- Include resistance biology where relevant.

${formatMolecularTumorBoardHeading(6, headings.treatment)}
- Cover on-label options, if any.
- Cover off-label options with evidence strength.
- Cover likely resistance or lower-benefit options.

${formatMolecularTumorBoardHeading(7, headings.immunotherapy)}
- Assess MSI/TMB/PD-L1 and relevant genomic context.

${formatMolecularTumorBoardHeading(8, headings.cellTherapy)}
- Assess CAR-T/CAR-NK/TCR-T relevance and current feasibility.

${formatMolecularTumorBoardHeading(9, headings.hereditary)}
- Flag findings suggestive of germline risk and whether counseling/testing
  discussion may be appropriate.

${formatMolecularTumorBoardHeading(10, headings.trials)}
- Provide trial search strategy + concrete trial examples to review.
- Include why each trial might match (biomarker/tumor context).

${formatMolecularTumorBoardHeading(11, headings.nextSteps)}
- Provide actionable discussion prompts, not treatment directives.

${formatMolecularTumorBoardHeading(12, headings.uncertainty)}
- Explicitly list ambiguities, OCR quality concerns, and what extra data
  could change interpretation.

${formatMolecularTumorBoardHeading(13, headings.references)}
- Single numbered list aligned to inline [n] citations.
- Each entry: concise title, source/journal/year, and direct URL.

# QUALITY BAR
This must be a deep, comprehensive analysis.
Be explicit about uncertainty. Never invent patient-specific findings.
`;
}

function buildMolecularTumorBoardPromptV4(input: {
  language: LanguageCode;
  pathologyReport: TumorBoardSourceDocument;
  genomicsReport: TumorBoardSourceDocument;
  extraction: MolecularTumorBoardStructuredExtraction | null;
}) {
  const extractionHint = input.extraction
    ? `
# EXTRACTED FACT CHECK
Use this extraction JSON for coverage checks:
${JSON.stringify(input.extraction, null, 2)}
`
    : "";

  return `${buildLanguageInstruction(input.language)}# ROLE
You are a Molecular Tumor Board assistant for oncology interpretation.

# INPUT (RAW OCR)
<PATHOLOGY_REPORT>
${input.pathologyReport.extractedText}
</PATHOLOGY_REPORT>

<GENOMICS_REPORT>
${input.genomicsReport.extractedText}
</GENOMICS_REPORT>
${extractionHint}
# REQUIREMENTS
- Keep findings grounded in source OCR text.
- Mark missing data explicitly as not reported.
- Use inline citations [n] for clinical claims and include direct URLs.
- Do not include patient identifiers.

# OUTPUT (MARKDOWN)
Use these headings exactly (no tables):

## 1. Executive Clinical Summary
## 2. Variant Analysis & Biological Significance
## 3. Pathway Analysis
## 4. Therapeutic Implications
## 5. Immunotherapy Assessment
## 6. Cell Therapy Assessment
## 7. Hereditary Cancer Risk
## 8. References
`;
}

function extractJsonObjectFromText(value: string): string | null {
  const fencedMatch = value.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }

  const trimmed = value.trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }

  return trimmed.slice(firstBrace, lastBrace + 1).trim();
}

function toNullableString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => toNullableString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function toRecordArray(value: unknown): Array<Record<string, string | null>> {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => {
      if (!entry || typeof entry !== "object") return null;
      const objectEntry = entry as Record<string, unknown>;
      const normalized: Record<string, string | null> = {};
      for (const [key, val] of Object.entries(objectEntry)) {
        normalized[key] = toNullableString(val);
      }
      return normalized;
    })
    .filter((entry): entry is Record<string, string | null> => Boolean(entry));
}

function coerceStructuredExtraction(
  value: unknown,
): MolecularTumorBoardStructuredExtraction | null {
  if (!value || typeof value !== "object") return null;
  const root = value as Record<string, unknown>;

  const tumorContext =
    root.tumorContext && typeof root.tumorContext === "object"
      ? (root.tumorContext as Record<string, unknown>)
      : {};
  const specimen =
    root.specimen && typeof root.specimen === "object"
      ? (root.specimen as Record<string, unknown>)
      : {};
  const assay =
    root.assay && typeof root.assay === "object"
      ? (root.assay as Record<string, unknown>)
      : {};
  const biomarkers =
    root.biomarkers && typeof root.biomarkers === "object"
      ? (root.biomarkers as Record<string, unknown>)
      : {};
  const alterations =
    root.alterations && typeof root.alterations === "object"
      ? (root.alterations as Record<string, unknown>)
      : {};

  return {
    tumorContext: {
      tumorType: toNullableString(tumorContext.tumorType),
      histology: toNullableString(tumorContext.histology),
      stageOrGrade: toNullableString(tumorContext.stageOrGrade),
    },
    specimen: {
      type: toNullableString(specimen.type),
      collectionDate: toNullableString(specimen.collectionDate),
    },
    assay: {
      platform: toNullableString(assay.platform),
    },
    biomarkers: {
      msi: toNullableString(biomarkers.msi),
      tmb: toNullableString(biomarkers.tmb),
      pdl1: toNullableString(biomarkers.pdl1),
      er: toNullableString(biomarkers.er),
      pr: toNullableString(biomarkers.pr),
      her2: toNullableString(biomarkers.her2),
      other: toStringArray(biomarkers.other),
    },
    alterations: {
      snvIndel: toRecordArray(alterations.snvIndel),
      cnv: toRecordArray(alterations.cnv),
      fusionRearrangement: toRecordArray(alterations.fusionRearrangement),
      signatures: toRecordArray(alterations.signatures),
    },
    notReportedOrNotFound: toStringArray(root.notReportedOrNotFound),
    sourceGaps: toStringArray(root.sourceGaps),
  };
}

function summarizeStructuredExtraction(
  extraction: MolecularTumorBoardStructuredExtraction,
) {
  return {
    tumorType: extraction.tumorContext.tumorType,
    histology: extraction.tumorContext.histology,
    stageOrGrade: extraction.tumorContext.stageOrGrade,
    assayPlatform: extraction.assay.platform,
    biomarkerCount:
      [
        extraction.biomarkers.msi,
        extraction.biomarkers.tmb,
        extraction.biomarkers.pdl1,
        extraction.biomarkers.er,
        extraction.biomarkers.pr,
        extraction.biomarkers.her2,
      ].filter(Boolean).length + extraction.biomarkers.other.length,
    alterationCounts: {
      snvIndel: extraction.alterations.snvIndel.length,
      cnv: extraction.alterations.cnv.length,
      fusionRearrangement: extraction.alterations.fusionRearrangement.length,
      signatures: extraction.alterations.signatures.length,
    },
    notReportedCount: extraction.notReportedOrNotFound.length,
    sourceGapCount: extraction.sourceGaps.length,
  };
}

async function runMolecularTumorBoardExtractionPass(
  client: { google: GoogleGenAI },
  input: {
    model: string;
    language: LanguageCode;
    pathologyReport: TumorBoardSourceDocument;
    genomicsReport: TumorBoardSourceDocument;
    logger: WorkerContext<MolecularTumorBoardWorkerEnv>["logger"];
  },
): Promise<MolecularTumorBoardExtractionOutcome> {
  const prompt = buildMolecularTumorBoardExtractionPrompt({
    language: input.language,
    pathologyReport: input.pathologyReport,
    genomicsReport: input.genomicsReport,
  });

  try {
    const extractionResponse = await generateMolecularTumorBoardReport(client, {
      prompt,
      model: input.model,
    });

    const jsonCandidate = extractJsonObjectFromText(extractionResponse);
    if (!jsonCandidate) {
      return {
        attempted: true,
        succeeded: false,
        extraction: null,
        parserError: "No JSON object found in extraction response",
      };
    }

    const parsed = safeParseJson<unknown>(jsonCandidate);
    const extraction = coerceStructuredExtraction(parsed);
    if (!extraction) {
      return {
        attempted: true,
        succeeded: false,
        extraction: null,
        parserError: "Extraction JSON did not match expected schema",
      };
    }

    return {
      attempted: true,
      succeeded: true,
      extraction,
      parserError: null,
    };
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    input.logger.warn("Molecular tumor board extraction pass failed", {
      error: failure.message,
    });
    return {
      attempted: true,
      succeeded: false,
      extraction: null,
      parserError: failure.message,
    };
  }
}

async function upsertTumorBoardOutput(
  db: ReturnType<typeof getWorkerDb>,
  input: {
    taskId: string;
    reportMarkdown: string;
    metadata: Record<string, unknown>;
    extraction: MolecularTumorBoardStructuredExtraction | null;
  },
) {
  const now = new Date();
  const cleanReport = cleanMolecularTumorBoardReportMarkdown(
    input.reportMarkdown,
  );
  const outputResult = {
    reportMarkdown: cleanReport,
    extraction: input.extraction,
  };

  await db
    .insert(aiTaskOutputs)
    .values({
      taskId: input.taskId,
      artifactType: "molecular_tumor_board_report",
      artifactKey: "latest",
      result: JSON.stringify(outputResult),
      metadata: JSON.stringify(input.metadata),
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [aiTaskOutputs.taskId],
      set: {
        artifactType: "molecular_tumor_board_report",
        artifactKey: "latest",
        result: JSON.stringify(outputResult),
        metadata: JSON.stringify(input.metadata),
        updatedAt: now,
      },
    });
}

async function markMolecularTumorBoardFailure(
  db: ReturnType<typeof getWorkerDb>,
  input: {
    taskId: string;
    patientId?: string;
    error: string;
    completedAt?: Date;
    expectedAttempts?: number;
    expectedTraceId?: string;
  },
) {
  const timestamp = input.completedAt ?? new Date();
  const updated = await db
    .update(aiTasks)
    .set({
      status: "failed",
      lastError: input.error,
      completedAt: timestamp,
      updatedAt: timestamp,
    })
    .where(
      buildMolecularTumorBoardTaskWhere({
        taskId: input.taskId,
        patientId: input.patientId,
        statuses: ["queued", "processing"],
        guard:
          typeof input.expectedAttempts === "number" &&
          typeof input.expectedTraceId === "string"
            ? {
                expectedAttempts: input.expectedAttempts,
                expectedTraceId: input.expectedTraceId,
              }
            : null,
      }),
    )
    .returning({ id: aiTasks.id });

  if (updated.length === 0) {
    return false;
  }

  await db
    .update(molecularTumorBoardReports)
    .set({
      status: "failed",
      lastError: input.error,
      completedAt: timestamp,
      updatedAt: timestamp,
    })
    .where(eq(molecularTumorBoardReports.id, input.taskId));

  await finalizeJobPayment(db, input.taskId, "molecular_tumor_board", false);
  return true;
}

function buildMolecularTumorBoardTaskWhere(input: {
  taskId: string;
  patientId?: string;
  statuses:
    | readonly ["queued"]
    | readonly ["processing"]
    | readonly ["queued", "processing"];
  guard?: MolecularTumorBoardTaskWriteGuard | null;
}) {
  const conditions = [
    eq(aiTasks.id, input.taskId),
    eq(aiTasks.taskType, MOLECULAR_TUMOR_BOARD_TASK_TYPE),
  ];

  if (input.patientId) {
    conditions.push(eq(aiTasks.patientId, input.patientId));
  }

  if (input.statuses.length === 1) {
    conditions.push(eq(aiTasks.status, input.statuses[0]));
  } else {
    conditions.push(inArray(aiTasks.status, input.statuses));
  }

  if (input.guard) {
    conditions.push(eq(aiTasks.attempts, input.guard.expectedAttempts));
    conditions.push(eq(aiTasks.traceId, input.guard.expectedTraceId));
  }

  return and(...conditions);
}

function attachTaskWriteGuard(
  error: Error,
  guard: MolecularTumorBoardTaskWriteGuard,
) {
  (
    error as Error & {
      mtbTaskWriteGuard?: MolecularTumorBoardTaskWriteGuard;
    }
  ).mtbTaskWriteGuard = guard;
  return error;
}

function readTaskWriteGuard(
  error: Error,
): MolecularTumorBoardTaskWriteGuard | null {
  const guard = (
    error as Error & {
      mtbTaskWriteGuard?: MolecularTumorBoardTaskWriteGuard;
    }
  ).mtbTaskWriteGuard;

  if (
    guard &&
    typeof guard.expectedAttempts === "number" &&
    typeof guard.expectedTraceId === "string"
  ) {
    return guard;
  }

  return null;
}

function isRetryableMolecularTumorBoardError(error: Error): boolean {
  const isRetryableStatus = (status: number) =>
    status >= 500 || status === 429 || status === 408 || status === 499;

  if (isHttpError(error)) {
    return isRetryableStatus(error.status);
  }

  if (error instanceof TypeError) {
    return true;
  }

  const status = parseStatusCodeFromError(error.message);
  if (typeof status === "number") {
    return isRetryableStatus(status);
  }

  return false;
}

function parseStatusCodeFromError(message: string): number | null {
  const match = message.match(/(?:\(|\s)([1-5]\d{2})(?:\)|\s)/);
  const statusSegment = match?.[1];
  if (!statusSegment) return null;
  const status = Number.parseInt(statusSegment, 10);
  return Number.isNaN(status) ? null : status;
}

function resolveD1Changes(result: unknown): number | null {
  if (!result || typeof result !== "object") {
    return null;
  }

  const meta = (result as { meta?: unknown }).meta;
  if (meta && typeof meta === "object") {
    const changes = (meta as { changes?: unknown }).changes;
    if (typeof changes === "number" && Number.isFinite(changes)) {
      return changes;
    }
  }

  const directChanges = (result as { changes?: unknown }).changes;
  if (typeof directChanges === "number" && Number.isFinite(directChanges)) {
    return directChanges;
  }

  return null;
}

function safeParseJson<T>(value: string | null | undefined): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function parsePositiveInt(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
}

function isFeatureFlagEnabled(
  value: string | undefined,
  defaultValue = true,
): boolean {
  if (!value) return defaultValue;

  const normalized = value.trim().toLowerCase();
  if (["0", "false", "off", "no", "disabled"].includes(normalized)) {
    return false;
  }
  if (["1", "true", "on", "yes", "enabled"].includes(normalized)) {
    return true;
  }

  return defaultValue;
}

function resolvePromptVersionForTask(
  env: MolecularTumorBoardWorkerEnv,
): number {
  return isFeatureFlagEnabled(env[MTB_PROMPT_V5_FLAG], true)
    ? PROMPT_VERSION
    : LEGACY_PROMPT_VERSION;
}

function shouldRunTwoPassExtraction(
  env: MolecularTumorBoardWorkerEnv,
  promptVersion: number,
): boolean {
  if (promptVersion < PROMPT_VERSION) return false;

  return isFeatureFlagEnabled(env[MTB_TWO_PASS_EXTRACTION_FLAG], true);
}

function toEpochMs(
  value: Date | number | string | null | undefined,
): number | null {
  if (value == null) return null;
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") {
    return value < 10_000_000_000 ? value * 1000 : value;
  }

  const parsed = Date.parse(value);
  if (!Number.isNaN(parsed)) return parsed;

  const asNumber = Number.parseInt(value, 10);
  if (Number.isNaN(asNumber)) return null;
  return asNumber < 10_000_000_000 ? asNumber * 1000 : asNumber;
}

function toIsoString(
  value: number | Date | string | null | undefined,
): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return new Date(value).toISOString();
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? value : new Date(parsed).toISOString();
  }
  return null;
}
