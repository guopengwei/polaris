import { z } from "zod";

export const nativePresentationInstruction = `
Include a presentation object with a localized summary of at most two sentences and a localized documentType. The supplied source is already redacted. Preserve the clinical terms, values, units, dates and negations.`;

// The pilot admits only recognizable lab-report lines. Free prose, unfamiliar
// identity fields and ambiguous layouts go to the established visual path.
const clinicalStatements = [
  /^Page [1-9]\d*:/u,
  /^(?:report date|fecha del informe|date du rapport):? +\d{4}-\d{2}-\d{2}/iu,
  /^(?:appointment scheduled): +\d{2}\/\d{2}\/\d{4}/iu,
  /^(?:hemoglobin|hemoglobina|hémoglobine|creatinine|creatinina|platelets|plaquetas|glucose|glucosa)\s*:?\s+[<>≤≥]?\s*\d+(?:[.,]\d+)?\s*(?:g\/dL|mg\/dL|mmol\/L|10\^9\/L)/iu,
  /^(?:no evidence of (?:malignancy|metastasis)|sin evidencia de metástasis|sin evidencia de metastasis|absence de métastases)/iu,
];
export function prepareNativeClinicalText(source: string) {
  const output: string[] = [];
  for (const line of source.split("\n")) {
    if (
      /^(?:patient(?: name)?|nombre del paciente|nom du patient):\s*(?:\[NAME\]|[\p{L}'’-]+(?: +[\p{L}'’-]+){1,3})$/iu.test(
        line,
      )
    ) {
      output.push(line.slice(0, line.indexOf(":") + 1) + " [NAME]");
      continue;
    }
    let rest = line.trim();
    while (rest) {
      const match = clinicalStatements
        .map((pattern) => pattern.exec(rest))
        .find(Boolean);
      if (!match) return null;
      rest = rest.slice(match[0].length);
      if (rest && !/^\.(?:\s+|$)/u.test(rest)) return null;
      rest = rest.replace(/^\.\s*/u, "");
    }
    output.push(line);
  }
  return output.join("\n");
}
const response = z.object({
  presentation: z.object({
    summary: z.string().trim().min(1),
    documentType: z.string().trim().min(1).max(80),
  }),
});
export function nativePresentation(payload: unknown, source: string) {
  const { presentation } = response.parse(payload);
  const markdown = prepareNativeClinicalText(source);
  if (!markdown || markdown !== source)
    throw new Error("document_native_source_unverified");
  return { markdown, ...presentation };
}
