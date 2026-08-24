import { z } from "zod/v3";

export const SELF_REPORT_DRAFT_SEVERITIES = [
  "none",
  "mild",
  "moderate",
  "severe",
  "critical",
] as const;

export type SelfReportDraftSeverity =
  (typeof SELF_REPORT_DRAFT_SEVERITIES)[number];

export type SelfReportDraft = {
  category: string;
  symptom: string | null;
  severity: SelfReportDraftSeverity | null;
  recordedAt: string;
  notes: string | null;
  safetyReminder: boolean;
};

type GenerateContent = (prompt: string) => Promise<{ text?: string } | string>;

type DraftInput = {
  transcript: string;
  language: string;
  recordedAtFallback: string;
  model: string;
  generateContent: GenerateContent;
};

type PromptInput = {
  transcript: string;
  language: string;
  recordedAtFallback: string;
};

const rawDraftSchema = z.object({
  category: z.string().optional().nullable(),
  symptom: z.string().optional().nullable(),
  severity: z.string().optional().nullable(),
  recordedAt: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/u;
const URGENT_PATTERNS = [
  /trouble breathing/iu,
  /shortness of breath/iu,
  /chest pain/iu,
  /severe bleeding/iu,
  /can't breathe/iu,
  /cannot breathe/iu,
  /passed out/iu,
  /fainted/iu,
];

function clampText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

function normalizeSeverity(value: unknown): SelfReportDraftSeverity | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  return SELF_REPORT_DRAFT_SEVERITIES.includes(
    normalized as SelfReportDraftSeverity,
  )
    ? (normalized as SelfReportDraftSeverity)
    : null;
}

function normalizeRecordedAt(value: unknown, fallback: string): string {
  if (typeof value === "string" && ISO_DATE_PATTERN.test(value.trim())) {
    return value.trim();
  }
  return fallback;
}

function hasUrgentLanguage(...values: Array<string | null>): boolean {
  const text = values.filter(Boolean).join(" ");
  return URGENT_PATTERNS.some((pattern) => pattern.test(text));
}

export function normalizeSelfReportDraft(
  value: unknown,
  options: { recordedAtFallback: string },
): SelfReportDraft {
  const parsed = rawDraftSchema.safeParse(value);
  const raw = parsed.success ? parsed.data : {};
  const category = clampText(raw.category, 120) ?? "symptom";
  const symptom = clampText(raw.symptom, 120);
  const notes = clampText(raw.notes, 2000);
  const recordedAt = normalizeRecordedAt(
    raw.recordedAt,
    options.recordedAtFallback,
  );

  return {
    category,
    symptom,
    severity: normalizeSeverity(raw.severity),
    recordedAt,
    notes,
    safetyReminder: hasUrgentLanguage(symptom, notes),
  };
}

export function buildSelfReportDraftPrompt({
  transcript,
  language,
  recordedAtFallback,
}: PromptInput): string {
  return `You convert a patient's dictated self-report into JSON fields for Polaris.

Language: ${language}
Fallback recorded date: ${recordedAtFallback}

Rules:
- Return only valid JSON.
- JSON keys: category, symptom, severity, recordedAt, notes.
- Severity must be one of: none, mild, moderate, severe, critical, or null.
- Use recordedAt as YYYY-MM-DD.
- Default recordedAt to ${recordedAtFallback} unless the patient clearly says another date.
- Preserve the patient's wording in notes.
- Do not diagnose.
- Do not triage.
- Do not recommend treatment.
- Do not infer facts, symptoms, diagnoses, causes, or urgency that the patient did not state.
- If unclear, use category "symptom", put usable text in notes, and leave uncertain fields null.

Transcript:
${transcript}`;
}

function extractText(response: Awaited<ReturnType<GenerateContent>>): string {
  return typeof response === "string" ? response : (response.text ?? "");
}

function parseJsonObject(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/iu);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  return JSON.parse(candidate);
}

export async function createSelfReportDraftFromTranscript({
  transcript,
  language,
  recordedAtFallback,
  generateContent,
}: DraftInput): Promise<SelfReportDraft> {
  const normalizedTranscript = transcript.trim();
  if (!normalizedTranscript) {
    throw new Error("Transcript is required.");
  }

  const prompt = buildSelfReportDraftPrompt({
    transcript: normalizedTranscript,
    language,
    recordedAtFallback,
  });
  const response = await generateContent(prompt);
  const text = extractText(response);
  const parsed = parseJsonObject(text);

  return normalizeSelfReportDraft(parsed, { recordedAtFallback });
}
