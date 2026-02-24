import { resolveGuidelinePromptContext } from "~/lib/guidelines/nccn-data.server";

export const MAX_GUIDELINE_CONTENT_CHARS = 20_000;

export function resolveGuidelineContent(guidelineId: string): string | null {
  return resolveGuidelinePromptContext(
    guidelineId,
    MAX_GUIDELINE_CONTENT_CHARS,
  );
}
