import layoutEngine, {
  type AttributedString,
  bidi,
  type Font,
  fontSubstitution,
  fromFragments,
  type Glyph,
  justification,
  linebreaker,
  scriptItemizer,
  textDecoration,
} from "@react-pdf/textkit";
import type { LanguageDirection } from "~/lib/i18n/types";
import { PdfWorkerError } from "../types";
import type { MarkdownTextRun } from "./markdown-parser";
import type { PdfDoc } from "./pdfkit-types";

// Textkit models ICU word boundaries as hyphenation. These scripts break
// between words without painting a Latin hyphen (which some script fonts lack).
const scriptLinebreaker: typeof linebreaker =
  (options) => (paragraph, widths) =>
    linebreaker(options)(paragraph, widths).map((line) => {
      if (
        !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Myanmar}]/u.test(
          line.string,
        ) ||
        !line.string.endsWith("-") ||
        paragraph.string.includes(line.string)
      )
        return line;
      const runs = line.runs.map((run, index) =>
        index === line.runs.length - 1
          ? {
              ...run,
              end: run.end - 1,
              glyphs: run.glyphs?.slice(0, -1),
              positions: run.positions?.slice(0, -1),
              glyphIndices: run.glyphIndices?.slice(0, -1),
              stringIndices: run.stringIndices?.slice(0, -1),
            }
          : run,
      );
      return { ...line, string: line.string.slice(0, -1), runs };
    });
const layout = layoutEngine({
  bidi,
  fontSubstitution,
  justification,
  linebreaker: scriptLinebreaker,
  scriptItemizer,
  textDecoration,
});
export type PdfLine = AttributedString;
export type PdfFonts = (bold?: boolean, italic?: boolean) => Font[];

export function layoutPdfText(
  runs: MarkdownTextRun[],
  fonts: PdfFonts,
  width: number,
  size: number,
  direction: LanguageDirection = "ltr",
  bold = false,
): PdfLine[] {
  if (!runs.some((run) => run.text)) return [];
  const attributed = fromFragments(
    runs.map((run) => ({
      // Fontkit decomposes Sara Am during shaping; align string/glyph indexes first.
      string: run.text
        .replaceAll("\u0e33", "\u0e4d\u0e32")
        .replaceAll("\u0eb3", "\u0ecd\u0eb2"),
      attributes: {
        font: fonts(bold || run.bold, run.italic),
        fontSize: size,
        lineHeight: size * (/\p{Script=Myanmar}/u.test(run.text) ? 2.1 : 1.55),
        direction,
        align: direction === "rtl" ? "right" : "left",
        color: run.href ? "#1d4ed8" : "#1e293b",
        link: run.href,
      },
    })),
  );
  return layout(
    attributed,
    { x: 0, y: 0, width, height: Number.POSITIVE_INFINITY },
    {
      // ICU word segmentation supplies break opportunities for scripts without spaces.
      hyphenationCallback: (word) => {
        if (!word) return [];
        if (
          !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Myanmar}]/u.test(
            word,
          )
        )
          return [word];
        return Array.from(
          new Intl.Segmenter(undefined, { granularity: "word" }).segment(word),
          ({ segment }) => segment,
        );
      },
      hyphenationPenalty: 100000,
    },
  ).flat();
}
export const lineHeight = (line: PdfLine) => line.box?.height ?? 16;
export const linesHeight = (lines: PdfLine[]) =>
  lines.reduce((height, line) => height + lineHeight(line), 0);
const number = (value: number) => Math.round(value * 1e6) / 1e6;

/** Paint shaped glyphs in textkit's bidi order; never re-encode logical text. */
export function drawPdfLine(
  doc: PdfDoc,
  line: PdfLine,
  left: number,
  top: number,
) {
  let x = left + (line.box?.x ?? 0);
  const baseline = top + (line.ascent ?? lineHeight(line) * 0.8);
  // Preserve composed source Unicode after Thai/Lao shaping. Arabic already has
  // bidi-aware glyph mappings; a whole-line ActualText would reorder it twice in
  // common PDF extractors.
  const actualTextNeeded = !/\p{Script=Arabic}/u.test(line.string);
  if (actualTextNeeded) {
    const logicalText = line.string
      .replaceAll("\u0e4d\u0e32", "\u0e33")
      .replaceAll("\u0ecd\u0eb2", "\u0eb3")
      .normalize("NFC");
    const actualText = Buffer.from(`\uFEFF${logicalText}`, "utf16le")
      .swap16()
      .toString("hex");
    doc.addContent(`/Span << /ActualText <${actualText}> >> BDC`);
  }
  for (const run of line.runs) {
    const font = run.attributes.font?.[0];
    if (!font || !run.glyphs || !run.positions) continue;
    const size = run.attributes.fontSize ?? 10.5;
    doc
      .font(font.type === "STANDARD" ? font.fullName : font)
      .fontSize(size)
      .fillColor(run.attributes.color ?? "#1e293b");
    const embedded = doc._font;
    doc.page.fonts[embedded.id] ??= embedded.ref();
    if (run.attributes.link)
      doc.link(
        x,
        top,
        run.xAdvance ?? 0,
        lineHeight(line),
        run.attributes.link,
      );
    for (let index = 0; index < run.glyphs.length; index += 1) {
      const glyph: Glyph | undefined = run.glyphs[index];
      const position = run.positions[index];
      if (!glyph || !position) continue;
      if (glyph.id === 0)
        throw new PdfWorkerError("PDF shaping produced an uncovered glyph");
      const id = embedded.subset
        ? embedded.subset.includeGlyph(glyph.id)
        : glyph.id;
      if (embedded.subset) {
        embedded.widths[id] ??= glyph.advanceWidth * embedded.scale;
        embedded.unicode[id] ??= glyph.codePoints;
      }
      const hex = id.toString(16).padStart(embedded.subset ? 4 : 2, "0");
      doc.addContent(
        `BT /${embedded.id} ${number(size)} Tf 1 0 0 -1 ${number(x + position.xOffset)} ${number(baseline - position.yOffset)} Tm <${hex}> Tj ET`,
      );
      x += position.xAdvance;
    }
  }
  if (actualTextNeeded) doc.addContent("EMC");
}
