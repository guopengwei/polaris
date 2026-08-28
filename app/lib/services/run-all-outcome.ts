export type RunAllOutcome =
  | "completed"
  | "not_applicable"
  | "failed"
  | "dependency_unavailable";

export type RunAllTerminalParentStatus =
  | "completed"
  | "partial_failed"
  | "failed";

export type RunAllChildOutcomeInput = {
  tool: string;
  status: string;
  sanitizedErrorCode?: string | null;
  lastError?: string | null;
  payload?: string | null;
};

export type RunAllChildState =
  | {
      phase: "active";
      status: string;
      code: string | null;
    }
  | {
      phase: "terminal";
      outcome: RunAllOutcome;
      code: string;
    };

export type GuidelineSchedulingOutcome = "result" | "not_applicable";

export type SecondOpinionFailureCategory =
  | "incomplete"
  | "missing_sections"
  | "diagnostic_review"
  | "treatment_review"
  | "action_sections"
  | "invalid";

export const GUIDELINE_NOT_APPLICABLE_CODE =
  "guideline_recommendation_not_applicable";
export const PREREQUISITE_NOT_APPLICABLE_CODE = "prerequisite_not_applicable";

const ACTIVE_CHILD_STATUSES = new Set([
  "planned",
  "blocked",
  "waiting",
  "ready",
  "dispatching",
  "queued",
  "running",
  "retrying",
  "processing",
  "pending",
]);

const COMPLETED_SKIP_CODES = new Set([
  "cached_result_reused",
  "existing_job_reused",
  "guideline_recommendation_cached",
  "guideline_recommendation_reused",
  "molecular_tumor_board_cached",
  "molecular_tumor_board_reused",
  "trial_matching_reused",
]);

export function isEmptyGuidelineRecommendationResult(value: unknown): boolean {
  if (Array.isArray(value)) return value.length === 0;
  if (!value || typeof value !== "object") return false;
  const recommendations = (value as Record<string, unknown>).recommendations;
  return Array.isArray(recommendations) && recommendations.length === 0;
}

export function resolveGuidelineSchedulingOutcome(input: {
  outcome?: GuidelineSchedulingOutcome;
  result?: unknown;
}): GuidelineSchedulingOutcome {
  if (input.outcome === "not_applicable") return "not_applicable";
  return isEmptyGuidelineRecommendationResult(input.result)
    ? "not_applicable"
    : "result";
}

export function normalizeRunAllOutcomeCode(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const secondOpinionMatch = value.match(
    /second_opinion_output_invalid(?::|_)([a-z0-9_]+)/iu,
  );
  if (secondOpinionMatch?.[1]) {
    return `second_opinion_output_invalid_${secondOpinionMatch[1].toLowerCase()}`;
  }
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/gu, "_")
    .slice(0, 80);
}

function parseRecommendationResultFromPayload(
  payload: string | null | undefined,
): unknown {
  if (!payload) return undefined;
  try {
    const parsed = JSON.parse(payload) as Record<string, unknown>;
    return parsed.recommendationResult;
  } catch {
    return undefined;
  }
}

function resolveChildCode(input: RunAllChildOutcomeInput): string | null {
  return normalizeRunAllOutcomeCode(
    input.sanitizedErrorCode ?? input.lastError,
  );
}

export function classifyRunAllChildState(
  input: RunAllChildOutcomeInput,
): RunAllChildState {
  const code = resolveChildCode(input);
  if (ACTIVE_CHILD_STATUSES.has(input.status)) {
    return { phase: "active", status: input.status, code };
  }

  if (
    input.tool === "guidelineRecommendation" &&
    (code === GUIDELINE_NOT_APPLICABLE_CODE ||
      isEmptyGuidelineRecommendationResult(
        parseRecommendationResultFromPayload(input.payload),
      ))
  ) {
    return {
      phase: "terminal",
      outcome: "not_applicable",
      code: GUIDELINE_NOT_APPLICABLE_CODE,
    };
  }

  if (input.status === "completed") {
    return { phase: "terminal", outcome: "completed", code: "completed" };
  }

  if (input.status === "skipped") {
    if (code && COMPLETED_SKIP_CODES.has(code)) {
      return { phase: "terminal", outcome: "completed", code };
    }
    return {
      phase: "terminal",
      outcome: "dependency_unavailable",
      code: code ?? "dependency_unavailable",
    };
  }

  return {
    phase: "terminal",
    outcome: "failed",
    code: code ?? `run_all_child_${input.status || "failed"}`,
  };
}

export function classifyRunAllParentOutcome(
  children: readonly RunAllChildOutcomeInput[],
): { status: RunAllTerminalParentStatus | "active"; code: string | null } {
  const states = children.map(classifyRunAllChildState);
  if (states.some((state) => state.phase === "active")) {
    return { status: "active", code: null };
  }
  const terminal = states.filter(
    (state): state is Extract<RunAllChildState, { phase: "terminal" }> =>
      state.phase === "terminal",
  );
  if (terminal.length === 0) return { status: "active", code: null };

  const unexpected = terminal.filter(
    (state) =>
      state.outcome === "failed" ||
      (state.outcome === "dependency_unavailable" &&
        state.code !== PREREQUISITE_NOT_APPLICABLE_CODE),
  );
  if (unexpected.length === 0) {
    return { status: "completed", code: null };
  }
  if (unexpected.length === terminal.length) {
    return { status: "failed", code: unexpected[0]?.code ?? null };
  }
  return { status: "partial_failed", code: unexpected[0]?.code ?? null };
}

export function resolveSecondOpinionFailureCategory(
  value: string | null | undefined,
): SecondOpinionFailureCategory | null {
  const code = normalizeRunAllOutcomeCode(value);
  if (!code?.startsWith("second_opinion_output_invalid_")) return null;
  const category = code.slice("second_opinion_output_invalid_".length);
  if (category === "incomplete_response") return "incomplete";
  if (category === "not_an_object" || category === "missing_top_level_fields") {
    return "missing_sections";
  }
  if (
    category === "invalid_diagnostic_certainty" ||
    category === "inconsistent_assessment_status"
  ) {
    return "diagnostic_review";
  }
  if (category === "invalid_treatment_review") return "treatment_review";
  if (category === "invalid_action_sections") return "action_sections";
  return "invalid";
}
