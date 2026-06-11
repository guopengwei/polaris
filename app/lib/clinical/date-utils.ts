export function isValidDateString(input: unknown): input is string {
  if (typeof input !== "string") return false;
  const value = input.trim();
  if (value.length === 0) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const year = date.getUTCFullYear();
  return year >= 1900 && year <= 2100;
}

export function safeParseDateOrDefault(
  input: unknown,
  fallback: Date = new Date(),
): Date {
  if (!isValidDateString(input)) {
    return fallback;
  }
  return new Date(input);
}

export function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function parseDateInput(value: string): Date | undefined {
  if (!value) return undefined;
  const normalized = value.length === 10 ? `${value}T00:00:00Z` : value;
  const parsed = Date.parse(normalized);
  if (Number.isNaN(parsed)) {
    return undefined;
  }
  return new Date(parsed);
}
