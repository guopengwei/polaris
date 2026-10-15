import type { MetricsDispatcher } from "@workers/shared/metrics";
import { getLanguageName } from "~/lib/i18n/language-names";
import type { LanguageCode } from "~/lib/i18n/types";
import { PROMPT_VERSION } from "./constants";

type LoggerLike = {
  warn(message: string, metadata?: Record<string, unknown>): void;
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
  enforceCitationIntegrity: boolean;
  requiredSections: ReportSectionRequirement[];
};

const MTB_QUALITY_PROFILE_V5: MolecularTumorBoardQualityProfile = {
  minWords: 700,
  minInlineCitations: 8,
  minReferences: 6,
  enforceCitationIntegrity: true,
  requiredSections: [
    {
      key: "patient-bottom-line",
      heading: "Patient-Friendly Bottom Line", // i18n-scan-ignore -- canonical quality heading
      matchers: ["patient friendly bottom line"],
      minWords: 30,
    },
    {
      key: "case-facts",
      heading: "What We Read In Your Reports (Facts Only)", // i18n-scan-ignore -- canonical quality heading
      matchers: ["what we read in your reports", "facts only"],
      minWords: 25,
    },
    {
      key: "takeaways",
      heading: "Key Takeaways (What matters most right now)", // i18n-scan-ignore -- canonical quality heading
      matchers: ["key takeaways", "what matters most right now"],
      minWords: 45,
    },
    {
      key: "variant-interpretation",
      heading: "Variant-by-Variant Interpretation (Per Alteration)", // i18n-scan-ignore -- canonical quality heading
      matchers: ["variant by variant interpretation", "per alteration"],
      minWords: 90,
    },
    {
      key: "pathways",
      heading: "Pathways and Tumor Biology", // i18n-scan-ignore -- canonical quality heading
      matchers: ["pathways and tumor biology"],
      minWords: 70,
    },
    {
      key: "treatment",
      heading: "Treatment Implications", // i18n-scan-ignore -- canonical quality heading
      matchers: ["treatment implications"],
      minWords: 90,
    },
    {
      key: "immunotherapy",
      heading: "Immunotherapy Assessment", // i18n-scan-ignore -- canonical quality heading
      matchers: ["immunotherapy assessment"],
      minWords: 55,
    },
    {
      key: "cell-therapy",
      heading: "Cell Therapy Assessment", // i18n-scan-ignore -- canonical quality heading
      matchers: ["cell therapy assessment"],
      minWords: 45,
    },
    {
      key: "hereditary",
      heading: "Hereditary / Germline Considerations", // i18n-scan-ignore -- canonical quality heading
      matchers: ["hereditary", "germline considerations"],
      minWords: 45,
    },
    {
      key: "trials",
      heading: "Clinical Trials", // i18n-scan-ignore -- canonical quality heading
      matchers: ["clinical trials"],
      minWords: 70,
    },
    {
      key: "next-steps",
      heading: "Suggested Next Steps + Questions for Your Care Team", // i18n-scan-ignore -- canonical quality heading
      matchers: ["suggested next steps", "questions for your care team"],
      minWords: 55,
    },
    {
      key: "uncertainty",
      heading: "Missing Data / Uncertainty", // i18n-scan-ignore -- canonical quality heading
      matchers: ["missing data", "uncertainty"],
      minWords: 45,
    },
    {
      key: "references",
      heading: "References", // i18n-scan-ignore -- canonical quality heading
      matchers: ["references"],
      minWords: 0,
    },
  ],
};

