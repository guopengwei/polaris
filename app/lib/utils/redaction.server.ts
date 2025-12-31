type UnknownRecord = Record<string, unknown>;

const SAFE_ID_KEYS = new Set(["traceid", "jobid", "messagetraceid"]);
const URL_KEYS = new Set(["url", "requesturl", "referer"]);

function stripUrlQuery(value: string) {
  try {
    const url = new URL(value);
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch {
    return value.split("?")[0]?.split("#")[0] ?? value;
  }
}

function looksLikeEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function isSensitiveKey(key: string) {
  const normalized = key.toLowerCase();

  if (SAFE_ID_KEYS.has(normalized)) {
    return false;
  }

  if (normalized === "id" || normalized.endsWith("id")) {
    return true;
  }

  if (URL_KEYS.has(normalized)) {
    return false;
  }

  if (
    normalized === "email" ||
    normalized.endsWith("email") ||
    normalized === "to" ||
    normalized === "from"
  ) {
    return true;
  }

  if (
    normalized.includes("token") ||
    normalized.includes("secret") ||
    normalized.includes("password") ||
    normalized.includes("authorization") ||
    normalized.includes("cookie")
  ) {
    return true;
  }

  if (
    normalized.includes("storagekey") ||
    normalized.includes("checksum") ||
    normalized.includes("filename") ||
    normalized.includes("subject") ||
    normalized.includes("title") ||
    normalized.includes("notes") ||
    normalized.includes("query") ||
    normalized.includes("prompt") ||
    normalized.includes("html") ||
    normalized.includes("text") ||
    normalized.includes("body")
  ) {
    return true;
  }

  return false;
}

function redactValue(
  value: unknown,
  key: string | null,
  seen: WeakSet<object>,
): unknown {
  if (key && isSensitiveKey(key)) {
    return "[REDACTED]";
  }

  if (key && URL_KEYS.has(key.toLowerCase()) && typeof value === "string") {
    return stripUrlQuery(value);
  }

  if (typeof value === "string" && looksLikeEmail(value)) {
    return "[REDACTED]";
  }

  if (!value || typeof value !== "object") {
    return value;
  }

  if (seen.has(value)) {
    return "[REDACTED]";
  }
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, null, seen));
  }

  const record = value as UnknownRecord;
  const next: UnknownRecord = {};
  for (const [entryKey, entryValue] of Object.entries(record)) {
    next[entryKey] = redactValue(entryValue, entryKey, seen);
  }
  return next;
}

export function redactForLogging<T>(value: T): T {
  return redactValue(value, null, new WeakSet<object>()) as T;
}
