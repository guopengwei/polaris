import { ThinkingLevel } from "@google/genai";
import { z } from "zod";
import { parseGeminiJson } from "~/lib/gemini/parse-json";

const hisExportResultSchema = z.object({
  structured: z.object({
    diagnosis: z.string().min(1),
    staging: z.string().min(1),
    biomarkers: z.array(
      z.object({
        name: z.string().min(1),
        value: z.string().min(1),
        unit: z.string(),
      }),
    ),
    medications: z.array(z.string().min(1)),
    treatmentPlan: z.string().min(1),
  }),
  narrative: z.string().min(1),
});

export type HisExportResult = z.infer<typeof hisExportResultSchema>;

export type HisExportInput = {
  guidelineAnalysis: string;
  patientContext: unknown;
  language: string;
  generateContent: (prompt: string) => Promise<string>;
};

export async function processHisExport(
  input: HisExportInput,
): Promise<HisExportResult> {
  const prompt = buildHisExportPrompt(
    input.guidelineAnalysis,
    input.patientContext,
    input.language,
  );
  const raw = await input.generateContent(prompt);
  const parsed = parseGeminiJson<unknown>(raw);

  return hisExportResultSchema.parse(parsed);
}

export function buildHisExportPrompt(
  guidelineAnalysis: string,
  patientContext: unknown,
  language: string,
): string {
  return `You are a clinical documentation assistant. Generate a professional clinical input document suitable for direct entry into a Hospital Information System (HIS) or Electronic Medical Record (EMR).

## Source: Guideline Analysis Report
${guidelineAnalysis}

## Supplementary Patient Context
${JSON.stringify(patientContext, null, 2)}

## Output Requirements
Respond in ${language} language. Return valid JSON with exactly this structure:
{
  "structured": {
    "diagnosis": "Primary diagnosis with ICD code if determinable",
    "staging": "TNM staging with clinical/pathological designation",
    "biomarkers": [{"name": "...", "value": "...", "unit": "..."}],
    "medications": ["medication with dosage"],
    "treatmentPlan": "Concise treatment plan summary"
  },
  "narrative": "A consultation-style clinical note (2-3 paragraphs) summarizing the patient's presentation, workup findings, guideline-concordant assessment, and recommended management plan. Written in professional medical language suitable for physician-to-physician communication."
}

Preserve clinical accuracy. Include all relevant clinical details from the guideline analysis.`;
}

export const HIS_EXPORT_GENERATION_CONFIG = {
  maxOutputTokens: 8192,
  responseMimeType: "application/json",
  thinkingConfig: {
    thinkingLevel: ThinkingLevel.MEDIUM,
  },
} as const;
