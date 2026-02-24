import {
  getNccnGuideline,
  listNccnGuidelines,
  type NccnGuidelineSummary,
  type NccnGuidelineView,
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
