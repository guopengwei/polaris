/** Every execution owns one publish-once artifact; retries share its identity. */
export function analysisArtifactId(
  engine: "guideline" | "second_opinion",
  executionId?: string,
) {
  return `${engine}:${executionId ?? crypto.randomUUID()}`;
}
