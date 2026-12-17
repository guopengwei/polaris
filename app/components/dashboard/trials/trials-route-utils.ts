import type { TrialMatch } from "~/lib/services/clinical-trials.server";
import { normalizeTrialPhase } from "~/lib/services/trial-matching/view-utils";
import { selectCandidateResultsForExperience } from "~/lib/trial-results/presentation";

export const TRIAL_JOB_POLL_INTERVALS = {
  shortMs: 15_000,
  mediumMs: 20_000,
  longMs: 30_000,
} as const;

export function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

type TrialsCsvCopy = {
  detailModal: {
    labels: {
      decision: string;
    };
  };
  eligibility: {
    labels: {
      score: string;
    };
  };
  csvHeaders: {
    nctId: string;
    title: string;
    phase: string;
    location: string;
    decision: string;
    rationale: string;
    score: string;
  };
};

export function generateTrialsCSV(
  trials: TrialMatch[],
  t: TrialsCsvCopy,
): string {
  const csvFormulaPrefix = /^[=+@-]/;

  function sanitizeCsvValue(value: string) {
    const trimmedStart = value.trimStart();
    if (!trimmedStart) return value;
    return csvFormulaPrefix.test(trimmedStart) ? `'${value}` : value;
  }

  function csvEscape(value: unknown) {
    const normalized = sanitizeCsvValue(String(value ?? ""));
    const escaped = normalized.replaceAll('"', '""');
    return `"${escaped}"`;
  }

  const h = t.csvHeaders;
  const headers = [
    h.nctId,
    h.title,
    h.phase,
    h.location,
    t.detailModal.labels.decision,
    h.rationale,
    t.eligibility.labels.score,
  ];
  const rows = trials.map((trial) =>
    [
      trial.nctId,
      trial.title,
      trial.phase ?? "",
      trial.location ?? "",
      trial.decision ?? "",
      trial.rationale ?? "",
      trial.rankingScore ?? "",
    ].map(csvEscape),
  );

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}

/**
 * Buckets trials by therapy focus for a clearer patient view.
 */
export function deriveTherapyCategory(
  trial: TrialMatch,
): "targeted" | "immunotherapy" | "cell" | "other" {
  const text = (
    [
      trial.title,
      trial.decision,
      trial.rationale,
      ...trial.matchedCriteria,
    ].join(" ") || ""
  ).toLowerCase();

  if (text.match(/cell therapy|car[-\s]?t|t[-\s]?cell|til\b/)) {
    return "cell";
  }
  if (text.match(/immuno|checkpoint|pd-?l1|ctla-?4|tmb|msi/)) {
    return "immunotherapy";
  }
  if (text.match(/targeted|mutation|variant|her2|egfr|alk|braf|ros1|ret/)) {
    return "targeted";
  }

  return "other";
}

export function areSetsEqual<T>(a: Set<T>, b: Set<T>) {
  if (a.size !== b.size) return false;
  for (const value of a) {
    if (!b.has(value)) {
      return false;
    }
  }
  return true;
}

export function parseList(value: FormDataEntryValue | null): string[] {
  if (!value || typeof value !== "string") return [];
  return value
    .split(/[\n,]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function stringOrNull(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function formatTemplate(
  template: string | undefined,
  replacements: Record<string, string>,
): string {
  if (!template) {
    return "";
  }
  return Object.entries(replacements).reduce((acc, [key, value]) => {
    const pattern = new RegExp(`\\{${key}\\}`, "g");
    return acc.replace(pattern, value);
  }, template);
}

export function filterTrialResults(
  trials: TrialMatch[],
  country: string,
  decision: string,
  phase: string,
) {
  const filtered = trials
    .filter(
      (trial) =>
        (country === "all" || trial.recruitingCountries?.includes(country)) &&
        (decision === "all" ||
          trial.decision?.toLowerCase() === decision.toLowerCase()) &&
        (phase === "all" ||
          normalizeTrialPhase(trial.phase)?.toLowerCase() ===
            phase.toLowerCase()),
    )
    .sort((a, b) => b.rankingScore - a.rankingScore);
  return selectCandidateResultsForExperience(filtered, false);
}
