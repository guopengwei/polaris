import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const pdfKitBrowserEntry = fileURLToPath(
  import.meta.resolve("@react-pdf/pdfkit"),
).replace(/pdfkit\.js$/u, "pdfkit.browser.js");
const reactPdfRequire = createRequire(
  import.meta.resolve("@react-pdf/renderer"),
);
const reactPdfFontEntry = reactPdfRequire.resolve("@react-pdf/font");
export const pdfKitPackageBrowserEntry = createRequire(reactPdfFontEntry)
  .resolve("pdfkit")
  .replace(/pdfkit\.js$/u, "pdfkit.browser.mjs");

export function reactPdfKitCloudflareCompat() {
  return {
    name: "react-pdf-kit-cloudflare-compat",
    enforce: "pre" as const,
    resolveId(source: string, importer: string | undefined) {
      if (source === "@react-pdf/pdfkit") return pdfKitBrowserEntry;
      if (source !== "pdfkit" || !importer) return null;

      const pdfKitEntry = createRequire(pathToFileURL(importer)).resolve(
        "pdfkit",
      );
      return pdfKitEntry.replace(/pdfkit\.js$/u, "pdfkit.browser.js");
    },
    load(id: string) {
      const isReactPdfKit = id.endsWith("/@react-pdf/pdfkit/lib/pdfkit.js");
      const isPdfKit = id.endsWith("/pdfkit/js/pdfkit.js");
      if (!isReactPdfKit && !isPdfKit) return null;
      return readFileSync(
        id.replace(/pdfkit\.js$/u, "pdfkit.browser.js"),
        "utf8",
      );
    },
    transform(code: string, id: string) {
      if (
        !id.includes("pdfkit.browser.js") ||
        !code.includes("var __dirname =")
      ) {
        return null;
      }

      // Vite rewrites PDFKit's synthetic __dirname into an eager
      // `new URL(..., import.meta.url)`. Cloudflare Worker module URLs are not
      // valid URL bases, so that rewrite crashes every request at startup.
      // PDFKit only uses this path for its optional PDF/A ICC profile.
      return code.replaceAll("__dirname", "pdfkitDirname");
    },
    renderChunk(code: string) {
      const eagerIccUrl =
        /new URL\(\s*["']\.\/data\/sRGB_IEC61966_2_1\.icc["']\s*,\s*import\.meta\.url\s*\)\s*\.href/gu;
      if (!eagerIccUrl.test(code)) return null;

      eagerIccUrl.lastIndex = 0;
      return code.replace(eagerIccUrl, '""');
    },
  };
}
