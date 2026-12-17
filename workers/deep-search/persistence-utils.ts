export function resolveD1Changes(result: unknown): number | null {
  if (!result || typeof result !== "object") {
    return null;
  }

  const meta = (result as { meta?: unknown }).meta;
  if (meta && typeof meta === "object") {
    const changes = (meta as { changes?: unknown }).changes;
    if (typeof changes === "number" && Number.isFinite(changes)) {
      return changes;
    }
  }

  const directChanges = (result as { changes?: unknown }).changes;
  if (typeof directChanges === "number" && Number.isFinite(directChanges)) {
    return directChanges;
  }

  return null;
}

export function safeJson(value: string | null | undefined) {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Record<string, unknown>;
    if (parsed && typeof parsed === "object") {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function parseDate(input: string | undefined | null): Date | null {
  if (!input) return null;
  const parsed = Date.parse(input);
  if (Number.isNaN(parsed)) {
    return null;
  }
  return new Date(parsed);
}
