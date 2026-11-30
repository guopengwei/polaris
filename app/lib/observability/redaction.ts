const REDACTED = "[REDACTED]";
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TRACE = /^(?!0{32}$)[0-9a-f]{32}$/i;
const RAY = /^[0-9a-f]{16,32}(?:-[a-z0-9]{3})?$/i;
const EMAIL = /[^\s/@]+@[^\s/@]+\.[^\s/@]+/;
const URL_FIELD = /(?:url|uri|referer|referrer|pathname|path)$/;
const PRIVATE_FIELD =
  /(?:token|secret|password|authorization|cookie|storagekey|checksum|filename|storagepath|objectkey|subject|title|notes|query|prompt|html|text|body|header|response|payload|error|stack|cause|message|email|uploadedby|patient|diagnosis)|(?:^to$|^from$|ids?$)/;
const ERROR_NAMES = new Set([
  "Error",
  "TypeError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "URIError",
  "EvalError",
  "AggregateError",
  "AbortError",
  "TimeoutError",
]);

export function safeErrorDescriptor(error: unknown) {
  const name =
    error instanceof Error && ERROR_NAMES.has(error.name)
      ? error.name
      : "Error";
  // Even a single word can be a patient name or a clinical finding.
  return { name, message: REDACTED };
}

function safeCorrelation(key: string, value: unknown) {
  if (typeof value !== "string") return REDACTED;
  if (UUID.test(value)) return value;
  if (key === "requestid" && RAY.test(value)) return value;
  if ((key === "traceid" || key === "messagetraceid") && TRACE.test(value))
    return value;
  // Campaign export jobs use the default 21-character nanoid.
  if (key === "jobid" && /^[A-Za-z0-9_-]{21}$/.test(value)) return value;
  return REDACTED;
}

function sanitizeUrl(value: string): string {
  try {
    const absolute = /^[a-z][\w+.-]*:/i.test(value) || value.startsWith("//");
    const url = new URL(value, "https://local.invalid");
    if (!["http:", "https:"].includes(url.protocol)) return REDACTED;
    const segments = url.pathname.split("/").map(decodeURIComponent);
    // An object path may embed patient names in both directories and the file.
    if (segments.some((part) => /\.[a-z0-9]{2,10}$/i.test(part))) {
      return absolute ? url.origin + "/" + REDACTED : REDACTED;
    }
    const path = segments
      .map((part, index) => {
        const previous = segments[index - 1];
        if (
          (segments[index - 2] === "upload" &&
            previous === "managed-patient") ||
          previous === "managed-patient-upload-links" ||
          EMAIL.test(part) ||
          /[%/\\@?#]/.test(part) ||
          UUID.test(part) ||
          /^[\da-f]{16,}$/i.test(part) ||
          /^\d+$/.test(part) ||
          (part.length >= 20 && /[a-z]/.test(part) && /[A-Z\d]/.test(part))
        )
          return REDACTED;
        return encodeURIComponent(part);
      })
      .join("/");
    return (absolute ? url.origin : "") + path;
  } catch {
    return REDACTED;
  }
}

export function redactLogText(value: string): string {
  return value
    .replace(/https?:\/\/[^\s"'<>]+/gi, sanitizeUrl)
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, REDACTED)
    .replace(/\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi, REDACTED)
    .replace(/\b(?:[\w.-]+\/){2,}[\w.-]+\.[a-z0-9]{2,10}\b/gi, REDACTED)
    .replace(/\b(?=[\w-]*[a-z])(?=[\w-]*\d)[\w-]{20,}\b/gi, REDACTED)
    .replace(/\b\d{9,}\b/g, REDACTED);
}

type LogValue =
  | string
  | number
  | boolean
  | null
  | LogValue[]
  | { [key: string]: LogValue };
const CORRELATION_FIELDS = new Set([
  "traceid",
  "requestid",
  "jobid",
  "messagetraceid",
]);

function redactValue(
  value: unknown,
  key: string,
  parents: Set<object>,
): LogValue {
  const field = key.replace(/[_-]/g, "").toLowerCase();
  if (CORRELATION_FIELDS.has(field)) return safeCorrelation(field, value);
  if (PRIVATE_FIELD.test(field)) return REDACTED;
  if (typeof value === "string") {
    if (URL_FIELD.test(field)) return sanitizeUrl(value);
    return redactLogText(value);
  }
  if (value == null) return null;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "bigint") return value.toString();
  if (typeof value !== "object") return REDACTED;
  if (parents.has(value) || parents.size >= 32) return REDACTED;
  if (value instanceof Date)
    return Number.isFinite(value.getTime()) ? value.toISOString() : null;
  if (value instanceof Error) return safeErrorDescriptor(value);
  parents.add(value);
  try {
    if (Array.isArray(value))
      return value.map((item) => redactValue(item, "", parents));
    return redactRecord(value, parents);
  } finally {
    parents.delete(value);
  }
}

function redactRecord(
  value: object,
  parents: Set<object>,
): Record<string, LogValue> {
  return Object.fromEntries(
    Object.entries(value).map(([key, child]) => [
      key,
      redactValue(child, key, parents),
    ]),
  );
}

export function redactForLogging(
  context: Record<string, unknown>,
): Record<string, LogValue> {
  try {
    return redactRecord(context, new Set([context]));
  } catch {
    // A getter or proxy can throw while reading diagnostic metadata.
    return { context: REDACTED };
  }
}
