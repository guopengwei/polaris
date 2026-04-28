import type { GuidelineAnalysisAudience } from "@workers/guideline/types";
import { resolveGuidelinePromptContext } from "~/lib/guidelines/nccn-data.server";
import caregiverGuideMarkdown from "../../config/careguide.md";

export const MAX_GUIDELINE_CONTENT_CHARS = 20_000;
const MAX_CAREGIVER_GUIDELINE_CONTENT_CHARS = 38_000;

export function resolveCaregiverGuideContent(): string {
  return caregiverGuideMarkdown.trim();
}

export function resolveGuidelineContent(
  guidelineId: string,
  audience: GuidelineAnalysisAudience = "patient",
): string | null {
  const guidelineContent = resolveGuidelinePromptContext(
    guidelineId,
    MAX_GUIDELINE_CONTENT_CHARS,
  );
  if (!guidelineContent) return null;

  if (audience !== "caregiver") {
    return guidelineContent;
  }

  return [
    guidelineContent,
    "# NCCN Supportive Caregiver Guide",
    resolveCaregiverGuideContent(),
  ]
    .join("\n\n")
    .slice(0, MAX_CAREGIVER_GUIDELINE_CONTENT_CHARS);
}
