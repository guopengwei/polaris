import { useEffect, useMemo, useRef } from "react";
import { useRevalidator } from "react-router";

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
};

export function useReportPdfPolling({
  reportType,
  reportId,
  reportStatus,
  pdfKey,
  isEnabled = true,
}: UseReportPdfPollingOptions) {
  const revalidator = useRevalidator();
  const previousSignatureRef = useRef<string | null>(null);

  const normalizedReportId = reportId?.trim() ?? "";
  const pdfState = resolveReportPdfState({
    reportStatus,
    pdfKey,
  });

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
    if (!shouldPoll) {
      previousSignatureRef.current = null;
    }
  }, [shouldPoll]);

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
      }
    },
  });

  return {
    isPolling: shouldPoll,
    pdfState,
    pollUrl,
  };
}

export type { UseReportPdfPollingOptions };
