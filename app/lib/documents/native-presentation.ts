import { z } from "zod";

export const nativePresentationInstruction = `
Include a presentation object with summary (at most two localized sentences), documentType (localized clinical label) and markdown (the entire page-marked source verbatim with identifiers redacted), and redactions (an array).
For each patient name, address, phone/fax, email, MRN, SSN or account number in the source, include its complete verbatim text as "source" and the appropriate "replacement" from [NAME], [ADDRESS], [PHONE], [EMAIL], [REDACTED]. Return an empty array if there are none. Redact these identifiers in all other output fields. Preserve all clinical terms, values, units, dates, negations and clinician names.`;
const response = z.object({
  presentation: z.object({
    summary: z.string().trim().min(1),
    markdown: z.string().min(1),
    documentType: z.string().trim().min(1).max(80),
    redactions: z.array(
      z.object({
        source: z.string().min(1),
        replacement: z.enum([
          "[NAME]",
          "[ADDRESS]",
          "[PHONE]",
          "[EMAIL]",
          "[REDACTED]",
        ]),
      }),
    ),
  }),
});
export function nativePresentation(payload: unknown, source: string) {
  const { presentation } = response.parse(payload);
  let markdown = source;
  for (const redaction of presentation.redactions.sort(
    (a, b) => b.source.length - a.source.length,
  )) {
    if (!source.includes(redaction.source))
      throw new Error("document_redaction_invalid");
    markdown = markdown.replaceAll(redaction.source, redaction.replacement);
  }
  const display = [
    markdown,
    presentation.summary,
    presentation.documentType,
  ].join("\n");
  const exposedIdentifier =
    /[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b\d{3}-\d{2}-\d{4}\b|(?:^|\n)\s*(?:patient(?: name)?|nombre del paciente|mrn|ssn|address|phone|fax|account number)\s*[:#]\s*(?!\s*\[(?:NAME|ADDRESS|PHONE|EMAIL|REDACTED)\])[^\s[]/iu;
  if (
    exposedIdentifier.test(display) ||
    presentation.redactions.some((r) => display.includes(r.source))
  )
    throw new Error("document_redaction_incomplete");
  if (markdown !== presentation.markdown)
    throw new Error("document_redaction_mismatch");
  return {
    markdown,
    summary: presentation.summary,
    documentType: presentation.documentType,
  };
}
