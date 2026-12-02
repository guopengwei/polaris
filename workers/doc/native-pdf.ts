import { getDocument, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { TextItem } from "pdfjs-dist/types/src/display/api";
import { prepareNativeClinicalText } from "~/lib/documents/native-presentation";

// The first cohort is short, single-column, horizontal black text. Any drawing,
// image, transparency, annotation or uncertain text order requires visual OCR.
const textOperators = new Set([
  OPS.dependency,
  OPS.save,
  OPS.restore,
  OPS.beginText,
  OPS.endText,
  OPS.setFont,
  OPS.setLeading,
  OPS.setCharSpacing,
  OPS.setWordSpacing,
  OPS.setHScale,
  OPS.setTextMatrix,
  OPS.moveText,
  OPS.setLeadingMoveText,
  OPS.nextLine,
  OPS.showText,
  OPS.showSpacedText,
  OPS.nextLineShowText,
  OPS.nextLineSetSpacingShowText,
]);

export function orderedPageText(items: TextItem[], bounds?: number[]) {
  if (bounds && (bounds.length !== 4 || !bounds.every(Number.isFinite)))
    return null;
  const [
    minX = Number.NEGATIVE_INFINITY,
    minY = Number.NEGATIVE_INFINITY,
    maxX = Number.POSITIVE_INFINITY,
    maxY = Number.POSITIVE_INFINITY,
  ] = bounds ?? [];
  const lines: string[] = [];
  let lastY = Number.POSITIVE_INFINITY;
  let lastRight = 0;
  let left: number | undefined;
  for (const item of items) {
    if (!item.str.trim()) continue;
    const [a, b, c, d, x, y] = item.transform;
    if (
      (bounds &&
        (x < minX ||
          x + item.width > maxX ||
          y - item.height < minY ||
          y + item.height > maxY)) ||
      item.dir !== "ltr" ||
      ![a, b, c, d, x, y, item.width, item.height].every(Number.isFinite) ||
      a <= 0 ||
      d <= 0 ||
      b !== 0 ||
      c !== 0 ||
      item.height <= 0 ||
      item.width <= 0 ||
      /\uFFFD|\p{Cc}|\s{3,}/u.test(item.str)
    )
      return null;
    if (lastY - y > item.height * 0.4) {
      if (left === undefined) left = Number(x);
      else if (Math.abs(x - left) > 2 * item.height) return null;
      lines.push(item.str.trim());
    } else {
      if (
        Math.abs(y - lastY) > 1 ||
        x < lastRight - 1 ||
        x - lastRight > 1.5 * item.height
      )
        return null;
      lines[lines.length - 1] +=
        (x - lastRight > item.height * 0.1 ? " " : "") + item.str;
    }
    lastY = y;
    lastRight = x + item.width;
  }
  const text = lines.join("\n");
  return text.length >= 60 && /\p{L}/u.test(text) ? text : null;
}

export async function verifiedNativePdf(buffer: ArrayBuffer) {
  if (buffer.byteLength > 4 * 1024 * 1024) return null;
  const task = getDocument({
    data: new Uint8Array(buffer.slice(0)),
    isEvalSupported: false,
    disableFontFace: true,
    useWorkerFetch: false,
    stopAtErrors: true,
  });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > 12) return null;
    const pages: string[] = [];
    let length = 0;
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      try {
        if (page.rotate !== 0 || (await page.getAnnotations()).length)
          return null;
        const ops = await page.getOperatorList();
        if (ops.fnArray.some((op) => !textOperators.has(op))) return null;
        const { items } = await page.getTextContent();
        if (items.some((item) => !("str" in item))) return null;
        const text = orderedPageText(
          items.filter((item): item is TextItem => "str" in item),
          page.view,
        );
        if (!text) return null;
        const marked = `Page ${n}:\n${text}`;
        length += marked.length + 2;
        if (length > 12000) return null;
        pages.push(marked);
      } finally {
        page.cleanup();
      }
    }
    return prepareNativeClinicalText(pages.join("\n\n"));
  } catch {
    return null;
  } finally {
    await task.destroy();
  }
}
