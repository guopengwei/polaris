import { resolveGuidelinePromptContext } from "~/lib/guidelines/nccn-data.server";
import caregiverGuideMarkdown from "../../config/careguide.md";

export const MAX_GUIDELINE_CONTENT_CHARS = 20_000;

export function resolveCaregiverGuideContent(): string {
  return caregiverGuideMarkdown.trim();
}

export function resolveGuidelineContent(guidelineId: string): string | null {
  return resolveGuidelinePromptContext(
    guidelineId,
    MAX_GUIDELINE_CONTENT_CHARS,
  );
}
