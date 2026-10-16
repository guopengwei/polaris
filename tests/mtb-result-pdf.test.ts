// @vitest-environment node
import { renderPdfWithPdfKit } from "@workers/pdf/utils/pdfkit-renderer";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { expect, it } from "vitest";
import { renderMtbResultMarkdown } from "~/lib/analysis-report/mtb-result-markdown";
import { en } from "~/lib/i18n/locales/en";
import { mtbResultFixture } from "./fixtures/mtb-result";

it("renders structured MTB Markdown through the existing production PDF renderer", async () => {
  const bytes = await renderPdfWithPdfKit({
    title: "Molecular Tumor Board",
    subtitle: "Synthetic fixture",
    metadata: [],
    notices: [en.dashboard.molecularTumorBoard.result.summary.reviewRequired],
    markdown: renderMtbResultMarkdown(
      mtbResultFixture(),
      en.dashboard.molecularTumorBoard.result,
    ),
  });
  const pdf = await getDocument({ data: bytes, useSystemFonts: true }).promise;
  const texts: string[] = [];
  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      for (const item of content.items)
        if ("str" in item) {
          texts.push(item.str);
          if (item.str.trim()) {
            expect(item.transform[4]).toBeGreaterThanOrEqual(47);
            expect(item.transform[4] + item.width).toBeLessThanOrEqual(552);
          }
        }
    }
    const text = texts.join(" ");
    for (const label of [
      "KRAS",
      "G12D",
      "Actionability tier",
      "Evidence basis",
      "Clinician review required",
      "Questions for your care team",
    ])
      expect(text).toContain(label);
    expect(text).not.toContain("\uFFFD");
  } finally {
    await pdf.destroy();
  }
});
