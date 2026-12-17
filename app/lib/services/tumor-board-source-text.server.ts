import { readInsightTextArtifacts } from "~/lib/documents/insight-artifacts";

export class TumorBoardSourceUnavailable extends Error {
  constructor() {
    super("molecular_tumor_board_sources_unreadable");
  }
}

/**
 * Missing insight/empty legacy text is absence. A promised artifact that
 * cannot be read is uncertainty: don't rank older documents in its place.
 * Both attempts use the same captured pointers, never "latest" again.
 */
export async function readTumorBoardSourceText({
  r2,
  insight,
}: Parameters<typeof readInsightTextArtifacts>[0]): Promise<string | null> {
  const pinned = {
    ...insight,
    markdown: insight.markdownStorageKey ? null : insight.markdown,
    extractedText: insight.extractedTextStorageKey
      ? null
      : insight.extractedText,
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const text = await readInsightTextArtifacts({ r2, insight: pinned });
      if (
        (pinned.markdownStorageKey && !text.markdown?.trim()) ||
        (pinned.extractedTextStorageKey && !text.extractedText?.trim())
      )
        continue;
      return text.markdown?.trim() || text.extractedText?.trim() || null;
    } catch {
      // Do not expose storage keys or provider errors to the reviewer.
    }
  }
  throw new TumorBoardSourceUnavailable();
}
