import PDFDocument from "@react-pdf/pdfkit/lib/pdfkit.browser.js";
import { formatTranslation } from "~/lib/i18n/format";
import type { LanguageDirection } from "~/lib/i18n/types";

import { parseMarkdownToBlocks } from "./markdown-parser";

type PdfMetadata = {
  label: string;
  value: string;
};

type PdfTextOptions = {
  width?: number;
  align?: "left" | "right" | "center" | "justify";
  indent?: number;
  paragraphGap?: number;
  lineGap?: number;
  lineBreak?: boolean;
};

type PdfPage = {
  width: number;
  height: number;
  margins: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
};

type RenderPdfInput = {
  title: string;
  subtitle: string;
  metadata: PdfMetadata[];
  markdown: string;
  footerLabel?: string;
  pageLabelTemplate?: string;
  medicalDisclaimer?: {
    label: string;
    text: string;
  };
  direction?: LanguageDirection;
  cjkFontBytes?: Uint8Array | null;
  laoFontBytes?: Uint8Array | null;
  myanmarFontBytes?: Uint8Array | null;
};

type PdfDoc = {
  text: (
    text: string,
    optionsOrX?: PdfTextOptions | number,
    y?: number,
    options?: PdfTextOptions,
  ) => PdfDoc;
  font: (fontName: string) => PdfDoc;
  registerFont: (
    fontName: string,
    src: Uint8Array | ArrayBuffer,
    family?: string,
  ) => PdfDoc;
  fontSize: (size: number) => PdfDoc;
  fillColor: (color: string) => PdfDoc;
  widthOfString: (text: string, options?: PdfTextOptions) => number;
  heightOfString: (text: string, options?: PdfTextOptions) => number;
  moveDown: (lines?: number) => PdfDoc;
  save: () => PdfDoc;
  restore: () => PdfDoc;
  lineWidth: (value: number) => PdfDoc;
  strokeColor: (color: string) => PdfDoc;
  moveTo: (x: number, y: number) => PdfDoc;
  lineTo: (x: number, y: number) => PdfDoc;
  rect: (x: number, y: number, width: number, height: number) => PdfDoc;
  stroke: () => PdfDoc;
  addPage: () => PdfDoc;
  bufferedPageRange: () => { start: number; count: number };
  switchToPage: (index: number) => PdfDoc;
  on: (
    event: "data" | "end" | "error" | "pageAdded",
    listener: (...args: unknown[]) => void,
  ) => void;
  end: () => void;
  page: PdfPage;
  y: number;
};

const PAGE_MARGIN = 48;
const PAGE_BOTTOM_MARGIN = 72;
const CJK_FONT_NAME = "Polaris-CJK";
const CJK_REGEX =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const LAO_FONT_NAME = "Polaris-Lao";
const MYANMAR_FONT_NAME = "Polaris-Myanmar";
const LAO_REGEX = /[\u0E80-\u0EFF]/;
const MYANMAR_REGEX = /[\u1000-\u109F\uAA60-\uAA7F\uA9E0-\uA9FF]/;
const HEADER_BORDER_COLOR = "#cbd5e1";
const HEADER_TITLE_COLOR = "#1d4ed8";
const HEADER_SUBTITLE_COLOR = "#334155";
const FOOTER_BORDER_COLOR = "#e2e8f0";
const FOOTER_TEXT_COLOR = "#64748b";
const DISCLAIMER_BORDER_COLOR = "#cbd5e1";
const DISCLAIMER_TITLE_COLOR = "#334155";
const DISCLAIMER_TEXT_COLOR = "#475569";

type FontSet = {
  body: string;
  heading: string;
  metadata: string;
  code: string;
};

function concatChunks(chunks: Uint8Array[]): Uint8Array {
  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const output = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }
  return output;
}

function headingSize(depth: number): number {
  if (depth <= 1) return 16;
  if (depth === 2) return 14;
  if (depth === 3) return 12;
  return 11;
}

function normalizeText(text: string): string {
  return text.replace(/\s+/gu, " ").trim();
}

function pageContentWidth(doc: PdfDoc): number {
  return doc.page.width - doc.page.margins.left - doc.page.margins.right;
}

function resolveTextAlign(direction: LanguageDirection | undefined) {
  return direction === "rtl" ? "right" : "left";
}

