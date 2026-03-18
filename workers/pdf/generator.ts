import type { ReportPdfQueueMessage } from "~/lib/validations/report-pdf";

import { loadReportData, persistPdfKey } from "./data-loaders";
import {
  type LoadedReportData,
  type PdfWorkerEnv,
  PdfWorkerError,
} from "./types";
import { containsCjkText, renderPdfWithPdfKit } from "./utils/pdfkit-renderer";

const CJK_FONT_R2_KEY = "system/fonts/NotoSansCJKsc-Regular.otf";
let cjkFontBytesCache: Uint8Array | null = null;
let cjkFontLoadPromise: Promise<Uint8Array | null> | null = null;

function resolvePdfPresentation(data: LoadedReportData): {
  title: string;
  subtitle: string;
  metadata: Array<{ label: string; value: string }>;
} {
  switch (data.reportType) {
    case "guideline":
      return {
        title: "Guideline Analysis Report",
        subtitle: "Clinical guideline alignment summary",
        metadata: [
          { label: "Report ID", value: data.reportId },
          { label: "Language", value: data.language },
        ],
      };
    case "second-opinion":
      return {
        title: "Second Opinion Report",
        subtitle: "Independent treatment perspective",
        metadata: [
          { label: "Report ID", value: data.reportId },
          { label: "Language", value: data.language },
        ],
      };
    case "deep-search":
      return {
        title: "Deep Search Report",
        subtitle: "Evidence synthesis and source review",
        metadata: [
          { label: "Report ID", value: data.reportId },
          { label: "Language", value: data.language },
        ],
      };
    case "mtb":
      return {
        title: "Molecular Tumor Board Report",
        subtitle: "Genomic interpretation and treatment implications",
        metadata: [
          { label: "Report ID", value: data.reportId },
          { label: "Language", value: data.language },
        ],
      };
    case "trial-search":
      return {
        title: "Trial Matching Report",
        subtitle: "Potential clinical trial opportunities",
        metadata: [
          { label: "Report ID", value: data.reportId },
          { label: "Language", value: data.language },
          {
            label: "Matched Trials",
            value: String(data.matchCount ?? 0),
          },
        ],
      };
    case "patient-education":
      return {
        title: "Patient Education Report",
        subtitle: "Plain-language take-home summary",
        metadata: [
          { label: "Report ID", value: data.reportId },
          { label: "Language", value: data.language },
        ],
      };
    default:
      throw new PdfWorkerError(
        `Unsupported report type: ${data.reportType}`,
        false,
      );
  }
}

async function loadCjkFontBytes(env: PdfWorkerEnv): Promise<Uint8Array | null> {
  if (cjkFontBytesCache) {
    return cjkFontBytesCache;
  }

  if (cjkFontLoadPromise) {
    return cjkFontLoadPromise;
  }

  cjkFontLoadPromise = (async () => {
    const object = await env.R2.get(CJK_FONT_R2_KEY);
    if (!object) {
      return null;
    }

    const bytes = new Uint8Array(await object.arrayBuffer());
    if (bytes.length === 0) {
      return null;
    }

    cjkFontBytesCache = bytes;
    return bytes;
  })();

  try {
    return await cjkFontLoadPromise;
  } finally {
    cjkFontLoadPromise = null;
  }
}

async function renderPdfBytes(
  env: PdfWorkerEnv,
  data: LoadedReportData,
): Promise<Uint8Array> {
  const presentation = resolvePdfPresentation(data);

  const combinedText = [
    presentation.title,
    presentation.subtitle,
    ...presentation.metadata.map((entry) => `${entry.label}: ${entry.value}`),
    data.markdown,
  ].join("\n");

  const cjkFontBytes = containsCjkText(combinedText)
    ? await loadCjkFontBytes(env)
    : null;

  return renderPdfWithPdfKit({
    title: presentation.title,
    subtitle: presentation.subtitle,
    metadata: presentation.metadata,
    markdown: data.markdown,
    cjkFontBytes,
  });
}

function buildPdfKey(message: ReportPdfQueueMessage): string {
  return `reports/${message.patientId}/${message.reportType}/${message.reportId}.pdf`;
}

export async function generateAndStorePdf(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<{ pdfKey: string }> {
  const data = await loadReportData(env, message);
  const bytes = await renderPdfBytes(env, data);
  const pdfKey = buildPdfKey(message);

  try {
    await env.R2.put(pdfKey, bytes, {
      httpMetadata: {
        contentType: "application/pdf",
      },
    });
  } catch (error) {
    throw new PdfWorkerError(
      `Failed to upload PDF for ${message.reportType} ${message.reportId}: ${
        error instanceof Error ? error.message : String(error)
      }`,
      true,
    );
  }

  await persistPdfKey(env, data, pdfKey);
  return { pdfKey };
}
