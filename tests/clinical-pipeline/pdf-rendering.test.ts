// @vitest-environment node
import { readFileSync } from "node:fs";
import { PDF_FONT_KEYS, requiredPdfFonts } from "@workers/pdf/utils/fonts";
import { resolvePdfPresentation } from "@workers/pdf/utils/localization";
import {
  pdfContentText,
  renderPdfWithPdfKit,
} from "@workers/pdf/utils/pdfkit-renderer";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { KNOWN_LANGUAGES } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";

async function inspect(bytes: Uint8Array) {
  const document = await getDocument({ data: bytes, useSystemFonts: true })
    .promise;
  const pages = [];
  try {
    for (let index = 1; index <= document.numPages; index += 1) {
      const page = await document.getPage(index);
      const content = await page.getTextContent();
      const items = content.items.flatMap((item) =>
        "str" in item ? [item] : [],
      );
      pages.push({
        text: items.map((item) => item.str).join(" "),
        items,
        links: (await page.getAnnotations())
          .map((annotation) => annotation.url)
          .filter(Boolean),
      });
    }
    return pages;
  } finally {
    await document.destroy();
  }
}
function fontsFor(content: string) {
  return Object.fromEntries(
    requiredPdfFonts(content).map((script) => [
      script,
      new Uint8Array(
        readFileSync(
          `tests/fixtures/pdf-fonts/${PDF_FONT_KEYS[script].split("/").pop()}`,
        ),
      ),
    ]),
  );
}
const base = {
  title: "Clinical audit fixture",
  subtitle: "Synthetic records only",
  metadata: [],
};

