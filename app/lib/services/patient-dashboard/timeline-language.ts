import { z } from "zod";
import type { LanguageCode } from "~/lib/i18n/types";

const translationSchema = z.object({
  sourceTitle: z.string(),
  sourceDescription: z.string(),
  title: z.string().min(1),
  description: z.string(),
  automatedTranslation: z.literal(true),
  generatedAt: z.string(),
});

/** A display derivative never replaces the source narrative or clinical dates. */
export function getTimelineDisplayText(
  row: { title: string; description: string; metadata: string | null },
  language: LanguageCode,
) {
  const original = { title: row.title, description: row.description };
  try {
    const metadata = JSON.parse(row.metadata ?? "{}");
    const parsed = translationSchema.safeParse(
      metadata?.displayTranslations?.[language],
    );
    if (
      !parsed.success ||
      parsed.data.sourceTitle !== row.title ||
      parsed.data.sourceDescription !== row.description
    )
      return original;
    return {
      title: parsed.data.title,
      description: parsed.data.description,
      automatedTranslation: true as const,
    };
  } catch {
    return original;
  }
}
