import { useEffect, useMemo, useRef } from "react";
import { useFetcher, useRevalidator } from "react-router";

import type { ReportPdfType } from "~/lib/constants/report-pdf";
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";
import {
  type ReportPdfState,
  resolveReportPdfState,
  shouldPollReportPdfState,
} from "~/lib/report-pdf/state";

type UseReportPdfPollingOptions = {
  reportType: ReportPdfType | null | undefined;
  reportId: string | null | undefined;
  reportStatus: string | null | undefined;
  pdfKey: string | null | undefined;
  isEnabled?: boolean;
};

type ReportPdfPollPayload = {
  signature?: string;
  state?: ReportPdfState;
  updatedAt?: string | null;
};

const STALE_PDF_GENERATION_MS = 2 * 60 * 1_000;

export function useReportPdfPolling({
  reportType,
  reportId,
  reportStatus,
  pdfKey,
  isEnabled = true,
}: UseReportPdfPollingOptions) {
  const revalidator = useRevalidator();
  const retryFetcher = useFetcher<{ ok?: boolean }>();
  const previousSignatureRef = useRef<string | null>(null);
  const retryRequestedRef = useRef(false);
  const activeReportIdRef = useRef("");

  const normalizedReportId = reportId?.trim() ?? "";
  const pdfState = resolveReportPdfState({
    reportStatus,
    pdfKey,
  });
  const effectivePdfState =
    retryFetcher.data?.ok === false ? "failed" : pdfState;

  const shouldPoll =
    isEnabled &&
    Boolean(reportType) &&
    normalizedReportId.length > 0 &&
    shouldPollReportPdfState(pdfState);

  const pollUrl = useMemo(() => {
    if (!shouldPoll || !reportType) {
      return null;
    }

    const params = new URLSearchParams({
      reportType,
      reportId: normalizedReportId,
    });
    return `/api/poll/report-pdfs?${params.toString()}`;
  }, [normalizedReportId, reportType, shouldPoll]);

  useEffect(() => {
    if (!shouldPoll || activeReportIdRef.current !== normalizedReportId) {
      previousSignatureRef.current = null;
      retryRequestedRef.current = false;
    }
    activeReportIdRef.current = normalizedReportId;
  }, [normalizedReportId, shouldPoll]);

  useTargetedPolling<ReportPdfPollPayload>({
    url: pollUrl,
    isEnabled: shouldPoll,
    intervals: {
      shortMs: 4_000,
      mediumMs: 6_000,
      longMs: 8_000,
    },
    onData: (payload) => {
      const signature = payload?.signature;
      if (!signature) return;

      if (previousSignatureRef.current === null) {
        previousSignatureRef.current = signature;
        if (payload?.state && payload.state !== "generating") {
          revalidator.revalidate();
        }
        return;
      }

      if (previousSignatureRef.current !== signature) {
        previousSignatureRef.current = signature;
        revalidator.revalidate();
        return;
      }

      const updatedAtMs = payload.updatedAt
        ? Date.parse(payload.updatedAt)
        : Number.NaN;
      const isStaleGeneratingPdf =
        reportType === "guideline" &&
        payload.state === "generating" &&
        Number.isFinite(updatedAtMs) &&
        updatedAtMs <= Date.now() - STALE_PDF_GENERATION_MS;

      if (isStaleGeneratingPdf && !retryRequestedRef.current) {
        retryRequestedRef.current = true;
        retryFetcher.submit(
          {},
          {
            method: "post",
            action: `/api/reports/guideline/${encodeURIComponent(normalizedReportId)}/pdf/retry`,
          },
        );
      }
    },
  });

  return {
    isPolling: shouldPoll && effectivePdfState === "generating",
    pdfState: effectivePdfState,
    pollUrl,
  };
}

export type { UseReportPdfPollingOptions };
