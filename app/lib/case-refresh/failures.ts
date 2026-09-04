import { sha256Hex } from "~/lib/crypto/hash";
import type { FailureCategory, PhiSafeFailure } from "./types";

const CATEGORY_PATTERNS: ReadonlyArray<{
  category: FailureCategory;
  pattern: RegExp;
  code: string;
}> = [
  {
    category: "authorization",
    pattern: /auth|forbidden|permission/u,
    code: "authorization_denied",
  },
  {
    category: "capacity",
    pattern: /capacity|admission|lease/u,
    code: "capacity_unavailable",
  },
  {
    category: "provider",
    pattern: /provider|gemini|openai|429|5\d\d/u,
    code: "provider_failure",
  },
  {
    category: "validation",
    pattern: /invalid|schema|parse|validation/u,
    code: "validation_failed",
  },
  {
    category: "storage",
    pattern: /storage|r2|object|digest/u,
    code: "storage_failure",
  },
  {
    category: "dispatch",
    pattern: /dispatch|queue|enqueue/u,
    code: "dispatch_failed",
  },
  {
    category: "input",
    pattern: /input|snapshot|source|condition/u,
    code: "input_invalid",
  },
];

function stableCode(message: string): string {
  const normalized = message
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "_")
    .replace(/^_+|_+$/gu, "")
    .slice(0, 80);
  return normalized || "case_refresh_failure";
}

/** Maps arbitrary failures to a closed, PHI-safe persisted shape. */
export async function mapCaseRefreshFailure(input: {
  error: unknown;
  phase: string;
  attempt: number;
  retryable: boolean;
}): Promise<PhiSafeFailure> {
  const raw =
    input.error instanceof Error ? input.error.message : String(input.error);
  const matched = CATEGORY_PATTERNS.find(({ pattern }) =>
    pattern.test(raw.toLowerCase()),
  );
  const category = matched?.category ?? "orchestration";
  const code = matched?.code ?? "orchestration_failure";
  const errorKind =
    input.error instanceof Error ? input.error.name : typeof input.error;
  return {
    category,
    code,
    phase: stableCode(input.phase),
    retryable: input.retryable,
    attempt: input.attempt,
    diagnosticFingerprint: await sha256Hex(
      `${category}:${code}:${stableCode(input.phase)}:${errorKind}`,
    ),
  };
}
