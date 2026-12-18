// Register PDF.js locally so workerd never needs to fetch worker code.
// This module is loaded only for a digest-verified PDF inside ingestion.
import "pdfjs-dist/legacy/build/pdf.worker.mjs";
import { verifiedNativePdf } from "../doc/native-pdf";

export async function extractPdf(bytes: ArrayBuffer) {
  try {
    return await verifiedNativePdf(bytes);
  } catch {
    // Unreadable or unsupported originals remain downloadable. Do not
    // carry partially extracted pages into a review or a snapshot.
    return null;
  }
}
