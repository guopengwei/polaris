export type MolecularTumorBoardSectionsCopy = {
  executive: string;
  variants: string;
  pathway: string;
  therapeutic: string;
  immunotherapy: string;
  cellTherapy: string;
  hereditary: string;
  references: string;
  patientBottomLine: string;
  caseFacts: string;
  keyTakeaways: string;
  variantInterpretation: string;
  trials: string;
  nextSteps: string;
  uncertainty: string;
};

export type MolecularTumorBoardSectionsShortCopy = {
  executive: string;
  variants: string;
  pathway: string;
  therapeutic: string;
  immunotherapy: string;
  cellTherapy: string;
  hereditary: string;
  references: string;
  patientBottomLine: string;
  caseFacts: string;
  keyTakeaways: string;
  variantInterpretation: string;
  trials: string;
  nextSteps: string;
  uncertainty: string;
};

export type MolecularTumorBoardReportTab = {
  value: string;
  label: string;
  markdown: string;
};

export type MolecularTumorBoardReportTabWithShortLabel =
  MolecularTumorBoardReportTab & {
    shortLabel: string;
  };

type MarkdownSection = {
  title: string;
  markdown: string;
};

type PromptSectionTab = MolecularTumorBoardReportTab;

export function buildMolecularTumorBoardReportTabs(input: {
  reportMarkdown: string;
  sections: MolecularTumorBoardSectionsCopy;
  sectionsShort: MolecularTumorBoardSectionsShortCopy;
}): MolecularTumorBoardReportTabWithShortLabel[] {
  const sections = parseMarkdownSections(input.reportMarkdown);
  const tabs = mapMolecularTumorBoardPromptSections(sections, input.sections);

  return tabs.map((tab) => ({
    ...tab,
    shortLabel: resolveMolecularTumorBoardTabShortLabel({
      value: tab.value,
      fallbackLabel: tab.label,
      sectionsShort: input.sectionsShort,
    }),
  }));
}

export function resolveMolecularTumorBoardInitialSection(input: {
  reportTabs: MolecularTumorBoardReportTabWithShortLabel[];
  sectionParam: string | null;
  defaultSection?: string;
}): string {
  const defaultSection = input.defaultSection ?? "patient-bottom-line";

  if (
    input.sectionParam &&
    input.reportTabs.some((tab) => tab.value === input.sectionParam)
  ) {
    return input.sectionParam;
  }

  if (input.reportTabs.some((tab) => tab.value === defaultSection)) {
    return defaultSection;
  }

  return input.reportTabs[0]?.value ?? defaultSection;
}

export function findMolecularTumorBoardTabMarkdown(
  reportTabs: MolecularTumorBoardReportTabWithShortLabel[],
  preferredValues: string[],
): string | null {
  return (
    reportTabs.find((tab) => preferredValues.includes(tab.value))?.markdown ??
    null
  );
}

function parseMarkdownSections(markdown: string): MarkdownSection[] {
  const headingLevel = resolveMarkdownHeadingLevel(markdown);
  if (!headingLevel) return [];

  const headingPrefix = "#".repeat(headingLevel);
  const headingRegex = new RegExp(`^\\s*${headingPrefix}(?!#)\\s+(.*)$`);
  const lines = markdown.split(/\r?\n/);

  const sections: { title: string; lines: string[] }[] = [];
  let current: { title: string; lines: string[] } | null = null;

  for (const line of lines) {
    const match = headingRegex.exec(line);
    if (match) {
      if (current) sections.push(current);
      current = { title: match[1]?.trim() ?? "", lines: [] };
      continue;
    }
    if (current) current.lines.push(line);
  }

  if (current) sections.push(current);

  return sections
    .map((section) => ({
      title: section.title,
      markdown: section.lines.join("\n").trim(),
    }))
    .filter((section) => section.title && section.markdown.trim().length > 0);
}

