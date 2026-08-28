import { isHttpError } from "@workers/shared/errors";
import {
  ENHANCED_PROMPT_VERSION,
  GROUNDED_PROMPT_VERSION,
  LEGACY_PROMPT_VERSION,
  MTB_PROMPT_V5_FLAG,
  MTB_TWO_PASS_EXTRACTION_FLAG,
  PROMPT_VERSION,
} from "./constants";
import type { MolecularTumorBoardWorkerEnv } from "./types";

export function isRetryableMolecularTumorBoardError(error: Error): boolean {
  const isRetryableStatus = (status: number) =>
    status >= 500 || status === 429 || status === 408 || status === 499;

  if (isHttpError(error)) {
    return isRetryableStatus(error.status);
  }

  if (error instanceof TypeError) {
    return true;
  }

  const status = parseStatusCodeFromError(error.message);
  if (typeof status === "number") {
    return isRetryableStatus(status);
  }

  return false;
}

export type MolecularTumorBoardFailureCode =
  | "mtb_manifest_version_mismatch"
  | "mtb_structured_output_invalid"
  | "mtb_source_unavailable"
  | "mtb_provider_error";

export function classifyMolecularTumorBoardFailure(
  error: Error,
): MolecularTumorBoardFailureCode {
  const message = error.message.toLocaleLowerCase("en-US");
  if (
    message.includes("manifest versions") ||
    message.includes("contract mismatch")
  ) {
    return "mtb_manifest_version_mismatch";
  }
  if (
    message.includes("structured") ||
    message.includes("schema") ||
    message.includes("quality validation") ||
    message.includes("invalid output")
  ) {
    return "mtb_structured_output_invalid";
  }
  if (
    message.includes("source") ||
    message.includes("pathology") ||
    message.includes("genomics") ||
    message.includes("ocr") ||
    message.includes("document")
  ) {
    return "mtb_source_unavailable";
  }
  return "mtb_provider_error";
}

function parseStatusCodeFromError(message: string): number | null {
  const match = message.match(/(?:\(|\s)([1-5]\d{2})(?:\)|\s)/);
  const statusSegment = match?.[1];
  if (!statusSegment) return null;
  const status = Number.parseInt(statusSegment, 10);
  return Number.isNaN(status) ? null : status;
}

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

export function safeParseJson<T>(value: string | null | undefined): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export function parsePositiveInt(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
}

function isFeatureFlagEnabled(
  value: string | undefined,
  defaultValue = true,
): boolean {
  if (!value) return defaultValue;

  const normalized = value.trim().toLowerCase();
  if (["0", "false", "off", "no", "disabled"].includes(normalized)) {
    return false;
  }
  if (["1", "true", "on", "yes", "enabled"].includes(normalized)) {
    return true;
  }

  return defaultValue;
}

export function resolvePromptVersionForTask(
  env: MolecularTumorBoardWorkerEnv,
): number {
  if (!isFeatureFlagEnabled(env[MTB_PROMPT_V5_FLAG], true)) {
    return LEGACY_PROMPT_VERSION;
  }
  if (env.ANALYSIS_REPORT_V2_MTB !== "true") return PROMPT_VERSION;
  return env.GROUNDED_EVIDENCE_V1_MTB === "true"
    ? GROUNDED_PROMPT_VERSION
    : ENHANCED_PROMPT_VERSION;
}

export function shouldRunTwoPassExtraction(
  env: MolecularTumorBoardWorkerEnv,
  promptVersion: number,
): boolean {
  if (promptVersion < PROMPT_VERSION) return false;

  return isFeatureFlagEnabled(env[MTB_TWO_PASS_EXTRACTION_FLAG], true);
}

export function toEpochMs(
  value: Date | number | string | null | undefined,
): number | null {
  if (value == null) return null;
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") {
    return value < 10_000_000_000 ? value * 1000 : value;
  }

  const parsed = Date.parse(value);
  if (!Number.isNaN(parsed)) return parsed;

  const asNumber = Number.parseInt(value, 10);
  if (Number.isNaN(asNumber)) return null;
  return asNumber < 10_000_000_000 ? asNumber * 1000 : asNumber;
}

export function toIsoString(
  value: number | Date | string | null | undefined,
): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return new Date(value).toISOString();
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? value : new Date(parsed).toISOString();
  }
  return null;
}
