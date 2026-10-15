import type { Font } from "@react-pdf/textkit";

export type PdfDoc = {
  font: (font: string | Font) => PdfDoc;
  fontSize: (size: number) => PdfDoc;
  fillColor: (color: string) => PdfDoc;
  save: () => PdfDoc;
  restore: () => PdfDoc;
  lineWidth: (value: number) => PdfDoc;
  strokeColor: (color: string) => PdfDoc;
  moveTo: (x: number, y: number) => PdfDoc;
  lineTo: (x: number, y: number) => PdfDoc;
  rect: (x: number, y: number, width: number, height: number) => PdfDoc;
  stroke: () => PdfDoc;
  fill: (color: string) => PdfDoc;
  link: (
    x: number,
    y: number,
    width: number,
    height: number,
    uri: string,
  ) => PdfDoc;
  addPage: () => PdfDoc;
  bufferedPageRange: () => { start: number; count: number };
  switchToPage: (index: number) => PdfDoc;
  addContent: (command: string) => PdfDoc;
  on: (
    event: "data" | "end" | "error",
    listener: (...args: unknown[]) => void,
  ) => void;
  end: () => void;
  page: { width: number; height: number; fonts: Record<string, unknown> };
  _font: {
    id: string;
    scale: number;
    subset?: { includeGlyph: (id: number) => number };
    widths: number[];
    unicode: number[][];
    ref: () => unknown;
  };
};
