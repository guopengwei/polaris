import { describe, expect, it } from "vitest";
import {
  pdfKitPackageBrowserEntry,
  reactPdfKitCloudflareCompat,
} from "../config/react-pdf-kit-cloudflare.vite";

describe("Vite production compatibility", () => {
  it("uses PDFKit's browser entry for the Worker build", () => {
    expect(pdfKitPackageBrowserEntry).toMatch(/pdfkit\.browser\.mjs$/u);
  });

  it("removes PDFKit's eager ICC asset URL from Worker chunks", () => {
    const plugin = reactPdfKitCloudflareCompat();
    const source =
      'const profile=new URL("./data/sRGB_IEC61966_2_1.icc",import.meta.url).href;';

    const transformed = plugin.renderChunk(source);

    expect(transformed).not.toContain("new URL");
    expect(transformed).toContain('const profile=""');
  });
});
