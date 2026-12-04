import type { Font } from "@react-pdf/textkit";
import { PdfWorkerError } from "../types";
import { createPdfFontLoader } from "./pdf-font-adapter";

export const PDF_FONT_KEYS = {
  latin: "system/fonts/NotoSans-Regular.ttf",
  cjk: "system/fonts/NotoSansCJKsc-Regular.otf",
  lao: "system/fonts/NotoSansLao-Regular.ttf",
  myanmar: "system/fonts/NotoSansMyanmar-Regular.ttf",
  arabic: "system/fonts/NotoSansArabic-Regular.ttf",
  thai: "system/fonts/NotoSansThai-Regular.ttf",
} as const;
export type PdfFontScript = keyof typeof PDF_FONT_KEYS;
export type PdfFontBytes = Partial<Record<PdfFontScript, Uint8Array>>;
const SCRIPTS: Record<PdfFontScript, RegExp> = {
  // Extended Latin (not WinAnsi), combining marks, and Greek clinical notation.
  latin: /[\u0100-\u024f]|[\u0300-\u03ff]|[\u1e00-\u1eff]/u,
  // CJK punctuation and fullwidth forms can appear without Han, kana or Hangul letters.
  cjk: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303F\uFE10-\uFE1F\uFE30-\uFE4F\uFF01-\uFFEF]/u,
  lao: /\p{Script=Lao}/u,
  myanmar: /\p{Script=Myanmar}/u,
  arabic: /\p{Script=Arabic}/u,
  thai: /\p{Script=Thai}/u,
};

export function requiredPdfFonts(text: string): PdfFontScript[] {
  return (Object.keys(SCRIPTS) as PdfFontScript[]).filter((script) =>
    SCRIPTS[script].test(text),
  );
}
export const containsCjkText = (text: string) => SCRIPTS.cjk.test(text);
export const containsLaoText = (text: string) => SCRIPTS.lao.test(text);
export const containsMyanmarText = (text: string) => SCRIPTS.myanmar.test(text);

/** Request-local font store: never reuse a failed R2 request across tenants/jobs. */
export async function createPdfFonts(content: string, bytes: PdfFontBytes) {
  const loader = createPdfFontLoader();
  const fallbacks: Font[] = [];
  for (const script of requiredPdfFonts(content)) {
    const data = bytes[script];
    if (!data?.length)
      throw new PdfWorkerError(`Required PDF font unavailable: ${script}`);
    try {
      const font = loader.custom(data);
      if (!font) throw new Error("Empty font");
      fallbacks.push(font);
    } catch {
      throw new PdfWorkerError(`Required PDF font invalid: ${script}`);
    }
  }
  const fonts = (bold = false, italic = false): Font[] => {
    const name = bold
      ? italic
        ? "Helvetica-BoldOblique"
        : "Helvetica-Bold"
      : italic
        ? "Helvetica-Oblique"
        : "Helvetica";
    const standard = loader.standard(name);
    return [standard, ...fallbacks];
  };
  for (const character of content) {
    if (/\s|\p{Default_Ignorable_Code_Point}/u.test(character)) continue;
    const code = character.codePointAt(0) ?? 0;
    if (!fonts().some((font) => font.hasGlyphForCodePoint(code))) {
      throw new PdfWorkerError(
        `No PDF font covers U+${code.toString(16).toUpperCase()}`,
      );
    }
  }
  return fonts;
}

// Retained for legacy template callers; production uses request-local fonts above.
export function ensurePdfFontsRegistered() {}
