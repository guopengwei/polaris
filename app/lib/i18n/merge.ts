import type { DeepPartial } from "./types";

export function mergeDictionaries<T extends object>(
  base: T,
  override: DeepPartial<T>,
): T {
  if (Array.isArray(base) && Array.isArray(override)) {
    return (override.length ? override : base) as T;
  }

  if (Array.isArray(base)) {
    return base;
  }

  if (Array.isArray(override)) {
    return override as T;
  }

  const result: Record<string, unknown> = {
    ...(base as Record<string, unknown>),
  };

  for (const key of Object.keys(base as Record<string, unknown>)) {
    const baseValue = (base as Record<string, unknown>)[key];
    const overrideValue = (override as Record<string, unknown>)[key];

    if (overrideValue === undefined) {
      result[key] = baseValue;
      continue;
    }

    if (
      baseValue &&
      overrideValue &&
      typeof baseValue === "object" &&
      typeof overrideValue === "object"
    ) {
      result[key] = mergeDictionaries(
        baseValue as Record<string, unknown>,
        overrideValue as Record<string, unknown>,
      );
      continue;
    }

    result[key] = overrideValue;
  }

  for (const key of Object.keys(override as Record<string, unknown>)) {
    if (!(key in result)) {
      result[key] = (override as Record<string, unknown>)[key];
    }
  }

  return result as T;
}
