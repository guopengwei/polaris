export function estimateTokenCount(text: string | null | undefined) {
  if (!text) return null;
  const words = text.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words * 1.3));
}

export function estimateTokenUsage(text: string | null | undefined) {
  return estimateTokenCount(text) ?? 0;
}
