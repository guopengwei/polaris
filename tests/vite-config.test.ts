import { describe, expect, it } from "vitest";
import { reactPdfKitCloudflareCompat } from "../config/react-pdf-kit-cloudflare.vite";

describe("Vite production compatibility", () => {
  it("uses PDFKit's browser entry for the Worker build", () => {
    expect(
      reactPdfKitCloudflareCompat().resolveId("@react-pdf/pdfkit"),
    ).toMatch(/pdfkit\.browser\.js$/u);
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
