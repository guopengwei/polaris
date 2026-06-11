export function safeParseJson<T = unknown>(
  value: string | null | undefined,
): T | null {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export function safeParseObject(
  value: string | null | undefined,
): Record<string, unknown> | null {
  const parsed = safeParseJson<unknown>(value);

  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    return parsed as Record<string, unknown>;
  }

  return null;
}
