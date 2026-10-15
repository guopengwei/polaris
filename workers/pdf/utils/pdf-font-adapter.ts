import PDFDocument from "@react-pdf/pdfkit";
import type { Font, Glyph } from "@react-pdf/textkit";

type GlyphPosition = {
  xAdvance: number;
  yAdvance: number;
  xOffset: number;
  yOffset: number;
  advanceWidth: number;
};
type StandardMetrics = {
  encode: (text: string) => [string[], GlyphPosition[]];
  font: { characterToGlyph: (code: number) => string };
};
type FontDocument = {
  font: {
    (source: string): { _font: StandardMetrics };
    (source: Uint8Array): { _font: { font: Font } };
  };
};

/** Reuse the renderer's font engine without importing another PDF generator.
 * @react-pdf/font 4.1 imports pdfkit 0.20, whose eager PDF/A file URL is invalid
 * in Workers. Only these standard metrics and embedded fontkit fonts are needed.
 */
export function createPdfFontLoader() {
  const document = new PDFDocument({ autoFirstPage: false }) as FontDocument;
  const standards = new Map<string, Font>();
  return {
    custom(bytes: Uint8Array): Font {
      return document.font(bytes)._font.font;
    },
    standard(name: string): Font {
      const existing = standards.get(name);
      if (existing) return existing;
      const source = document.font(name)._font;
      const glyph = (id: number, advanceWidth: number): Glyph =>
        ({
          id,
          codePoints: [id],
          name: source.font.characterToGlyph(id),
          isLigature: false,
          advanceWidth,
        }) as Glyph;
      // This is the fontkit-compatible standard-font subset consumed by textkit.
      // Standard glyphs are painted using PDF built-in font names, never embedded.
      const font = {
        type: "STANDARD",
        fullName: name,
        familyName: name,
        name,
        unitsPerEm: 1000,
        ascent: 900,
        descent: -200,
        lineGap: 0,
        capHeight: 690,
        xHeight: 490,
        underlinePosition: -100,
        underlineThickness: 50,
        hasGlyphForCodePoint: (code: number) =>
          source.font.characterToGlyph(code) !== ".notdef",
        glyphForCodePoint: (code: number) => glyph(code, 400),
        layout(text: string) {
          const [encoded, positions] = source.encode(text);
          for (let index = 0; index < text.length; index += 1) {
            const position = positions[index];
            if (text.charCodeAt(index) === 0xad && position) {
              position.advanceWidth = 0;
              position.xAdvance = 0;
            }
          }
          return {
            glyphs: encoded.map((value, index) =>
              glyph(
                Number.parseInt(value, 16),
                positions[index]?.advanceWidth ?? 0,
              ),
            ),
            positions,
            script: "latin",
            language: "dflt",
            direction: "ltr",
            features: {},
          };
        },
      } as Font;
      standards.set(name, font);
      return font;
    },
  };
}