function fitTextToWidth(doc: PdfDoc, text: string, maxWidth: number): string {
  const normalized = normalizeText(text);
  if (!normalized || maxWidth <= 0) {
    return "";
  }

  if (doc.widthOfString(normalized) <= maxWidth) {
    return normalized;
  }

  const suffix = "...";
  let end = normalized.length;
  while (end > 0) {
    const candidate = `${normalized.slice(0, end).trimEnd()}${suffix}`;
    if (doc.widthOfString(candidate) <= maxWidth) {
      return candidate;
    }
    end -= 1;
  }

  return suffix;
}

export function containsCjkText(value: string): boolean {
  return CJK_REGEX.test(value);
}

export function containsLaoText(value: string): boolean {
  return LAO_REGEX.test(value);
}

export function containsMyanmarText(value: string): boolean {
  return MYANMAR_REGEX.test(value);
}

function resolveFontSet(input: {
  doc: PdfDoc;
  cjkFontBytes?: Uint8Array | null;
  laoFontBytes?: Uint8Array | null;
  myanmarFontBytes?: Uint8Array | null;
  content: string;
}): FontSet {
  const hasCjk = containsCjkText(input.content);
  const hasLao = containsLaoText(input.content);
  const hasMyanmar = containsMyanmarText(input.content);

  if (hasCjk && input.cjkFontBytes && input.cjkFontBytes.length > 0) {
    try {
      input.doc.registerFont(CJK_FONT_NAME, input.cjkFontBytes);
      return {
        body: CJK_FONT_NAME,
        heading: CJK_FONT_NAME,
        metadata: CJK_FONT_NAME,
        code: CJK_FONT_NAME,
      };
    } catch {}
  }

  if (hasLao && input.laoFontBytes && input.laoFontBytes.length > 0) {
    try {
      input.doc.registerFont(LAO_FONT_NAME, input.laoFontBytes);
      return {
        body: LAO_FONT_NAME,
        heading: LAO_FONT_NAME,
        metadata: LAO_FONT_NAME,
        code: LAO_FONT_NAME,
      };
    } catch {}
  }

  if (
    hasMyanmar &&
    input.myanmarFontBytes &&
    input.myanmarFontBytes.length > 0
  ) {
    try {
      input.doc.registerFont(MYANMAR_FONT_NAME, input.myanmarFontBytes);
      return {
        body: MYANMAR_FONT_NAME,
        heading: MYANMAR_FONT_NAME,
        metadata: MYANMAR_FONT_NAME,
        code: MYANMAR_FONT_NAME,
      };
    } catch {}
  }

  return {
    body: "Helvetica",
    heading: "Helvetica-Bold",
    metadata: "Helvetica",
    code: "Courier",
  };
}

function writeReportHeader(
  doc: PdfDoc,
  input: Pick<RenderPdfInput, "direction" | "title" | "subtitle">,
  fonts: FontSet,
) {
  const width = pageContentWidth(doc);
  const left = doc.page.margins.left;
  const align = resolveTextAlign(input.direction);

  doc
    .font(fonts.heading)
    .fontSize(16)
    .fillColor(HEADER_TITLE_COLOR)
    .text(input.title, {
      width,
      align,
      paragraphGap: 4,
    });

  if (input.subtitle.trim()) {
    doc
      .font(fonts.metadata)
      .fontSize(10)
      .fillColor(HEADER_SUBTITLE_COLOR)
      .text(input.subtitle.trim(), {
        width,
        align,
        paragraphGap: 4,
      });
  }

  const dividerY = doc.y + 1;
  doc
    .save()
    .lineWidth(1)
    .strokeColor(HEADER_BORDER_COLOR)
    .moveTo(left, dividerY)
    .lineTo(left + width, dividerY)
    .stroke()
    .restore();
  doc.moveDown(0.8);
}

function writeMetadataSection(
  doc: PdfDoc,
  direction: LanguageDirection | undefined,
  metadata: PdfMetadata[],
  fonts: FontSet,
) {
  if (metadata.length === 0) {
    return;
  }

  const width = pageContentWidth(doc);
  const align = resolveTextAlign(direction);
  for (const entry of metadata) {
    const value = normalizeText(entry.value);
    if (!value) continue;
    doc
      .font(fonts.metadata)
      .fontSize(9.75)
      .fillColor("#334155")
      .text(`${entry.label}: ${value}`, {
        width,
        align,
        paragraphGap: 2,
      });
  }
  doc.moveDown(0.6);
}

