import { renderToBuffer } from "@react-pdf/renderer";
import React from "react";
import type { ReportPdfQueueMessage } from "~/lib/validations/report-pdf";

import { loadReportData, persistPdfKey } from "./data-loaders";
import { DeepSearchReportTemplate } from "./templates/deep-search-report";
import { GuidelineReportTemplate } from "./templates/guideline-report";
import { MtbReportTemplate } from "./templates/mtb-report";
import { SecondOpinionReportTemplate } from "./templates/second-opinion-report";
import { TrialSearchReportTemplate } from "./templates/trial-search-report";
import {
  type LoadedReportData,
  type PdfWorkerEnv,
  PdfWorkerError,
} from "./types";
import { ensurePdfFontsRegistered } from "./utils/fonts";

function renderTemplate(data: LoadedReportData) {
  switch (data.reportType) {
    case "guideline":
      return React.createElement(GuidelineReportTemplate, { data });
    case "second-opinion":
      return React.createElement(SecondOpinionReportTemplate, { data });
    case "deep-search":
      return React.createElement(DeepSearchReportTemplate, { data });
    case "mtb":
      return React.createElement(MtbReportTemplate, { data });
    case "trial-search":
      return React.createElement(TrialSearchReportTemplate, { data });
    default:
      throw new PdfWorkerError(
        `Unsupported report type: ${data.reportType}`,
        false,
      );
  }
}

async function renderPdfBytes(data: LoadedReportData): Promise<Uint8Array> {
  ensurePdfFontsRegistered();
  const document = renderTemplate(data);
  const buffer = await renderToBuffer(
    document as Parameters<typeof renderToBuffer>[0],
  );
  return new Uint8Array(buffer);
}

function buildPdfKey(message: ReportPdfQueueMessage): string {
  return `reports/${message.patientId}/${message.reportType}/${message.reportId}.pdf`;
}

export async function generateAndStorePdf(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<{ pdfKey: string }> {
  const data = await loadReportData(env, message);
  const bytes = await renderPdfBytes(data);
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