function resolveMarkdownHeadingLevel(markdown: string): number | null {
  if (/^\s*##(?!#)\s+/m.test(markdown)) return 2;
  if (/^\s*###(?!#)\s+/m.test(markdown)) return 3;
  return null;
}

function normalizeMarkdownHeading(title: string) {
  return title
    .toLowerCase()
    .replaceAll(/[\\*_`~]/g, "")
    .replaceAll(/^\s*\d+\s*[.)-]\s*/g, "")
    .replaceAll(/\s+/g, " ")
    .trim();
}

type PromptSectionDefinition = {
  value: PromptSectionTab["value"];
  fallbackLabel: string;
  patterns: string[];
  sectionNumber: number;
};

function mapMolecularTumorBoardPromptSections(
  sections: MarkdownSection[],
  sectionsT: MolecularTumorBoardSectionsCopy,
): PromptSectionTab[] {
  if (sections.length === 0) return [];

  const normalizedTitles = sections.map((section) =>
    normalizeMarkdownHeading(section.title),
  );
  const sectionNumbers = sections.map((section) =>
    parseSectionNumber(section.title),
  );

  const promptSections = resolvePromptSectionDefinitions({
    normalizedTitles,
    sectionNumbers,
    sectionsT,
  });

  const usedValues = new Set<string>();

  return sections.map((section, index) => {
    const normalizedTitle = normalizedTitles[index] ?? "";
    const sectionNumber = sectionNumbers[index] ?? null;

    const matchedDef = promptSections.find((sectionDef) =>
      matchesSectionDefinition({ sectionDef, sectionNumber, normalizedTitle }),
    );

    const resolvedValue = ensureUniqueSectionValue({
      usedValues,
      preferredValue:
        matchedDef?.value ?? createUnknownSectionValue(section.title, index),
    });

    const label =
      stripSectionNumber(section.title).trim() ||
      matchedDef?.fallbackLabel ||
      section.title;

    return {
      value: resolvedValue,
      label,
      markdown: section.markdown,
    };
  });
}

function resolvePromptSectionDefinitions(input: {
  normalizedTitles: string[];
  sectionNumbers: Array<number | null>;
  sectionsT: MolecularTumorBoardSectionsCopy;
}): PromptSectionDefinition[] {
  const numericSectionNumbers = input.sectionNumbers.filter(
    (sectionNumber): sectionNumber is number => sectionNumber != null,
  );
  const maxSectionNumber =
    numericSectionNumbers.length > 0 ? Math.max(...numericSectionNumbers) : 0;

  const usesPromptV5 =
    maxSectionNumber >= 13 ||
    input.normalizedTitles.some((title) =>
      title.includes("patient-friendly bottom line"),
    );
  const usesPromptV4 =
    maxSectionNumber >= 8 ||
    input.normalizedTitles.some(
      (title) =>
        title.includes("executive clinical summary") ||
        title.includes("variant analysis"),
    );

  if (usesPromptV5) {
    return [
      {
        value: "patient-bottom-line",
        fallbackLabel: input.sectionsT.patientBottomLine,
        patterns: ["patient-friendly bottom line", "bottom line"],
        sectionNumber: 1,
      },
      {
        value: "case-facts",
        fallbackLabel: input.sectionsT.caseFacts,
        patterns: ["what we read in your reports", "facts only"],
        sectionNumber: 2,
      },
      {
        value: "takeaways",
        fallbackLabel: input.sectionsT.keyTakeaways,
        patterns: ["key takeaways", "what matters most right now"],
        sectionNumber: 3,
      },
      {
        value: "variant-interpretation",
        fallbackLabel: input.sectionsT.variantInterpretation,
        patterns: ["variant-by-variant interpretation", "per alteration"],
        sectionNumber: 4,
      },
      {
        value: "pathway-analysis",
        fallbackLabel: input.sectionsT.pathway,
        patterns: ["pathways and tumor biology", "pathway"],
        sectionNumber: 5,
      },
      {
        value: "therapeutic",
        fallbackLabel: input.sectionsT.therapeutic,
        patterns: ["treatment implications", "therapeutic"],
        sectionNumber: 6,
      },
      {
        value: "immunotherapy",
        fallbackLabel: input.sectionsT.immunotherapy,
        patterns: ["immunotherapy assessment", "immunotherapy"],
        sectionNumber: 7,
      },
      {
        value: "cell-therapy",
        fallbackLabel: input.sectionsT.cellTherapy,
        patterns: ["cell therapy assessment", "cell therapy"],
        sectionNumber: 8,
      },
      {
        value: "hereditary",
        fallbackLabel: input.sectionsT.hereditary,
        patterns: ["hereditary", "germline"],
        sectionNumber: 9,
      },
      {
        value: "trials",
        fallbackLabel: input.sectionsT.trials,
        patterns: ["clinical trials", "trial"],
        sectionNumber: 10,
      },
      {
        value: "next-steps",
        fallbackLabel: input.sectionsT.nextSteps,
        patterns: ["suggested next steps", "questions for your care team"],
        sectionNumber: 11,
      },
      {
        value: "uncertainty",
        fallbackLabel: input.sectionsT.uncertainty,
        patterns: ["missing data", "uncertainty"],
        sectionNumber: 12,
      },
      {
        value: "references",
        fallbackLabel: input.sectionsT.references,
        patterns: ["references", "citations", "sources"],
        sectionNumber: 13,
      },
    ];
  }

  if (usesPromptV4) {
    return [
      {
        value: "executive",
        fallbackLabel: input.sectionsT.executive,
        patterns: [
          "executive clinical summary",
          "executive summary",
          "clinical summary",
        ],
        sectionNumber: 1,
      },
      {
        value: "variants",
        fallbackLabel: input.sectionsT.variants,
        patterns: [
          "variant analysis",
          "biological significance",
          "variant",
          "mutation",
        ],
        sectionNumber: 2,
      },
      {
        value: "pathway-analysis",
        fallbackLabel: input.sectionsT.pathway,
        patterns: ["pathway analysis", "pathway", "oncogenic pathway"],
        sectionNumber: 3,
      },
      {
        value: "therapeutic",
        fallbackLabel: input.sectionsT.therapeutic,
        patterns: [
          "therapeutic implications",
          "therapeutic",
          "therapy",
          "treatment",
        ],
        sectionNumber: 4,
      },
      {
        value: "immunotherapy",
        fallbackLabel: input.sectionsT.immunotherapy,
        patterns: [
          "immunotherapy assessment",
          "immunotherapy",
          "immune checkpoint",
          "ici",
        ],
        sectionNumber: 5,
      },
      {
        value: "cell-therapy",
        fallbackLabel: input.sectionsT.cellTherapy,
        patterns: [
          "cell therapy assessment",
          "cell therapy",
          "car-t",
          "car-nk",
          "tcr-t",
        ],
        sectionNumber: 6,
      },
      {
        value: "hereditary",
        fallbackLabel: input.sectionsT.hereditary,
        patterns: [
          "hereditary cancer risk",
          "hereditary",
          "germline",
          "genetic counseling",
        ],
        sectionNumber: 7,
      },
      {
        value: "references",
        fallbackLabel: input.sectionsT.references,
        patterns: ["references", "reference", "citations", "sources"],
        sectionNumber: 8,
      },
    ];
  }

  return [
    {
      value: "references",
      fallbackLabel: input.sectionsT.references,
      patterns: ["references", "reference", "citations", "sources"],
      sectionNumber: 0,
    },
  ];
}

function matchesSectionDefinition(input: {
  sectionDef: PromptSectionDefinition;
  sectionNumber: number | null;
  normalizedTitle: string;
}) {
  if (input.sectionNumber != null && input.sectionDef.sectionNumber > 0) {
    return input.sectionDef.sectionNumber === input.sectionNumber;
  }

  return input.sectionDef.patterns.some((pattern) =>
    input.normalizedTitle.includes(pattern),
  );
}

function createUnknownSectionValue(title: string, index: number) {
  const slug = stripSectionNumber(title)
    .toLowerCase()
    .replaceAll(/[*_`~]/g, "")
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-+|-+$/g, "")
    .trim();

  if (!slug) return `section-${index + 1}`;
  return `section-${slug}`;
}

function ensureUniqueSectionValue(input: {
  usedValues: Set<string>;
  preferredValue: string;
}) {
  if (!input.usedValues.has(input.preferredValue)) {
    input.usedValues.add(input.preferredValue);
    return input.preferredValue;
  }

  let suffix = 2;
  while (input.usedValues.has(`${input.preferredValue}-${suffix}`)) {
    suffix += 1;
  }

  const resolved = `${input.preferredValue}-${suffix}`;
  input.usedValues.add(resolved);
  return resolved;
}

function stripSectionNumber(title: string) {
  return title.replace(/^\s*\d+\s*[.)-]\s*/g, "");
}

