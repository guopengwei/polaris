export type DocumentOperation =
  | "file_upload"
  | "file_activation"
  | "transcription"
  | "structured_extraction"
  | "date_repair"
  | "publication";
export type DocumentOperationObserver = (sample: {
  stage: DocumentOperation;
  model: string;
  attempt: number;
  durationMs: number;
  outcome: "success" | "failed";
}) => void;

export async function measureDocumentOperation<T>(
  observe: DocumentOperationObserver | undefined,
  stage: DocumentOperation,
  model: string,
  attempt: number,
  execute: () => Promise<T>,
): Promise<T> {
  const startedAt = Date.now();
  let outcome: "success" | "failed" = "failed";
  try {
    const value = await execute();
    outcome = "success";
    return value;
  } finally {
    observe?.({
      stage,
      model,
      attempt,
      outcome,
      durationMs: Date.now() - startedAt,
    });
  }
}
