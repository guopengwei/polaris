export function safeParseObject(
  value: string | null | undefined,
): Record<string, unknown> | null {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(value) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // noop
  }

  return null;
}

export async function queryInBatches<T>(
  ids: string[],
  queryFn: (batch: string[]) => Promise<T[]>,
  batchSize = 500,
): Promise<T[]> {
  if (!Number.isInteger(batchSize) || batchSize < 1) {
    throw new Error("batchSize must be a positive integer");
  }

  if (ids.length === 0) {
    return [];
  }

  const results: T[] = [];
  for (let index = 0; index < ids.length; index += batchSize) {
    const batch = ids.slice(index, index + batchSize);
    const rows = await queryFn(batch);
    results.push(...rows);
  }
  return results;
}
