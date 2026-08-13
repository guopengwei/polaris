import { NCCN_MARKDOWN_FILES } from "../../../config/NCCN/catalog";
import {
  getGuidelineAliasSearchPhrases,
  resolveCanonicalGuidelineId,
} from "./nccn-aliases";

export type NccnGuidelineSection = {
  heading: string;
  content: string;
};

export type NccnGuidelineSections = {
  keyPoints?: NccnGuidelineSection;
  questionsToAsk?: NccnGuidelineSection;
  glossary?: NccnGuidelineSection;
  diseaseScope?: NccnGuidelineSection;
  initialEvaluation?: NccnGuidelineSection;
  staging?: NccnGuidelineSection;
  biomarkers?: NccnGuidelineSection;
  treatment?: NccnGuidelineSection;
  supportiveCare?: NccnGuidelineSection;
  followUp?: NccnGuidelineSection;
};

export type NccnGuidelineReference = {
  id: string;
  title: string;
  heading: string | null;
  version: string | null;
  updatedAt: string | null;
  chapterTitles: string[];
  markdown: string;
  sections: NccnGuidelineSections;
  referenceSections: NccnGuidelineSection[];
};

export type NccnGuidelineView = {
  id: string;
  title: string;
  heading: string | null;
  version: string | null;
  updatedAt: string | null;
  sections: NccnGuidelineSections;
  referenceSections: NccnGuidelineSection[];
};

export type NccnGuidelineSummary = {
  id: string;
  title: string;
  version: string | null;
  updatedAt: string | null;
  metaLabel: string | null;
};

type GuidelineFileEntry = {
  fileName: string;
  content: string;
};

const GUIDELINE_FILES: GuidelineFileEntry[] = [...NCCN_MARKDOWN_FILES].sort(
  (left, right) => left.fileName.localeCompare(right.fileName),
);

function parseHeading(markdown: string) {
  const lines = markdown.split(/\r?\n/);
  const headingLine = lines.find((line) => line.trim().startsWith("# "));
  const heading = headingLine?.replace(/^#\s+/, "").trim() ?? null;
  const sourceLine =
    lines.find((line) => line.trim().toLowerCase().startsWith("source:")) ??
    null;
  const sourceMeta = parseSourceMetadata(sourceLine);

  if (!heading) {
    return {
      heading: null,
      title: "",
      version: sourceMeta.version,
      updatedAt: sourceMeta.updatedAt,
    };
  }

  const headingMeta = heading.match(
    /^(.*?)\s*-\s*Version\s*([^()]+)(?:\(([^)]+)\))?$/i,
  );
  if (headingMeta) {
    return {
      heading,
      title: headingMeta[1]?.trim() ?? heading,
      version: headingMeta[2]?.trim() ?? sourceMeta.version,
      updatedAt: headingMeta[3]?.trim() ?? sourceMeta.updatedAt,
    };
  }

  return {
    heading,
    title: heading,
    version: sourceMeta.version,
    updatedAt: sourceMeta.updatedAt,
  };
}

function parseSourceMetadata(sourceLine: string | null): {
  version: string | null;
  updatedAt: string | null;
} {
  if (!sourceLine) {
    return { version: null, updatedAt: null };
  }

  const source = sourceLine.replace(/^source:\s*/i, "").trim();
  const versionMatch = source.match(/\bVersion\s+([0-9]+(?:\.[0-9]+)*)/i);
  if (!versionMatch) {
    return { version: null, updatedAt: null };
  }
  const version = versionMatch[1]?.trim() ?? null;
  if (!version) return { version: null, updatedAt: null };

  const versionStart = versionMatch.index ?? source.indexOf(version);
  const versionEnd = versionStart + versionMatch[0].length;
  const afterVersion = source.slice(versionEnd);
  const dateMatch = afterVersion.match(
    /^\s*(?:,|[-\u2013\u2014]+)\s*(?:dated\s*)?([^.\n]+?)(?:\.|$)/i,
  );
  const updatedAt = dateMatch?.[1]?.trim() ?? null;

  return {
    version,
    updatedAt,
  };
}