function parseSectionNumber(title: string): number | null {
  const match = title.match(/^\s*(\d+)\s*[.)-]\s*/);
  if (!match) return null;
  const parsed = Number.parseInt(match[1] ?? "", 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function resolveMolecularTumorBoardTabShortLabel(input: {
  value: string;
  fallbackLabel: string;
  sectionsShort: MolecularTumorBoardSectionsShortCopy;
}): string {
  if (input.value === "patient-bottom-line")
    return input.sectionsShort.patientBottomLine;
  if (input.value === "case-facts") return input.sectionsShort.caseFacts;
  if (input.value === "takeaways") return input.sectionsShort.keyTakeaways;
  if (input.value === "variant-interpretation")
    return input.sectionsShort.variantInterpretation;
  if (input.value === "trials") return input.sectionsShort.trials;
  if (input.value === "next-steps") return input.sectionsShort.nextSteps;
  if (input.value === "uncertainty") return input.sectionsShort.uncertainty;

  if (input.value === "executive") return input.sectionsShort.executive;
  if (input.value === "variants") return input.sectionsShort.variants;
  if (input.value === "pathway-analysis") return input.sectionsShort.pathway;
  if (input.value === "therapeutic") return input.sectionsShort.therapeutic;
  if (input.value === "immunotherapy") return input.sectionsShort.immunotherapy;
  if (input.value === "cell-therapy") return input.sectionsShort.cellTherapy;
  if (input.value === "hereditary") return input.sectionsShort.hereditary;
  if (input.value === "references") return input.sectionsShort.references;

  return input.fallbackLabel;
}
