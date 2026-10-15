import { getR2Binding } from "@workers/shared/bindings";
import { type PdfWorkerEnv, PdfWorkerError } from "../types";
import { PDF_FONT_KEYS, type PdfFontBytes, requiredPdfFonts } from "./fonts";

export async function loadPdfFontBytes(
  env: PdfWorkerEnv,
  content: string,
): Promise<PdfFontBytes> {
  const entries = await Promise.all(
    requiredPdfFonts(content).map(async (script) => {
      const object = await getR2Binding(env).get(PDF_FONT_KEYS[script]);
      if (!object || object.size > 24 * 1024 * 1024)
        throw new PdfWorkerError(`Required PDF font unavailable: ${script}`);
      const bytes = new Uint8Array(await object.arrayBuffer());
      if (!bytes.length)
        throw new PdfWorkerError(`Required PDF font empty: ${script}`);
      return [script, bytes] as const;
    }),
  );
  return Object.fromEntries(entries);
}
