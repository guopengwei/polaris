type R2Reader = Pick<R2Bucket, "get">;
type R2Writer = Pick<R2Bucket, "delete" | "put">;
type R2Deleter = Pick<R2Bucket, "delete">;

export type InsightArtifactExtension = "md" | "txt";

export type InsightTextArtifactReferences = {
  markdownStorageKey: string | null;
  extractedTextStorageKey: string | null;
};

export type InsightTextArtifactPayload = {
  markdown: string | null;
  extractedText: string | null;
};

export function buildDocumentInsightArtifactKey(input: {
  patientId: string;
  documentId: string;
  jobId: string;
  revisionId?: string | null;
  extension: InsightArtifactExtension;
}) {
  const artifactId = input.revisionId
    ? `${input.jobId}/${input.revisionId}`
    : input.jobId;
  return `insights/${input.patientId}/${input.documentId}/${artifactId}.${input.extension}`;
}

export async function writeInsightTextArtifacts(input: {
  r2: R2Writer;
  patientId: string;
  documentId: string;
  jobId: string;
  revisionId?: string;
  markdown?: string | null;
  extractedText?: string | null;
}): Promise<InsightTextArtifactReferences> {
  const revisionId = input.revisionId ?? createArtifactRevisionId();
  const result: InsightTextArtifactReferences = {
    markdownStorageKey: null,
    extractedTextStorageKey: null,
  };
  const written: InsightTextArtifactReferences = {
    markdownStorageKey: null,
    extractedTextStorageKey: null,
  };

  try {
    if (input.markdown != null) {
      result.markdownStorageKey = buildDocumentInsightArtifactKey({
        patientId: input.patientId,
        documentId: input.documentId,
        jobId: input.jobId,
        revisionId,
        extension: "md",
      });
      await input.r2.put(result.markdownStorageKey, input.markdown, {
        httpMetadata: { contentType: "text/markdown; charset=utf-8" },
      });
      written.markdownStorageKey = result.markdownStorageKey;
    }

    if (input.extractedText != null) {
      result.extractedTextStorageKey = buildDocumentInsightArtifactKey({
        patientId: input.patientId,
        documentId: input.documentId,
        jobId: input.jobId,
        revisionId,
        extension: "txt",
      });
      await input.r2.put(result.extractedTextStorageKey, input.extractedText, {
        httpMetadata: { contentType: "text/plain; charset=utf-8" },
      });
      written.extractedTextStorageKey = result.extractedTextStorageKey;
    }
  } catch (error) {
    await deleteInsightTextArtifacts({
      r2: input.r2,
      references: written,
    }).catch(() => undefined);
    throw error;
  }

  return result;
}

function createArtifactRevisionId() {
  return crypto.randomUUID();
}

const INSIGHT_ARTIFACT_READ_TIMEOUT_MS = 8_000;

function withTimeout<T>(promise: Promise<T>, ms: number, message: string) {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function readInsightTextArtifact(
  r2: R2Reader,
  storageKey: string,
): Promise<string | null> {
  const object = await withTimeout(
    r2.get(storageKey),
    INSIGHT_ARTIFACT_READ_TIMEOUT_MS,
    `Timed out reading insight artifact ${storageKey} from R2`,
  );
  if (!object) return null;
  return withTimeout(
    object.text(),
    INSIGHT_ARTIFACT_READ_TIMEOUT_MS,
    `Timed out streaming insight artifact ${storageKey} from R2`,
  );
}

export async function readInsightTextArtifacts(input: {
  r2: R2Reader;
  insight: InsightTextArtifactPayload & InsightTextArtifactReferences;
}): Promise<InsightTextArtifactPayload> {
  const [markdown, extractedText] = await Promise.all([
    input.insight.markdownStorageKey
      ? readInsightTextArtifact(input.r2, input.insight.markdownStorageKey)
      : Promise.resolve(null),
    input.insight.extractedTextStorageKey
      ? readInsightTextArtifact(input.r2, input.insight.extractedTextStorageKey)
      : Promise.resolve(null),
  ]);

  return {
    markdown: markdown ?? input.insight.markdown,
    extractedText: extractedText ?? input.insight.extractedText,
  };
}

export async function deleteInsightTextArtifacts(input: {
  r2: R2Deleter;
  references: InsightTextArtifactReferences;
}) {
  await Promise.all(
    [
      input.references.markdownStorageKey,
      input.references.extractedTextStorageKey,
    ].map((key) => (key ? input.r2.delete(key) : Promise.resolve())),
  );
}

export async function deleteReplacedInsightTextArtifacts(input: {
  r2: R2Deleter;
  previous: InsightTextArtifactReferences;
  next: InsightTextArtifactReferences;
}) {
  const nextKeys = new Set([
    input.next.markdownStorageKey,
    input.next.extractedTextStorageKey,
  ]);

  await deleteInsightTextArtifacts({
    r2: input.r2,
    references: {
      markdownStorageKey:
        input.previous.markdownStorageKey &&
        !nextKeys.has(input.previous.markdownStorageKey)
          ? input.previous.markdownStorageKey
          : null,
      extractedTextStorageKey:
        input.previous.extractedTextStorageKey &&
        !nextKeys.has(input.previous.extractedTextStorageKey)
          ? input.previous.extractedTextStorageKey
          : null,
    },
  });
}
