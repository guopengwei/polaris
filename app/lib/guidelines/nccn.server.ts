import {
  getNccnGuideline,
  getNccnGuidelineAliasHints,
  listNccnGuidelines,
  type NccnGuidelineSummary,
  type NccnGuidelineView,
  resolveCanonicalNccnGuidelineId,
} from "./nccn-data.server";

let cachedGuidelineIds: string[] | null = null;
let cachedSummaries: NccnGuidelineSummary[] | null = null;

export function getNccnGuidelineIds() {
  if (!cachedGuidelineIds) {
    cachedGuidelineIds = listNccnGuidelines().map((guideline) => guideline.id);
  }
  return cachedGuidelineIds;
}

export function getNccnGuidelineSummaries(): NccnGuidelineSummary[] {
  if (!cachedSummaries) {
    cachedSummaries = listNccnGuidelines();
  }
  return cachedSummaries;
}

export function getNccnGuidelineReference(
  guidelineId: string,
): NccnGuidelineView | null {
  const guideline = getNccnGuideline(guidelineId);
  if (!guideline) return null;
  const {
    chapterTitles: _chapterTitles,
    markdown: _markdown,
    ...rest
  } = guideline;
  return rest;
}

export function resolveNccnGuidelineId(guidelineId: string): string | null {
  return resolveCanonicalNccnGuidelineId(guidelineId);
}

export function getNccnGuidelineAliases(guidelineId: string): string[] {
  return getNccnGuidelineAliasHints(guidelineId);
}
