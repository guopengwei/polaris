import { z } from "zod/v3";
import {
  mtbDiscussionItemSchema,
  mtbSummarySchema,
  mtbTierSchema,
} from "~/lib/analysis-report/mtb-result";

export const mtbInterpretationSchema = z
  .object({
    summary: mtbSummarySchema,
    alterations: z
      .array(
        z
          .object({
            id: z.string(),
            tier: mtbTierSchema,
            clinicalNotes: z.array(z.string().trim().min(1).max(4000)).max(30),
          })
          .strict(),
      )
      .max(100),
    discussionItems: z.array(mtbDiscussionItemSchema).max(50),
    limitations: z.array(z.string().trim().min(1).max(4000)).min(1).max(30),
  })
  .strict();
export type MtbInterpretation = z.infer<typeof mtbInterpretationSchema>;

export async function runMtbInterpretation(input: {
  prompt: string;
  generateReport: (prompt: string) => Promise<string>;
}): Promise<MtbInterpretation | null> {
  try {
    const response = (await input.generateReport(input.prompt))
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");
    const parsed = mtbInterpretationSchema.safeParse(JSON.parse(response));
    return parsed.success ? parsed.data : null;
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError")
      throw error;
    // Interpretation is optional; the source-bound extraction can still publish.
    return null;
  }
}

/** Cache failed parses too: a source-bound fallback must not re-bill on retry. */
export async function resolveCachedMtbInterpretation(input: {
  digest: string;
  cachedDigest?: string;
  cached: unknown;
  generate: () => Promise<MtbInterpretation | null>;
}) {
  const parsed = mtbInterpretationSchema.safeParse(input.cached);
  if (
    input.digest === input.cachedDigest &&
    (input.cached === null || parsed.success)
  )
    return parsed.success ? parsed.data : null;
  return input.generate();
}
