export type NormaliseEnumRule<T extends string> =
  | T
  | {
      value: T;
      aliases?: readonly string[];
      includes?: readonly string[];
    };

export function normaliseStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) =>
      typeof entry === "string" ? entry.trim() : entry?.toString().trim(),
    )
    .filter((entry): entry is string => Boolean(entry && entry.length > 0));
}

export function normaliseEnumInput(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

export function normaliseEnum<T extends string>(
  value: unknown,
  allowed: readonly NormaliseEnumRule<T>[],
  fallback: T,
): T;
export function normaliseEnum<T extends string>(
  value: unknown,
  allowed: readonly NormaliseEnumRule<T>[],
  fallback?: T,
): T | undefined;
export function normaliseEnum<T extends string>(
  value: unknown,
  allowed: readonly NormaliseEnumRule<T>[],
  fallback?: T,
): T | undefined {
  const normalized = normaliseEnumInput(value);
  if (!normalized) return fallback;

  for (const rule of allowed) {
    if (typeof rule === "string") {
      if (normalized === rule) return rule;
      continue;
    }

    if (normalized === rule.value) {
      return rule.value;
    }

    if (
      rule.aliases?.some((alias) => normalized === normaliseEnumInput(alias))
    ) {
      return rule.value;
    }
  }

  for (const rule of allowed) {
    if (typeof rule === "string") continue;
    if (
      rule.includes?.some((needle) =>
        normalized.includes(normaliseEnumInput(needle)),
      )
    ) {
      return rule.value;
    }
  }

  return fallback;
}
