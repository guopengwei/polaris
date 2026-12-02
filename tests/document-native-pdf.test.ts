import { verifiedNativePdf } from "@workers/doc/native-pdf";
import { expect, it } from "vitest";
import { nativePresentation } from "~/lib/documents/native-presentation";

function pdf(contents: string[]) {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${contents.map((_, i) => `${4 + i * 2} 0 R`).join(" ")}] /Count ${contents.length} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  for (const [i, stream] of contents.entries()) {
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 512 768] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    );
  }
  let out = "%PDF-1.4\n";
  const offsets = [0];
  for (const [i, obj] of objects.entries()) {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  }
  const xref = out.length;
  out +=
    `xref\n0 ${offsets.length}\n0000000000 65535 f \n` +
    offsets
      .slice(1)
      .map((o) => o.toString().padStart(10, "0") + " 00000 n \n")
      .join("") +
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(out).buffer;
}
const line =
  "Report date 2026-11-09. Hemoglobin 9.8 g/dL. No evidence of malignancy.";
const paragraph = `BT /F1 10 Tf 40 700 Td (${line}) Tj ET`;
it("preserves every qualifying page, including repeated negative findings", async () => {
  expect(await verifiedNativePdf(pdf([paragraph, paragraph]))).toBe(
    `Page 1:\n${line}\n\nPage 2:\n${line}`,
  );
});
it.each([
  ["empty", ""],
  ["off-page text", paragraph.replace("40 700", "40 1700")],
  ["figure", "10 10 20 20 re f"],
  [
    "split columns",
    paragraph + " BT /F1 10 Tf 350 700 Td (Other column) Tj ET",
  ],
  ["hidden text", "BT 3 Tr /F1 10 Tf 40 700 Td (hidden) Tj ET"],
])("rejects the entire PDF for a %s page", async (_name, page) => {
  expect(await verifiedNativePdf(pdf([paragraph, page]))).toBeNull();
});
it("preserves source values and negation around an exact patient redaction", () => {
  const result = nativePresentation(
    {
      presentation: {
        summary: "Anemia",
        markdown: "[NAME]\n" + line,
        documentType: "Laboratory report",
        redactions: [{ source: "Fixture Patient", replacement: "[NAME]" }],
      },
    },
    "Fixture Patient\n" + line,
  );
  expect(result.markdown).toEqual("[NAME]\n" + line);
});

it("rejects a mismatch between requested redaction and published text", () => {
  expect(() =>
    nativePresentation(
      {
        presentation: {
          summary: "Report",
          documentType: "Lab",
          markdown: "[NAME]",
          redactions: [],
        },
      },
      "Fixture Patient",
    ),
  ).toThrow("document_redaction_mismatch");
});

it("rejects an unredacted labeled identity even if both model outputs agree", () => {
  const markdown = "Patient: Fixture Patient";
  expect(() =>
    nativePresentation(
      {
        presentation: {
          summary: "Report",
          documentType: "Lab",
          markdown,
          redactions: [],
        },
      },
      markdown,
    ),
  ).toThrow("document_redaction_incomplete");
});
