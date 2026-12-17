import { getR2Binding } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import {
  currentEducationPdf,
  EDUCATION_CONTRACT_VERSION,
} from "~/lib/pro-reports/artifacts";
import {
  buildPdfPresentationKey,
  pdfPresentationVersion,
} from "~/lib/report-pdf/presentation";
import {
  confirmPdfDerivative,
  registerPdfDerivative,
} from "~/lib/services/report-pdf-ownership.server";
import type { ReportPdfQueueMessage } from "~/lib/validations/report-pdf";
import { loadReportData, persistPdfKey } from "./data-loaders";
import {
  type LoadedReportData,
  type PdfWorkerEnv,
  PdfWorkerError,
} from "./types";
import { loadPdfFontBytes } from "./utils/load-fonts";
import { resolvePdfPresentation } from "./utils/localization";
import { pdfContentText, renderPdfWithPdfKit } from "./utils/pdfkit-renderer";

async function renderPdfBytes(
  env: PdfWorkerEnv,
  data: LoadedReportData,
): Promise<Uint8Array> {
  const presentation = resolvePdfPresentation(data);

  const input = {
    ...presentation,
    markdown: data.markdown,
    notices: data.notices ?? presentation.notices,
  };
  return renderPdfWithPdfKit({
    ...input,
    fonts: await loadPdfFontBytes(env, pdfContentText(input)),
  });
}

export async function generateAndStorePdf(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<{ pdfKey: string }> {
  const data = await loadReportData(env, message);
  const pdfKey = buildPdfPresentationKey(message);
  const db = getWorkerDb(env);
  const existing = await getR2Binding(env).head(pdfKey);
  if (
    existing &&
    (message.reportType !== "patient-education" ||
      (existing.size &&
        currentEducationPdf(
          existing.customMetadata,
          data.educationSourceRef ?? null,
        )))
  ) {
    await registerPdfDerivative(db, message, false);
    await persistPdfKey(env, data, pdfKey);
    return { pdfKey };
  }
  const bytes = await renderPdfBytes(env, data);
  await registerPdfDerivative(db, message, true);

  try {
    await getR2Binding(env).put(pdfKey, bytes, {
      customMetadata: {
        presentationVersion: String(pdfPresentationVersion(message.reportType)),
        sourceReportId: message.reportId,
        ...(data.educationSourceRef
          ? {
              educationContractVersion: String(EDUCATION_CONTRACT_VERSION),
              educationSourceRef: data.educationSourceRef,
            }
          : {}),
      },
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
  } finally {
    await confirmPdfDerivative(db, message);
  }

  await persistPdfKey(env, data, pdfKey);
  return { pdfKey };
}
