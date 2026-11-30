import { createLogger } from "~/lib/observability/logger";
import { safeErrorDescriptor } from "~/lib/observability/redaction";

const logger = /* @__PURE__ */ createLogger("patient-dashboard.utils");
export function toEpochMillis(value: unknown) {
  if (value == null) return null;
  if (typeof value === "number") {
    return value < 1_000_000_000_000 ? value * 1000 : value;
  }
  if (typeof value === "string") {
    const numeric = Number(value);
    if (!Number.isNaN(numeric)) {
      return numeric < 1_000_000_000_000 ? numeric * 1000 : numeric;
    }
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  if (value instanceof Date) {
    return value.getTime();
  }
  return null;
}

export function toIsoString(value: unknown) {
  const epochMillis = toEpochMillis(value);
  return epochMillis ? new Date(epochMillis).toISOString() : null;
}

export function safeParseJson<T>(value: string | null | undefined): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch (error) {
    logger.warn("Failed to parse JSON payload", {
      failure: safeErrorDescriptor(error),
    });
    return null;
  }
}

export function normalizeClinicalImplications(
  value: string | null | undefined,
): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const normalized = value.trim();
  if (!normalized) {
    return null;
  }
  return normalized.slice(0, 10_000);
}