function parseSections(markdown: string): NccnGuidelineSection[] {
  const lines = markdown.split(/\r?\n/);
  const headings: Array<{ title: string; line: number }> = [];
  lines.forEach((line, index) => {
    const match = line.match(/^(#{2,6})\s+(.+)$/);
    const title = match?.[2]?.trim();
    if (title) {
      headings.push({ title, line: index });
    }
  });

  return headings
    .map((heading, index) => {
      const start = heading.line + 1;
      const end = headings[index + 1]?.line ?? lines.length;
      const content = lines.slice(start, end).join("\n").trim();
      return { heading: heading.title, content };
    })
    .filter((section) => section.content.length > 0);
}

function parseTopLevelSections(markdown: string): NccnGuidelineSection[] {
  const lines = markdown.split(/\r?\n/);
  const headings: Array<{ title: string; line: number }> = [];
  lines.forEach((line, index) => {
    const match = line.match(/^##\s+(.+)$/);
    const title = match?.[1]?.trim();
    if (title) {
      headings.push({ title, line: index });
    }
  });

  return headings
    .map((heading, index) => {
      const start = heading.line + 1;
      const end = headings[index + 1]?.line ?? lines.length;
      const content = lines.slice(start, end).join("\n").trim();
      return { heading: heading.title, content };
    })
    .filter((section) => section.content.length > 0);
}

function pickSection(
  sections: NccnGuidelineSection[],
  matcher: RegExp,
  preferredMatcher?: RegExp,
): NccnGuidelineSection | undefined {
  const matches = sections.filter((section) => matcher.test(section.heading));
  if (matches.length === 0) return undefined;
  if (preferredMatcher) {
    const preferred = matches.find((section) =>
      preferredMatcher.test(section.heading),
    );
    if (preferred) return preferred;
  }
  return matches[0];
}

function parseChapterTitles(markdown: string): string[] {
  const lines = markdown.split(/\r?\n/);
  const chapterTitles = lines
    .map((line) => {
      const match = line.match(/^###\s+Chapter\s+\d+:\s*(.+)$/i);
      return match?.[1]?.trim() ?? null;
    })
    .filter((value): value is string => Boolean(value));

  if (chapterTitles.length > 0) {
    return chapterTitles;
  }

  return parseTopLevelSections(markdown).map((section) => section.heading);
}

function formatGuidelineMetaLabel(guideline: {
  version: string | null;
  updatedAt: string | null;
}): string | null {
  if (guideline.version && guideline.updatedAt) {
    return `Version ${guideline.version} (${guideline.updatedAt})`;
  }
  if (guideline.version) {
    return `Version ${guideline.version}`;
  }
  if (guideline.updatedAt) {
    return guideline.updatedAt;
  }
  return null;
}

function deriveStructuredSections(
  allSections: NccnGuidelineSection[],
  topLevelSections: NccnGuidelineSection[],
): NccnGuidelineSections {
  const structuredSource =
    topLevelSections.length > 0 ? topLevelSections : allSections;
  const keyPoints = pickSection(
    allSections,
    /key points/i,
    /all chapters|all chapter|all sections|all topics/i,
  );
  const questionsToAsk = pickSection(
    allSections,
    /questions to ask/i,
    /all chapters|all chapter|all sections|all topics/i,
  );
  const glossary = pickSection(allSections, /words to know|glossary/i);

  return {
    keyPoints,
    questionsToAsk,
    glossary,
    diseaseScope: pickSection(structuredSource, /\b(disease\s+scope|scope)\b/i),
    initialEvaluation: pickSection(
      structuredSource,
      /\b(initial|presentation|evaluation|workup|diagnos)\b/i,
      /\b(initial|workup|diagnos)\b/i,
    ),
    staging: pickSection(
      structuredSource,
      /\b(staging|risk stratification|resectability|risk groups?)\b/i,
    ),
    biomarkers: pickSection(
      structuredSource,
      /\b(biomarkers?|molecular|genomic|germline|pathology)\b/i,
      /\b(biomarkers?|molecular|germline)\b/i,
    ),
    treatment: pickSection(
      structuredSource,
      /\b(treatment|therapy|management|systemic)\b/i,
      /\b(primary treatment|treatment pathways|frontline|systemic therapy)\b/i,
    ),
    supportiveCare: pickSection(
      structuredSource,
      /\b(supportive|toxicity|safety|palliative|survivorship)\b/i,
    ),
    followUp: pickSection(
      structuredSource,
      /\b(surveillance|follow-up|follow up|monitoring|response assessment)\b/i,
    ),
  };
}

const NCCN_GUIDELINES: Record<string, NccnGuidelineReference> = {};

for (const entry of GUIDELINE_FILES) {
  const baseName = entry.fileName.replace(/\.md$/, "");
  const id = baseName;
  const parsed = parseHeading(entry.content);
  const allSections = parseSections(entry.content);
  const topLevelSections = parseTopLevelSections(entry.content);
  const sections = deriveStructuredSections(allSections, topLevelSections);
  const chapterTitles = parseChapterTitles(entry.content);
  const title =
    parsed.title && parsed.title.trim().split(/\s+/).length >= 2
      ? parsed.title
      : id;

  NCCN_GUIDELINES[id] = {
    id,
    title,
    heading: parsed.heading,
    version: parsed.version,
    updatedAt: parsed.updatedAt,
    chapterTitles,
    markdown: entry.content,
    sections,
    referenceSections: getNccnGuidelineReferenceSectionGroups({
      sections,
      topLevelSections,
    }),
  };
}

export const NCCN_GUIDELINE_IDS = Object.keys(NCCN_GUIDELINES).sort((a, b) =>
  a.localeCompare(b),
);

export function resolveCanonicalNccnGuidelineId(id: string): string | null {
  return resolveCanonicalGuidelineId(id, NCCN_GUIDELINE_IDS);
}

export function getNccnGuideline(id: string): NccnGuidelineReference | null {
  const canonicalId = resolveCanonicalNccnGuidelineId(id);
  if (!canonicalId) return null;
  return NCCN_GUIDELINES[canonicalId] ?? null;
}

export function listNccnGuidelines(): NccnGuidelineSummary[] {
  return Object.values(NCCN_GUIDELINES)
    .map((guideline) => ({
      id: guideline.id,
      title: guideline.title,
      version: guideline.version,
      updatedAt: guideline.updatedAt,
      metaLabel: formatGuidelineMetaLabel(guideline),
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function resolveGuidelinePromptContext(
  id: string,
  maxLength: number,
): string | null {
  const guideline = getNccnGuideline(id);
  if (!guideline) return null;
  const headerBlocks: string[] = [];
  headerBlocks.push(`# NCCN Guideline Reference: ${guideline.title}`);
  const meta = formatGuidelineMetaLabel(guideline);
  if (meta) {
    headerBlocks.push(`Version details: ${meta}`);
  }
  if (guideline.chapterTitles.length > 0) {
    headerBlocks.push("Clinician guideline section map:");
    headerBlocks.push(
      guideline.chapterTitles.map((title) => `- ${title}`).join("\n"),
    );
  }

  const contentSections =
    guideline.referenceSections.length > 0
      ? guideline.referenceSections
      : parseTopLevelSections(guideline.markdown);
  const full = [
    ...headerBlocks,
    ...contentSections.flatMap((section) => [
      `## ${section.heading}`,
      section.content,
    ]),
  ]
    .join("\n\n")
    .trim();
  if (full.length <= maxLength) return full;

  const header = headerBlocks.join("\n\n").trim();
  const headingChars = contentSections.reduce(
    (total, section) => total + section.heading.length + 8,
    0,
  );
  const separators = (headerBlocks.length + contentSections.length * 2) * 2;
  const contentBudget = Math.max(
    0,
    maxLength - header.length - headingChars - separators,
  );
  const perSectionBudget = Math.max(
    120,
    Math.floor(contentBudget / Math.max(contentSections.length, 1)),
  );
  const balanced = [
    header,
    ...contentSections.flatMap((section) => [
      `## ${section.heading}`,
      balancedClinicalExcerpt(section.content, perSectionBudget),
    ]),
  ]
    .join("\n\n")
    .trim();

  return balanced.slice(0, maxLength).trim();
}

function balancedClinicalExcerpt(content: string, maxLength: number): string {
  if (content.length <= maxLength) return content;
  const marker = "\n\n[section middle omitted]\n\n";
  const available = Math.max(0, maxLength - marker.length);
  const headLength = Math.ceil(available / 2);
  const tailLength = Math.floor(available / 2);
  return `${content.slice(0, headLength).trimEnd()}${marker}${content
    .slice(-tailLength)
    .trimStart()}`;
}

export function getNccnGuidelineAliasHints(id: string): string[] {
  const canonicalId = resolveCanonicalNccnGuidelineId(id);
  if (!canonicalId) return [];
  return getGuidelineAliasSearchPhrases(canonicalId);
}

export function getNccnGuidelineReferenceSectionGroups(
  guideline:
    | NccnGuidelineReference
    | {
        sections: NccnGuidelineSections;
        topLevelSections?: NccnGuidelineSection[];
      },
): NccnGuidelineSection[] {
  const sections = guideline.sections;
  const topLevelSections =
    "topLevelSections" in guideline ? guideline.topLevelSections : undefined;
  const ordered = [
    sections.keyPoints,
    sections.diseaseScope,
    sections.initialEvaluation,
    sections.staging,
    sections.biomarkers,
    sections.treatment,
    sections.supportiveCare,
    sections.followUp,
    sections.questionsToAsk,
    sections.glossary,
  ];
  const selected = dedupeSections(ordered);
  if (selected.length > 0) return selected;
  return dedupeSections(topLevelSections ?? []);
}

function dedupeSections(
  sections: Array<NccnGuidelineSection | undefined>,
): NccnGuidelineSection[] {
  const selected: NccnGuidelineSection[] = [];
  const seen = new Set<string>();
  for (const section of sections) {
    if (!section || seen.has(section.heading)) continue;
    seen.add(section.heading);
    selected.push(section);
  }
  return selected;
}
