const EMAIL_REDACTION_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const UUID_REDACTION_PATTERN =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi;
const LONG_NUMBER_REDACTION_PATTERN = /\b\d{9,}\b/g;
const LONG_MIXED_TOKEN_REDACTION_PATTERN =
  /\b(?=[A-Z0-9_-]*[A-Z])(?=[A-Z0-9_-]*\d)[A-Z0-9_-]{20,}\b/gi;
const STORAGE_PATH_REDACTION_PATTERN =
  /\b(?:[a-z0-9._-]+\/){2,}[a-z0-9._-]+\.[a-z0-9]{2,10}\b/gi;

const REDACTED_VALUE = "[redacted]";
const SAFE_KEY_SUFFIXES = ["requestid", "traceid"];
const SAFE_KEYS = new Set(["scope", "queue", "attempts"]);
const DIRECT_SENSITIVE_KEYS = new Set([
  "email",
  "error",
  "errormessage",
  "lasterror",
  "stack",
  "storagekey",
  "uploadedby",
]);

function normaliseKey(key: string): string {
  return key.replace(/[_-]/g, "").toLowerCase();
}

function isSafeKey(key: string): boolean {
  const normalised = normaliseKey(key);
  return (
    SAFE_KEYS.has(normalised) ||
    SAFE_KEY_SUFFIXES.some((suffix) => normalised.endsWith(suffix))
  );
}

function isSensitiveKey(key: string): boolean {
  const normalised = normaliseKey(key);
  if (isSafeKey(key)) {
    return false;
  }
  return (
    DIRECT_SENSITIVE_KEYS.has(normalised) ||
    normalised.endsWith("id") ||
    normalised.endsWith("ids")
  );
}

export function redactSensitiveText(value: string): string {
  return value
    .replace(EMAIL_REDACTION_PATTERN, "[redacted-email]")
    .replace(UUID_REDACTION_PATTERN, "[redacted-id]")
    .replace(STORAGE_PATH_REDACTION_PATTERN, "[redacted-storage-key]")
    .replace(LONG_MIXED_TOKEN_REDACTION_PATTERN, "[redacted-token]")
    .replace(LONG_NUMBER_REDACTION_PATTERN, "[redacted-number]");
}

function redactValue(value: unknown, key?: string): unknown {
  if (key && isSafeKey(key)) {
    return value;
  }

  if (key && isSensitiveKey(key)) {
    return REDACTED_VALUE;
  }

  if (typeof value === "string") {
    return redactSensitiveText(value);
  }

  if (Array.isArray(value)) {
    return value.map((entry) => redactValue(entry));
  }

  if (value instanceof Date) {
    return value;
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(
        ([childKey, childValue]) => [
          childKey,
          redactValue(childValue, childKey),
        ],
      ),
    );
  }

  return value;
}

export function redactLogMeta<T>(value: T): T {
  return redactValue(value) as T;
}