const MTB_QUALITY_PROFILE_V4: MolecularTumorBoardQualityProfile = {
  minWords: 450,
  minInlineCitations: 5,
  minReferences: 4,
  enforceCitationIntegrity: false,
  requiredSections: [
    {
      key: "executive",
      heading: "Executive Clinical Summary", // i18n-scan-ignore -- canonical quality heading
      matchers: ["executive clinical summary", "executive summary"],
      minWords: 70,
    },
    {
      key: "variants",
      heading: "Variant Analysis & Biological Significance", // i18n-scan-ignore -- canonical quality heading
      matchers: ["variant analysis", "biological significance"],
      minWords: 90,
    },
    {
      key: "pathway",
      heading: "Pathway Analysis", // i18n-scan-ignore -- canonical quality heading
      matchers: ["pathway analysis", "pathway"],
      minWords: 70,
    },
    {
      key: "therapeutic",
      heading: "Therapeutic Implications", // i18n-scan-ignore -- canonical quality heading
      matchers: ["therapeutic implications", "treatment implications"],
      minWords: 85,
    },
    {
      key: "immunotherapy",
      heading: "Immunotherapy Assessment", // i18n-scan-ignore -- canonical quality heading
      matchers: ["immunotherapy assessment", "immunotherapy"],
      minWords: 50,
    },
    {
      key: "cell-therapy",
      heading: "Cell Therapy Assessment", // i18n-scan-ignore -- canonical quality heading
      matchers: ["cell therapy assessment", "cell therapy"],
      minWords: 40,
    },
    {
      key: "hereditary",
      heading: "Hereditary Cancer Risk", // i18n-scan-ignore -- canonical quality heading
      matchers: ["hereditary cancer risk", "hereditary", "germline"],
      minWords: 40,
    },
    {
      key: "references",
      heading: "References", // i18n-scan-ignore -- canonical quality heading
      matchers: ["references"],
      minWords: 0,
    },
  ],
};

const MTB_QUALITY_PROFILE_V7_GROUNDED: MolecularTumorBoardQualityProfile = {
  minWords: 0,
  minInlineCitations: 1,
  minReferences: 1,
  enforceCitationIntegrity: true,
  requiredSections: MTB_QUALITY_PROFILE_V5.requiredSections.map((section) => ({
    ...section,
    minWords: 0,
  })),
};

const MTB_QUALITY_PROFILE_V7_PARTIAL: MolecularTumorBoardQualityProfile = {
  minWords: 0,
  minInlineCitations: 0,
  minReferences: 0,
  enforceCitationIntegrity: true,
  requiredSections: MTB_QUALITY_PROFILE_V5.requiredSections.map((section) => ({
    ...section,
    minWords: 0,
  })),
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
  unresolvedCitationCount: number;
  invalidReferenceUrlCount: number;
  duplicateReferenceCount: number;
  sectionCoverage: ReportSectionCoverage;
};

type MolecularTumorBoardQualityResolution = {
  reportMarkdown: string;
  quality: MolecularTumorBoardQualityAssessment;
  retryUsed: boolean;
  selectedAttempt: "initial" | "regenerated";
};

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

function extractInlineCitations(markdown: string): Set<number> {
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

  return seen;
}

type ReferenceDirectory = {
  ids: Set<number>;
  count: number;
  invalidUrlCount: number;
  duplicateCount: number;
};

function extractReferenceDirectory(markdown: string): ReferenceDirectory {
  const sections = extractMarkdownSections(markdown);
  if (sections.length === 0) {
    return { ids: new Set(), count: 0, invalidUrlCount: 0, duplicateCount: 0 };
  }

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
  if (!referenceSection) {
    return { ids: new Set(), count: 0, invalidUrlCount: 0, duplicateCount: 0 };
  }

  const ids = new Set<number>();
  let count = 0;
  let invalidUrlCount = 0;
  let duplicateCount = 0;
  for (const line of referenceSection.markdown.split(/\r?\n/u)) {
    const match = /^\s*(\d+)\s*[.)-]\s*(\S.*)$/u.exec(line);
    if (!match) continue;
    const id = Number.parseInt(match[1] ?? "", 10);
    if (!Number.isSafeInteger(id) || id <= 0) continue;
    count += 1;
    if (ids.has(id)) duplicateCount += 1;
    ids.add(id);
    const urls = (match[2] ?? "").match(/https:\/\/[^\s)>\]]+/gu) ?? [];
    const hasSafeDirectUrl = urls.some((rawUrl) => {
      try {
        const url = new URL(rawUrl.replace(/[.,;:]+$/u, ""));
        return (
          url.protocol === "https:" &&
          url.hostname.length > 0 &&
          url.hostname !== "localhost" &&
          !url.hostname.endsWith(".local")
        );
      } catch {
        return false;
      }
    });
    if (!hasSafeDirectUrl) invalidUrlCount += 1;
  }
  return { ids, count, invalidUrlCount, duplicateCount };
}