describe("production PDF presentation", () => {
  const dictionary = getMergedDictionary("en");
  it.each([
    ["guideline", dictionary.dashboard.guidelines.printHeader.title],
    [
      "second-opinion",
      dictionary.dashboard.secondOpinionPage.printHeader.title,
    ],
    ["deep-search", dictionary.dashboard.deepSearch.reportModal.reportTitle],
    ["mtb", dictionary.dashboard.molecularTumorBoard.printHeader.title],
    ["trial-search", dictionary.dashboard.trials.printHeader.title],
  ] as const)(
    "prints the %s report content, identity, metadata and disclaimer",
    async (reportType, title) => {
      const reportId = `${reportType}-report-id`;
      const presentation = resolvePdfPresentation({
        reportType,
        reportId,
        language: "en",
        matchCount: reportType === "trial-search" ? 2 : undefined,
      });
      const bytes = await renderPdfWithPdfKit({
        ...presentation,
        markdown:
          "# Summary\n\nThis is a test paragraph.\n\n- item one\n- item two",
      });
      const pages = await inspect(bytes);
      const text = pages
        .map((page) => page.text)
        .join(" ")
        .replace(/\s+/g, " ");
      for (const expected of [
        title,
        reportId,
        "English",
        "Summary",
        "This is a test paragraph.",
        "item one",
        "item two",
        dictionary.common.reports.medicalDisclaimer.label,
      ])
        expect(text).toContain(expected);
      if (reportType === "trial-search")
        expect(text).toContain(`${dictionary.common.reports.fields.trials}: 2`);
    },
  );
  it("preserves mandatory notices, nested quoted warnings, print URLs, inline styles and HTTPS annotations", async () => {
    const bytes = await renderPdfWithPdfKit({
      ...base,
      notices: [
        "UNVERIFIED AI DRAFT - CLINICIAN REVIEW REQUIRED.",
        "Original artifact remains Spanish.",
      ],
      markdown:
        "> Quoted clinical caution\n>\n> > Nested contraindication warning.\n\nReview **confirmed contraindications** and *uncertainty*. [Protocol](https://example.org/protocol)\n\n| Claim | Evidence |\n| --- | --- |\n| A \\| B | [Study](https://example.org/study) |",
    });
    expect(Buffer.from(bytes).toString("latin1")).toContain("/Helvetica-Bold");
    expect(Buffer.from(bytes).toString("latin1")).toContain(
      "/Helvetica-Oblique",
    );
    const pages = await inspect(bytes);
    expect(pages[0]?.text).toContain("CLINICIAN REVIEW REQUIRED");
    expect(pages[0]?.text).toContain("Original artifact remains Spanish");
    expect(pages[0]?.text).toContain("Nested contraindication warning");
    expect(pages.flatMap((page) => page.links)).toEqual(
      expect.arrayContaining([
        "https://example.org/protocol",
        "https://example.org/study",
      ]),
    );
    expect(pages.map((page) => page.text).join(" ")).toContain(
      "https://example.org/protocol",
    );
  });
  it.each(KNOWN_LANGUAGES)(
    "renders readable Unicode and contained glyphs for $code",
    async (locale) => {
      const d = getMergedDictionary(locale.code);
      const input = {
        ...base,
        title: d.dashboard.guidelines.printHeader.title,
        subtitle: locale.nativeName,
        language: locale.code,
        direction: locale.direction,
        notices: [d.common.analysisReportWorkspace.clinicianReviewWarning],
        markdown: d.common.reports.medicalDisclaimer.text,
      };
      const pages = await inspect(
        await renderPdfWithPdfKit({
          ...input,
          fonts: fontsFor(pdfContentText(input)),
        }),
      );
      const text = pages.map((page) => page.text).join(" ");
      expect(text).not.toContain("\uFFFD");
      expect(text).not.toContain(String.fromCharCode(0));
      expect(text.length).toBeGreaterThan(100);
      // At least one source-language word survives, beyond mere file emission.
      const expectedWord = locale.code === "ar" ? "الطبيب" : locale.nativeName;
      expect(text.replace(/\s/gu, "").normalize("NFKC")).toContain(
        expectedWord.replace(/\s/gu, "").normalize("NFKC"),
      );
      for (const { items } of pages)
        for (const item of items.filter((item) => item.str.trim())) {
          expect(item.transform[4]).toBeGreaterThanOrEqual(47);
          expect(item.transform[4] + item.width).toBeLessThanOrEqual(552);
          expect(item.transform[5]).toBeGreaterThan(30);
          expect(item.transform[5]).toBeLessThan(805);
        }
    },
  );
  it("uses per-run fallback in Arabic/English and CJK/Lao text", async () => {
    const markdown = "العلاج NCT01234567 中文 日本語 한국어 ລາວ";
    const pages = await inspect(
      await renderPdfWithPdfKit({
        ...base,
        markdown,
        fonts: fontsFor(markdown),
      }),
    );
    const text = pages.map((page) => page.text).join(" ");
    for (const value of ["NCT01234567", "中文", "日本語", "한국어", "ລາວ"])
      expect(text).toContain(value);
  });
  it("preserves East Asian punctuation in an otherwise English report", async () => {
    const markdown = "Trial reference： A（B）。";
    const pages = await inspect(
      await renderPdfWithPdfKit({
        ...base,
        markdown,
        fonts: fontsFor(markdown),
      }),
    );
    expect(pages[0]?.text.replace(/\s/gu, "").normalize("NFKC")).toContain(
      markdown.replace(/\s/gu, "").normalize("NFKC"),
    );
  });
  it("fails instead of publishing tofu when required fonts are missing or invalid", async () => {
    await expect(
      renderPdfWithPdfKit({ ...base, markdown: "ภาษาไทย" }),
    ).rejects.toMatchObject({ retryable: true });
    await expect(
      renderPdfWithPdfKit({
        ...base,
        markdown: "ภาษาไทย",
        fonts: { thai: new Uint8Array([1, 2, 3]) },
      }),
    ).rejects.toMatchObject({ retryable: true });
  });
  it("keeps the first table header with a tall first row", async () => {
    const copy = getMergedDictionary("de");
    const input = {
      ...base,
      markdown: `${copy.common.reports.medicalDisclaimer.text}\n\n| Intervention | Evidence | Contraindications | Status |\n| --- | --- | --- | --- |\n| FIRST_ROW_MARKER | Unknown | ${copy.common.reports.medicalDisclaimer.text} | Not assessed |`,
    };
    const pages = await inspect(
      await renderPdfWithPdfKit({
        ...input,
        fonts: fontsFor(pdfContentText(input)),
      }),
    );
    const headerPage = pages.find((page) => page.text.includes("Intervention"));
    expect(headerPage?.text).toContain("FIRST_ROW_MARKER");
  });
  it("repeats table headers and retains long rows across page boundaries", async () => {
    const markdown = `| Claim | Evidence | Limits | Source |\n| --- | --- | --- | --- |\n${Array.from({ length: 18 }, (_, index) => `| Finding ${index} | ${"Evidence marker. ".repeat(index === 7 ? 180 : 8)} | ${"Limitations. ".repeat(5)} | [Study ${index}](https://example.org/${index}) |`).join("\n")}`;
    const pages = await inspect(
      await renderPdfWithPdfKit({ ...base, markdown }),
    );
    expect(pages.length).toBeGreaterThan(3);
    for (const page of pages.filter((page) =>
      /Finding|Evidence marker/.test(page.text),
    ))
      expect(page.text.replace(/\s+/gu, " ")).toContain(
        "Claim Evidence Limits Source",
      );
    const text = pages
      .map((page) => page.text)
      .join(" ")
      .replace(/\s+/gu, " ");
    for (let index = 0; index < 18; index += 1)
      expect(text).toContain(`Finding ${index}`);
    const evidenceColumn = pages
      .flatMap((page) =>
        page.items
          .filter((item) => item.transform[4] > 172 && item.transform[4] < 296)
          .map((item) => item.str),
      )
      .join(" ")
      .replace(/\s+/gu, " ")
      .replace(/Evidence(?= Evidence)/gu, "");
    expect((evidenceColumn.match(/Evidence marker\./gu) ?? []).length).toBe(
      17 * 8 + 180,
    );
  });
});
