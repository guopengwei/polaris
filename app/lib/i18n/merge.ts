import type { DeepPartial } from "./types";

const warnedKeys = new Set<string>();

function createDevProxy<T extends object>(
  obj: T,
  fallbackKeys: Set<string>,
  path: string,
): T {
  return new Proxy(obj, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver);
      if (typeof prop === "symbol") return value;

      const fullPath = path ? `${path}.${prop}` : prop;

      if (typeof value === "string" && fallbackKeys.has(fullPath)) {
        if (!warnedKeys.has(fullPath)) {
          warnedKeys.add(fullPath);
          console.warn(`[i18n] Missing translation: "${fullPath}"`);
        }
        return value;
      }

      if (value && typeof value === "object" && !Array.isArray(value)) {
        return createDevProxy(value as object, fallbackKeys, fullPath);
      }

      return value;
    },
  }) as T;
}

export function mergeDictionaries<T extends object>(
  base: T,
  override: DeepPartial<T>,
  _fallbackKeys?: Set<string>,
  _path?: string,
): T {
  const isDev =
    typeof import.meta !== "undefined" &&
    typeof import.meta.env !== "undefined" &&
    import.meta.env.DEV;
  const isRoot = !_fallbackKeys;
  const fallbackKeys = _fallbackKeys ?? (isDev ? new Set<string>() : undefined);
  const path = _path ?? "";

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
    const fullPath = path ? `${path}.${key}` : key;

    if (overrideValue === undefined) {
      result[key] = baseValue;
      if (fallbackKeys && typeof baseValue === "string") {
        fallbackKeys.add(fullPath);
      }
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
        fallbackKeys,
        fullPath,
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

  const merged = result as T;

  if (isDev && isRoot && fallbackKeys && fallbackKeys.size > 0) {
    return createDevProxy(merged, fallbackKeys, "");
  }

  return merged;
}
