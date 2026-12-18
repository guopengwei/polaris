import { verifiedNativePdf } from "@workers/doc/native-pdf";
import { expect, it } from "vitest";
import {
  nativePresentation,
  prepareNativeClinicalText,
} from "~/lib/documents/native-presentation";
import { pdf } from "../scripts/v2/sample-pdf.mjs";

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
it("redacts only the patient field and preserves every clinical value", () => {
  const prepared = prepareNativeClinicalText(
    "Patient: Fixture Patient\n" + line,
  );
  expect(prepared).toBe("Patient: [NAME]\n" + line);
  expect(
    nativePresentation(
      {
        presentation: {
          summary: "Anemia",
          documentType: "Lab",
          redactions: [{ source: "9.8", replacement: "[REDACTED]" }],
        },
      },
      prepared!,
    ).markdown,
  ).toBe(prepared);
});
it.each([
  "Téléphone : 06 12 34 56 78",
  "unlabeled free text with a name",
  "Patient: 9.8",
])("routes unrecognized fields to visual extraction", async (field) => {
  expect(prepareNativeClinicalText(field + "\n" + line)).toBeNull();
});