function resolveQualityProfile(
  promptVersion: number,
  groundingStatus?: "verified" | "partial",
): MolecularTumorBoardQualityProfile {
  if (groundingStatus === "verified") {
    return MTB_QUALITY_PROFILE_V7_GROUNDED;
  }
  if (groundingStatus === "partial") {
    return MTB_QUALITY_PROFILE_V7_PARTIAL;
  }
  return promptVersion >= PROMPT_VERSION
    ? MTB_QUALITY_PROFILE_V5
    : MTB_QUALITY_PROFILE_V4;
}

export function assessMolecularTumorBoardReportQuality(input: {
  reportMarkdown: string;
  promptVersion: number;
  groundingStatus?: "verified" | "partial";
}): MolecularTumorBoardQualityAssessment {
  const qualityProfile = resolveQualityProfile(
    input.promptVersion,
    input.groundingStatus,
  );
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
  const inlineCitations = extractInlineCitations(input.reportMarkdown);
  const references = extractReferenceDirectory(input.reportMarkdown);
  const inlineCitationCount = inlineCitations.size;
  const referenceCount = references.count;
  const unresolvedCitationCount = Array.from(inlineCitations).filter(
    (citation) => !references.ids.has(citation),
  ).length;

  const isValid =
    (input.promptVersion < 6 || input.groundingStatus !== undefined) &&
    missingHeadings.length === 0 &&
    underDepthDetails.length === 0 &&
    wordCount >= qualityProfile.minWords &&
    inlineCitationCount >= qualityProfile.minInlineCitations &&
    referenceCount >= qualityProfile.minReferences &&
    (!qualityProfile.enforceCitationIntegrity ||
      (unresolvedCitationCount === 0 &&
        references.invalidUrlCount === 0 &&
        references.duplicateCount === 0));

  return {
    isValid,
    wordCount,
    inlineCitationCount,
    referenceCount,
    unresolvedCitationCount,
    invalidReferenceUrlCount: references.invalidUrlCount,
    duplicateReferenceCount: references.duplicateCount,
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
    quality.sectionCoverage.underDepthDetails.length * 200 -
    quality.unresolvedCitationCount * 2_000 -
    quality.invalidReferenceUrlCount * 2_000 -
    quality.duplicateReferenceCount * 2_000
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
    `- Unresolved inline citations: ${quality.unresolvedCitationCount} (required 0)`,
    `- References without a safe direct HTTPS URL: ${quality.invalidReferenceUrlCount} (required 0)`,
    `- Duplicate reference numbers: ${quality.duplicateReferenceCount} (required 0)`,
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
      unresolvedCitationCount: input.quality.unresolvedCitationCount,
      invalidReferenceUrlCount: input.quality.invalidReferenceUrlCount,
      duplicateReferenceCount: input.quality.duplicateReferenceCount,
      wordCount: input.quality.wordCount,
    },
    traceId: input.taskId,
    requestId: input.requestId,
  });
}

export async function ensureMolecularTumorBoardReportQuality(input: {
  taskId: string;
  generateReport: (prompt: string) => Promise<string>;
  language: LanguageCode;
  promptVersion: number;
  originalPrompt: string;
  initialReport: string;
  logger: LoggerLike;
  metrics: MetricsDispatcher;
  requestId: string;
}): Promise<MolecularTumorBoardQualityResolution> {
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
      unresolvedCitationCount: initialQuality.unresolvedCitationCount,
      invalidReferenceUrlCount: initialQuality.invalidReferenceUrlCount,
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

    const regeneratedReport = await input.generateReport(correctionPrompt);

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
          unresolvedCitationCount: selectedQuality.unresolvedCitationCount,
          invalidReferenceUrlCount: selectedQuality.invalidReferenceUrlCount,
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
