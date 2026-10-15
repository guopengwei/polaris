import PDFDocument from "@react-pdf/pdfkit";
import { formatTranslation } from "~/lib/i18n/format";
import type { LanguageDirection } from "~/lib/i18n/types";
import { createPdfFonts, type PdfFontBytes } from "./fonts";
import {
  type MarkdownBlock,
  type MarkdownTextRun,
  parseMarkdownToBlocks,
} from "./markdown-parser";
import {
  drawPdfLine,
  layoutPdfText,
  lineHeight,
  linesHeight,
  type PdfLine,
} from "./pdf-text-layout";
import type { PdfDoc } from "./pdfkit-types";

export { containsCjkText, containsLaoText, containsMyanmarText } from "./fonts";
export type RenderPdfInput = {
  title: string;
  subtitle: string;
  metadata: { label: string; value: string }[];
  markdown: string;
  footerLabel?: string;
  pageLabelTemplate?: string;
  medicalDisclaimer?: { label: string; text: string };
  notices?: string[];
  direction?: LanguageDirection;
  language?: string;
  fonts?: PdfFontBytes;
  cjkFontBytes?: Uint8Array | null;
  laoFontBytes?: Uint8Array | null;
  myanmarFontBytes?: Uint8Array | null;
};
export function pdfContentText(input: RenderPdfInput): string {
  return [
    input.title,
    input.subtitle,
    ...input.metadata.flatMap(({ label, value }) => [label, value]),
    input.markdown,
    input.footerLabel,
    input.pageLabelTemplate,
    input.medicalDisclaimer?.label,
    input.medicalDisclaimer?.text,
    ...(input.notices ?? []),
  ]
    .filter(Boolean)
    .join("\n");
}
const MARGIN = 48;
const BOTTOM = 72;
const textRuns = (text: string): MarkdownTextRun[] => [{ text }];

