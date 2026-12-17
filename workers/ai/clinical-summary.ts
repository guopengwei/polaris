import { HttpError } from "@workers/shared/errors";
import type { AiQueueMessage } from "@workers/shared/queues";
import { z } from "zod/v3";
import { hasExpectedSummaryLanguage } from "~/lib/i18n/summary-language";
import type { LanguageCode } from "~/lib/i18n/types";
import { CLINICAL_SUMMARY_PROMPT_VERSION } from "~/lib/services/clinical-summary.server";

export const ADMIN_CLINICAL_SUMMARY_CONTEXT = [
  "You are the Polaris oncology assistant.",
  "Write a comprehensive clinical summary for an internal admin view.",
  "Base the summary strictly on the provided patient snapshot context.",
  "Follow the output template, avoid speculation, do not diagnose, and clearly note unknowns.",
  "Do not include the patient ID. Return Markdown only.",
].join(" ");

const clinicalSummaryPayloadSchema = z.object({
  forceRegenerate: z.boolean().optional(),
  snapshotId: z.string().min(8),
  snapshotHash: z.string().min(8),
  promptVersion: z.number().int().positive().optional(),
  generationKey: z.string().max(300).optional(),
});

export function parseClinicalSummaryPayload(message: AiQueueMessage) {
  const raw = message.payload;
  const result = clinicalSummaryPayloadSchema.safeParse(raw);
  if (!result.success) {
    throw new HttpError(400, "Invalid clinical summary payload", {
      code: "clinical_summary_payload_invalid",
      expose: false,
    });
  }
  return {
    forceRegenerate: result.data.forceRegenerate ?? false,
    snapshotId: result.data.snapshotId,
    snapshotHash: result.data.snapshotHash,
    promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
    generationKey: result.data.generationKey,
  };
}

export function buildAdminClinicalSummaryPrompt(input: {
  snapshotSummary: string;
  promptVersion: number;
}): { prompt: string; metadata: Record<string, unknown> } {
  const prompt = [
    "Task: Create a comprehensive clinical summary from the patient snapshot context.",
    "",
    "Output requirements:",
    "- Markdown only",
    "- Output exactly 8 bullets (no headings) in the exact order below",
    "- No sub-bullets, no tables",
    "- Each bullet should be 1–2 short sentences (max ~35 words)",
    "- Prefer concrete details (dates, document titles, values) when present",
    '- If a detail is missing, write "Unknown" rather than guessing',
    "- Do not include patient ID",
    "",
    "Bullet template (use this exact structure):",
    "- **Patient overview:** Age/sex (if present) and primary problem/cancer type (if known).",
    "- **Cancer diagnosis & stage:** Diagnosis, stage, and disease sites (if present).",
    "- **Histology / pathology:** Key pathology/histology details (if present).",
    "- **Key biomarkers / genomics:** Important biomarkers/mutations and dates/values (if present).",
    "- **Treatments to date:** Systemic therapy/surgery/radiation and relevant dates (if present).",
    "- **Response / imaging:** Latest imaging/response assessment with dates (if present).",
    "- **Symptoms / toxicities:** Active symptoms, complications, and severity (if present).",
    "- **Next steps / open questions:** Upcoming actions, pending workup, and clarifications needed.",
    "",
    "Patient snapshot context:",
    input.snapshotSummary.trim(),
  ].join("\n");

  return {
    prompt,
    metadata: {
      promptVersion: input.promptVersion,
    },
  };
}

export function assertClinicalSummaryLanguage(
  text: string,
  language: LanguageCode,
): void {
  if (!hasExpectedSummaryLanguage(text, language)) {
    throw new HttpError(502, "Clinical summary output language did not match", {
      code: "clinical_summary_language_mismatch",
      expose: false,
    });
  }
}
