import { ThinkingLevel } from "@google/genai";

export type PatientEducationInput = {
  patientContext: unknown;
  language: string;
  generateContent: (prompt: string) => Promise<string>;
};

export type PatientEducationResult = {
  markdown: string;
};

export async function processPatientEducation(
  input: PatientEducationInput,
): Promise<PatientEducationResult> {
  const prompt = buildPatientEducationPrompt(
    input.patientContext,
    input.language,
  );
  const markdown = (await input.generateContent(prompt)).trim();

  if (!markdown) {
    throw new Error("EMPTY_PATIENT_EDUCATION_RESPONSE");
  }

  return { markdown };
}

export function buildPatientEducationPrompt(
  patientContext: unknown,
  language: string,
): string {
  return `You are a patient education specialist. Create a clear, compassionate take-home report for a cancer patient. Write at a 6th-8th grade reading level.

## Patient Information
${JSON.stringify(patientContext, null, 2)}

## Output Requirements
Respond in ${language} language. Write in markdown format with these sections:

1. **Understanding Your Diagnosis** - What the diagnosis means in simple terms
2. **Your Treatment Plan** - What treatments are planned and what to expect
3. **Medications** - Current medications, what they do, how to take them
4. **Side Effects to Watch For** - Common side effects and when to call your doctor
5. **Daily Life Tips** - Nutrition, activity, rest, and emotional well-being
6. **Important Contacts & Next Steps** - When to seek help, upcoming appointments

Guidelines:
- Use short sentences and simple words
- Avoid medical jargon; when medical terms are necessary, explain them in parentheses
- Be warm, reassuring, and honest
- Use bullet points for lists
- Include actionable advice the patient can follow today
- Preserve clinical accuracy while simplifying language`;
}

export const PATIENT_EDUCATION_GENERATION_CONFIG = {
  maxOutputTokens: 8192,
  thinkingConfig: {
    thinkingLevel: ThinkingLevel.MEDIUM,
  },
} as const;
