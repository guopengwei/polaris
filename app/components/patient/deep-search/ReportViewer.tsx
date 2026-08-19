import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import { Skeleton } from "~/components/ui/skeleton";
import { useTranslations } from "~/lib/i18n/context";
import { normalizeDeepSearchReportMarkdown } from "~/lib/markdown/deep-search-report";
import type {
  DeepSearchCitationDetails,
  DeepSearchReportView,
} from "~/lib/services/deep-search-worker.server";

import { DeepSearchCitationList } from "./CitationList";

type ReportViewerProps = {
  report: DeepSearchReportView["report"] | null;
  citations: DeepSearchCitationDetails[];
};

export function linkDeepSearchInlineCitations(
  markdown: string,
  citations: DeepSearchCitationDetails[],
): string {
  return citations.reduce((result, citation) => {
    if (!citation.url || !/^\[\d+\]$/u.test(citation.citationKey)) {
      return result;
    }
    try {
      const url = new URL(citation.url);
      if (url.protocol !== "https:") return result;
      const escapedKey = citation.citationKey.replace(
        /[.*+?^${}()|[\]\\]/gu,
        "\\$&",
      );
      return result.replace(
        new RegExp(`${escapedKey}(?!\\()`, "gu"),
        `[${citation.citationKey.slice(1, -1)}](${url.toString()})`,
      );
    } catch {
      return result;
    }
  }, markdown);
}

export function DeepSearchReportViewer({
  report,
  citations,
}: ReportViewerProps) {
  const t = useTranslations().dashboard.deepSearch;
  const viewerCopy = t.reportViewer;

  if (!report) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{viewerCopy.emptyTitle}</CardTitle>
          <CardDescription>{viewerCopy.emptyDescription}</CardDescription>
        </CardHeader>
        <div className="px-6 pb-6 text-muted-foreground text-sm">
          {viewerCopy.emptyHelper}
        </div>
      </Card>
    );
  }

  if (report.status === "failed") {
    const failureCode = report.metadata?.failureCode;
    const failureMessage =
      failureCode === "grounding_unavailable"
        ? viewerCopy.helpers.groundingUnavailable
        : failureCode === "evidence_validation_failed"
          ? viewerCopy.helpers.evidenceValidationFailed
          : viewerCopy.helpers.failed;
    return (
      <Card>
        <CardHeader>
          <CardTitle>{viewerCopy.status.failed}</CardTitle>
          <CardDescription>{failureMessage}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const awaitingFinalReport =
    report.status !== "completed" || !report.fullReport;

  return (
    <div className="space-y-8">
      {awaitingFinalReport ? (
        <div className="space-y-3">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <p className="text-muted-foreground text-sm">
            {viewerCopy.mainReport.pending}
          </p>
        </div>
      ) : (
        <article className="deep-research-report mx-auto w-full max-w-[82ch]">
          <Markdown
            className="report-rich-text [&>*]:overflow-wrap-anywhere"
            forceMarkdown
          >
            {linkDeepSearchInlineCitations(
              normalizeDeepSearchReportMarkdown(report.fullReport ?? ""),
              citations,
            )}
          </Markdown>
        </article>
      )}

      {!awaitingFinalReport && citations.length > 0 ? (
        <section className="mx-auto w-full max-w-[82ch] space-y-4 border-t pt-6">
          <div className="space-y-1">
            <h3 className="font-semibold text-lg">
              {viewerCopy.references.title}
            </h3>
            <p className="text-muted-foreground text-sm">
              {viewerCopy.references.description}
            </p>
          </div>
          <DeepSearchCitationList citations={citations} />
        </section>
      ) : null}
    </div>
  );
}
