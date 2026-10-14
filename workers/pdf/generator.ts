import { getR2Binding } from "@workers/shared/bindings";
import type { ReportPdfQueueMessage } from "~/lib/validations/report-pdf";

import { loadReportData, persistPdfKey } from "./data-loaders";
import {
  type LoadedReportData,
  type PdfWorkerEnv,
  PdfWorkerError,
} from "./types";
import { resolvePdfPresentation } from "./utils/localization";
import {
  containsCjkText,
  containsLaoText,
  containsMyanmarText,
  renderPdfWithPdfKit,
} from "./utils/pdfkit-renderer";

const CJK_FONT_R2_KEY = "system/fonts/NotoSansCJKsc-Regular.otf";
const LAO_FONT_R2_KEY = "system/fonts/NotoSansLao-Regular.ttf";
const MYANMAR_FONT_R2_KEY = "system/fonts/NotoSansMyanmar-Regular.ttf";

const fontCaches = new Map<string, Uint8Array | null>();
const fontPromises = new Map<string, Promise<Uint8Array | null>>();

async function loadFontBytes(
  env: PdfWorkerEnv,
  key: string,
): Promise<Uint8Array | null> {
  if (fontCaches.has(key)) return fontCaches.get(key) ?? null;
  if (fontPromises.has(key)) return fontPromises.get(key) ?? null;

  const promise = (async () => {
    const object = await getR2Binding(env).get(key);
    if (!object) return null;
    const bytes = new Uint8Array(await object.arrayBuffer());
    if (bytes.length === 0) return null;
    fontCaches.set(key, bytes);
    return bytes;
  })();

  fontPromises.set(key, promise);
  try {
    return await promise;
  } finally {
    fontPromises.delete(key);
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
    presentation.footerLabel,
    presentation.pageLabelTemplate,
    presentation.medicalDisclaimer.label,
    presentation.medicalDisclaimer.text,
    data.markdown,
  ].join("\n");

  const hasCjk = containsCjkText(combinedText);
  const hasLao = containsLaoText(combinedText);
  const hasMyanmar = containsMyanmarText(combinedText);

  let cjkFontBytes: Uint8Array | null = null;
  let laoFontBytes: Uint8Array | null = null;
  let myanmarFontBytes: Uint8Array | null = null;

  if (hasCjk) {
    cjkFontBytes = await loadFontBytes(env, CJK_FONT_R2_KEY);
  } else if (hasLao) {
    laoFontBytes = await loadFontBytes(env, LAO_FONT_R2_KEY);
  } else if (hasMyanmar) {
    myanmarFontBytes = await loadFontBytes(env, MYANMAR_FONT_R2_KEY);
  }

  return renderPdfWithPdfKit({
    title: presentation.title,
    subtitle: presentation.subtitle,
    metadata: presentation.metadata,
    markdown: data.markdown,
    footerLabel: presentation.footerLabel,
    pageLabelTemplate: presentation.pageLabelTemplate,
    medicalDisclaimer: presentation.medicalDisclaimer,
    direction: presentation.direction,
    cjkFontBytes,
    laoFontBytes,
    myanmarFontBytes,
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
  const pdfKey = buildPdfKey(message);
  if (await getR2Binding(env).head(pdfKey)) {
    await persistPdfKey(env, data, pdfKey);
    return { pdfKey };
  }
  const bytes = await renderPdfBytes(env, data);

  try {
    await getR2Binding(env).put(pdfKey, bytes, {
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