function writeMarkdownContent(
  doc: PdfDoc,
  direction: LanguageDirection | undefined,
  markdown: string,
  fonts: FontSet,
) {
  const blocks = parseMarkdownToBlocks(markdown);
  const width = pageContentWidth(doc);
  const align = resolveTextAlign(direction);

  for (const block of blocks) {
    switch (block.type) {
      case "heading":
        doc
          .font(fonts.heading)
          .fontSize(headingSize(block.depth))
          .fillColor("#0f172a")
          .text(block.text, {
            width,
            align,
            paragraphGap: 8,
          });
        break;
      case "paragraph":
        doc
          .font(fonts.body)
          .fontSize(10.5)
          .fillColor("#1e293b")
          .text(block.text, {
            width,
            align,
            lineGap: 2,
            paragraphGap: 6,
          });
        break;
      case "list": {
        let orderedIndex = 0;
        for (const item of block.items) {
          const prefix = block.ordered ? `${orderedIndex + 1}.` : "\u2022";
          orderedIndex += 1;
          doc
            .font(fonts.body)
            .fontSize(10.25)
            .fillColor("#1e293b")
            .text(`${prefix} ${item}`, {
              width,
              align,
              indent: 8,
              lineGap: 2,
              paragraphGap: 4,
            });
        }
        doc.moveDown(0.2);
        break;
      }
      case "table": {
        const rows = [block.headers, ...block.rows];
        for (const [index, row] of rows.entries()) {
          const text = row.map((value) => normalizeText(value)).join(" | ");
          const isHeader = index === 0;
          doc
            .font(isHeader ? fonts.heading : fonts.body)
            .fontSize(9.5)
            .fillColor(isHeader ? "#0f172a" : "#334155")
            .text(text, {
              width,
              align,
              lineGap: 1.5,
              paragraphGap: 3,
            });
        }
        doc.moveDown(0.3);
        break;
      }
      case "code":
        doc
          .font(fonts.code)
          .fontSize(9.25)
          .fillColor("#0f172a")
          .text(block.text, {
            width,
            lineGap: 1.5,
            paragraphGap: 6,
          });
        break;
      default:
        break;
    }
  }
}

function writeMedicalDisclaimer(
  doc: PdfDoc,
  input: Pick<RenderPdfInput, "direction" | "medicalDisclaimer">,
  fonts: FontSet,
) {
  const disclaimer = input.medicalDisclaimer;
  if (!disclaimer) {
    return;
  }

  const width = pageContentWidth(doc);
  const left = doc.page.margins.left;
  const padding = 8;
  const boxWidth = width;
  const textWidth = boxWidth - padding * 2;
  const align = resolveTextAlign(input.direction);
  const title = normalizeText(disclaimer.label);
  const bodyText = normalizeText(disclaimer.text);
  const bodyOptions: PdfTextOptions = {
    width: textWidth,
    align,
    lineGap: 1.5,
  };
  const titleHeight = doc.heightOfString(title, { width: textWidth, align });
  const textHeight = doc.heightOfString(bodyText, bodyOptions);
  const boxHeight = padding + titleHeight + 4 + textHeight + padding;
  const availableHeight = doc.page.height - doc.page.margins.bottom - doc.y;

  if (availableHeight < boxHeight + 6) {
    doc.addPage();
  } else {
    doc.moveDown(0.4);
  }

  const top = doc.y;
  doc
    .save()
    .lineWidth(1)
    .strokeColor(DISCLAIMER_BORDER_COLOR)
    .rect(left, top, boxWidth, boxHeight)
    .stroke()
    .restore();

  doc
    .font(fonts.heading)
    .fontSize(9)
    .fillColor(DISCLAIMER_TITLE_COLOR)
    .text(title, left + padding, top + padding, {
      width: textWidth,
      align,
      paragraphGap: 2,
    })
    .font(fonts.metadata)
    .fontSize(8.75)
    .fillColor(DISCLAIMER_TEXT_COLOR)
    .text(bodyText, left + padding, doc.y, bodyOptions);

  doc.moveDown(0.6);
}