export async function renderPdfWithPdfKit(
  input: RenderPdfInput,
): Promise<Uint8Array> {
  const fonts = await createPdfFonts(pdfContentText(input), {
    ...(input.cjkFontBytes ? { cjk: input.cjkFontBytes } : {}),
    ...(input.laoFontBytes ? { lao: input.laoFontBytes } : {}),
    ...(input.myanmarFontBytes ? { myanmar: input.myanmarFontBytes } : {}),
    ...input.fonts,
  });
  const doc = new PDFDocument({
    autoFirstPage: true,
    bufferPages: true,
    margin: MARGIN,
    size: "A4",
    compress: true,
    lang: input.language ?? "en",
    info: {
      Title: input.title,
      Subject: input.subtitle,
      Creator: "Polaris Health",
      Producer: "Polaris PDF presentation v2",
    },
  }) as PdfDoc;
  const chunks: Uint8Array[] = [];
  const promise = new Promise<Uint8Array>((resolve, reject) => {
    doc.on("data", (chunk) =>
      chunks.push(new Uint8Array(chunk as ArrayBuffer)),
    );
    doc.on("end", () => {
      const bytes = new Uint8Array(
        chunks.reduce((n, chunk) => n + chunk.length, 0),
      );
      let offset = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.length;
      }
      resolve(bytes);
    });
    doc.on("error", reject);
  });
  const width = doc.page.width - MARGIN * 2;
  const bottom = doc.page.height - BOTTOM;
  let y = MARGIN;
  const page = () => {
    doc.addPage();
    y = MARGIN;
  };
  const ensure = (height: number) => {
    if (y + height > bottom && y > MARGIN) page();
  };
  const measure = (
    runs: MarkdownTextRun[],
    available = width,
    size = 10.5,
    bold = false,
  ) => layoutPdfText(runs, fonts, available, size, input.direction, bold);
  const writeLines = (lines: PdfLine[], left = MARGIN, paginated = true) => {
    for (const line of lines) {
      if (paginated) ensure(lineHeight(line));
      drawPdfLine(doc, line, left, y);
      y += lineHeight(line);
    }
  };
  const write = (
    runs: MarkdownTextRun[],
    available = width,
    size = 10.5,
    bold = false,
    indent = 0,
  ) => {
    writeLines(measure(runs, available, size, bold), MARGIN + indent);
    y += 6;
  };
  const rule = () =>
    doc
      .save()
      .strokeColor("#cbd5e1")
      .lineWidth(0.7)
      .moveTo(MARGIN, y)
      .lineTo(MARGIN + width, y)
      .stroke()
      .restore();
  write(textRuns(input.title), width, 17, true);
  if (input.subtitle.trim()) write(textRuns(input.subtitle), width, 10);
  rule();
  y += 10;
  // Safety and language provenance are presentation fields, independent of Markdown.
  for (const notice of input.notices ?? []) {
    const lines = measure(textRuns(notice), width - 16, 10.5, true);
    ensure(linesHeight(lines) + 16);
    doc
      .save()
      .rect(MARGIN, y, width, linesHeight(lines) + 16)
      .fill("#fff7ed")
      .restore();
    y += 8;
    writeLines(lines, MARGIN + 8);
    y += 14;
  }
  for (const entry of input.metadata)
    write(textRuns(`${entry.label}: ${entry.value}`), width, 9.5);
  y += 4;

  const links = new Set<string>();
  const remember = (runs: MarkdownTextRun[]) => {
    for (const run of runs) if (run.href) links.add(run.href);
    return runs;
  };
  function table(
    block: Extract<MarkdownBlock, { type: "table" }>,
    indent: number,
  ) {
    const columns = block.headers.length;
    if (!columns) return;
    const tableWidth = width - indent;
    const cellWidth = tableWidth / columns;
    const padding = 5;
    const layoutRow = (runs: MarkdownTextRun[][], bold = false) =>
      Array.from({ length: columns }, (_, index) =>
        measure(remember(runs[index] ?? []), cellWidth - padding * 2, 9, bold),
      );
    const headers = layoutRow(block.headerRuns, true);
    const rowHeight = (cells: PdfLine[][]) =>
      Math.max(14, ...cells.map(linesHeight)) + padding * 2;
    const headerHeight = rowHeight(headers);
    const paint = (cells: PdfLine[][], height: number, header = false) => {
      const top = y;
      for (let index = 0; index < columns; index += 1) {
        const left = MARGIN + indent + index * cellWidth;
        if (header)
          doc
            .save()
            .rect(left, top, cellWidth, height)
            .fill("#eff6ff")
            .restore();
        doc
          .save()
          .lineWidth(0.5)
          .strokeColor("#cbd5e1")
          .rect(left, top, cellWidth, height)
          .stroke()
          .restore();
        y = top + padding;
        writeLines(cells[index] ?? [], left + padding, false);
      }
      y = top + height;
    };
    const firstRow = block.rowRuns[0] ? layoutRow(block.rowRuns[0]) : [];
    const firstRowHeight = rowHeight(firstRow);
    const keepFirstRow = firstRowHeight <= bottom - MARGIN - headerHeight;
    ensure(headerHeight + (keepFirstRow ? firstRowHeight : 30));
    paint(headers, headerHeight, true);
    for (const runs of block.rowRuns) {
      let cells = layoutRow(runs);
      if (
        rowHeight(cells) <= bottom - MARGIN - headerHeight &&
        y + rowHeight(cells) > bottom
      ) {
        page();
        paint(headers, headerHeight, true);
      }
      while (cells.some((cell) => cell.length)) {
        const available = bottom - y - padding * 2;
        const portions = cells.map((cell) => {
          let height = 0;
          let count = 0;
          for (const line of cell) {
            if (height + lineHeight(line) > available) break;
            height += lineHeight(line);
            count += 1;
          }
          return cell.slice(0, count);
        });
        if (!portions.some((part) => part.length)) {
          page();
          paint(headers, headerHeight, true);
          continue;
        }
        paint(portions, rowHeight(portions));
        cells = cells.map((cell, index) =>
          cell.slice(portions[index]?.length ?? 0),
        );
        if (cells.some((cell) => cell.length)) {
          page();
          paint(headers, headerHeight, true);
        }
      }
    }
    y += 9;
  }
  function blocks(items: MarkdownBlock[], indent = 0) {
    for (const block of items) {
      switch (block.type) {
        case "blockquote": {
          const startY = y;
          blocks(block.blocks, indent + 12);
          if (y >= startY)
            doc
              .save()
              .strokeColor("#d97706")
              .lineWidth(2)
              .moveTo(MARGIN + indent + 3, startY)
              .lineTo(MARGIN + indent + 3, y - 4)
              .stroke()
              .restore();
          break;
        }
        case "heading": {
          const size = block.depth === 1 ? 15 : block.depth === 2 ? 13 : 11.5;
          ensure(
            linesHeight(measure(block.runs, width - indent, size, true)) + 32,
          );
          write(remember(block.runs), width - indent, size, true, indent);
          break;
        }
        case "paragraph":
          write(
            remember(block.runs.length ? block.runs : textRuns(block.text)),
            width - indent,
            10.5,
            false,
            indent,
          );
          break;
        case "list":
          block.itemRuns.forEach((runs, index) => {
            write(
              [
                { text: block.ordered ? `${index + 1}. ` : "• " },
                ...remember(runs),
              ],
              width - indent - 8,
              10.25,
              false,
              indent + 8,
            );
          });
          break;
        case "code":
          write(textRuns(block.text), width - indent, 9.5, false, indent);
          break;
        case "table":
          table(block, indent);
          break;
      }
    }
  }
  blocks(parseMarkdownToBlocks(input.markdown));
  // Printed copies retain the destination even when link annotations are unavailable.
  for (const href of links) write([{ text: href, href }], width, 8.5);
  if (input.medicalDisclaimer) {
    const disclaimer = input.medicalDisclaimer;
    ensure(linesHeight(measure(textRuns(disclaimer.text), width, 9)) + 35);
    y += 6;
    rule();
    y += 8;
    write(textRuns(disclaimer.label), width, 9.5, true);
    write(textRuns(disclaimer.text), width, 9);
  }
  const range = doc.bufferedPageRange();
  for (let offset = 0; offset < range.count; offset += 1) {
    doc.switchToPage(range.start + offset);
    y = bottom + 15;
    rule();
    y += 8;
    const pageLabel = formatTranslation(
      input.pageLabelTemplate ?? "Page {page} of {total}",
      { page: offset + 1, total: range.count },
    );
    const left = measure(
      textRuns(input.footerLabel ?? "Polaris"),
      width * 0.65,
      8,
    );
    const right = measure(textRuns(pageLabel), width * 0.3, 8);
    if (left[0]) drawPdfLine(doc, left[0], MARGIN, y);
    if (right[0]) drawPdfLine(doc, right[0], MARGIN + width * 0.7, y);
  }
  doc.end();
  return promise;
}
