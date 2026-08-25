export function reactPdfKitCloudflareCompat() {
  return {
    name: "react-pdf-kit-cloudflare-compat",
    enforce: "pre" as const,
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