function writePageFooters(
  doc: PdfDoc,
  input: Pick<
    RenderPdfInput,
    "direction" | "footerLabel" | "pageLabelTemplate"
  >,
  fonts: FontSet,
) {
  const pageRange = doc.bufferedPageRange();
  for (let pageOffset = 0; pageOffset < pageRange.count; pageOffset += 1) {
    const pageNumber = pageRange.start + pageOffset;
    doc.switchToPage(pageNumber);

    const page = doc.page;
    const left = page.margins.left;
    const right = page.width - page.margins.right;
    const dividerY = page.height - page.margins.bottom + 6;
    const textY = dividerY + 6;
    const pageLabel = formatTranslation(
      input.pageLabelTemplate ?? "Page {page} of {total}",
      {
        page: pageOffset + 1,
        total: pageRange.count,
      },
    );

    doc.font(fonts.metadata).fontSize(9);

    const safePageLabel = fitTextToWidth(
      doc,
      pageLabel,
      (right - left) / 2 - 12,
    );
    const pageLabelWidth = doc.widthOfString(safePageLabel);
    const footerLabel = fitTextToWidth(
      doc,
      input.footerLabel ?? input.pageLabelTemplate ?? "Polaris",
      right - left - pageLabelWidth - 24,
    );
    const footerLabelWidth = doc.widthOfString(footerLabel);
    const isRtl = input.direction === "rtl";
    const leftLabel = isRtl ? safePageLabel : footerLabel;
    const rightLabel = isRtl ? footerLabel : safePageLabel;
    const leftLabelX = left;
    const rightLabelWidth = isRtl ? footerLabelWidth : pageLabelWidth;

    doc
      .save()
      .lineWidth(1)
      .strokeColor(FOOTER_BORDER_COLOR)
      .moveTo(left, dividerY)
      .lineTo(right, dividerY)
      .stroke()
      .font(fonts.metadata)
      .fontSize(9)
      .fillColor(FOOTER_TEXT_COLOR)
      .text(leftLabel, leftLabelX, textY, { lineBreak: false })
      .text(rightLabel, right - rightLabelWidth, textY, { lineBreak: false })
      .restore();
  }

  doc.switchToPage(pageRange.start + pageRange.count - 1);
}

export async function renderPdfWithPdfKit(
  input: RenderPdfInput,
): Promise<Uint8Array> {
  const doc = new (
    PDFDocument as unknown as {
      new (options: Record<string, unknown>): PdfDoc;
    }
  )({
    autoFirstPage: true,
    bufferPages: true,
    margin: PAGE_MARGIN,
    margins: {
      top: PAGE_MARGIN,
      right: PAGE_MARGIN,
      bottom: PAGE_BOTTOM_MARGIN,
      left: PAGE_MARGIN,
    },
    size: "A4",
    compress: true,
    info: {
      Title: input.title,
      Subject: input.subtitle,
      Creator: "Polaris Health",
      Producer: "Polaris PDF Worker",
    },
  });

  const chunks: Uint8Array[] = [];
  const contentForFontDetection = [
    input.title,
    input.subtitle,
    ...input.metadata.map((entry) => `${entry.label}: ${entry.value}`),
    input.markdown,
  ].join("\n");
  const fonts = resolveFontSet({
    doc,
    cjkFontBytes: input.cjkFontBytes,
    laoFontBytes: input.laoFontBytes,
    myanmarFontBytes: input.myanmarFontBytes,
    content: contentForFontDetection,
  });

  const bytesPromise = new Promise<Uint8Array>((resolve, reject) => {
    doc.on("data", (chunk: unknown) => {
      if (chunk instanceof Uint8Array) {
        chunks.push(chunk);
        return;
      }
      if (chunk instanceof ArrayBuffer) {
        chunks.push(new Uint8Array(chunk));
        return;
      }
      chunks.push(new Uint8Array(chunk as ArrayLike<number>));
    });
    doc.on("end", () => resolve(concatChunks(chunks)));
    doc.on("error", (error) =>
      reject(error instanceof Error ? error : new Error(String(error))),
    );
  });

  writeReportHeader(doc, input, fonts);
  writeMetadataSection(doc, input.direction, input.metadata, fonts);
  writeMarkdownContent(doc, input.direction, input.markdown, fonts);
  writeMedicalDisclaimer(doc, input, fonts);
  writePageFooters(doc, input, fonts);
  doc.end();

  return bytesPromise;
}
