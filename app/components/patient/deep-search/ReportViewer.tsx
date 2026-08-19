import { useEffect } from "react";
import { useFetcher, useRevalidator } from "react-router";
import { Button } from "~/components/ui/button";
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

export type DeepSearchReportSection = {
  title: string;
  markdown: string;
  bodyMarkdown: string;
};

export function splitDeepSearchReportSections(
  markdown: string,
): DeepSearchReportSection[] {
  const matches = [...markdown.matchAll(/^##\s+(.+)$/gmu)];
  if (matches.length === 0) return [];

  return matches.flatMap((match, index) => {
    const start = match.index;
    const end = matches[index + 1]?.index ?? markdown.length;
    if (start === undefined) return [];
    const title = match[1]?.trim();
    if (!title) return [];
    const bodyStart = start + match[0].length;
    return [
      {
        title,
        markdown: markdown.slice(start, end).trim(),
        bodyMarkdown: markdown.slice(bodyStart, end).trim(),
      },
    ];
  });
}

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

  if (
    report?.compatibility === "legacy" ||
    report?.compatibility === "unsupported"
  ) {
    return <DeepSearchReportVersionGate report={report} />;
  }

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
  const normalizedReport = report.fullReport
    ? linkDeepSearchInlineCitations(
        normalizeDeepSearchReportMarkdown(report.fullReport),
        citations,
      )
    : "";
  const reportSections = splitDeepSearchReportSections(normalizedReport);
  const useProgressiveDisclosure = reportSections.length >= 4;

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
          {useProgressiveDisclosure ? (
            <div className="space-y-6">
              {reportSections.map((section, index) => {
                const showSection =
                  index <= 1 || index === reportSections.length - 1;
                if (showSection) {
                  return (
                    <Markdown
                      className="report-rich-text [&>*]:overflow-wrap-anywhere"
                      forceMarkdown
                      key={section.title}
                    >
                      {section.markdown}
                    </Markdown>
                  );
                }

                return (
                  <details
                    className="deep-research-details group"
                    key={section.title}
                  >
                    <summary>{section.title}</summary>
                    <Markdown
                      className="report-rich-text [&>*]:overflow-wrap-anywhere mt-4"
                      forceMarkdown
                    >
                      {section.bodyMarkdown}
                    </Markdown>
                  </details>
                );
              })}
            </div>
          ) : (
            <Markdown
              className="report-rich-text [&>*]:overflow-wrap-anywhere"
              forceMarkdown
            >
              {normalizedReport}
            </Markdown>
          )}
        </article>
      )}

      {!awaitingFinalReport && citations.length > 0 ? (
        <details className="deep-research-details mx-auto w-full max-w-[82ch] border-t pt-6">
          <summary>
            <span className="font-semibold text-lg">
              {viewerCopy.references.title}
            </span>
          </summary>
          <div className="mt-4 space-y-4">
            <p className="text-muted-foreground text-sm">
              {viewerCopy.references.description}
            </p>
            <DeepSearchCitationList citations={citations} />
          </div>
        </details>
      ) : null}
    </div>
  );
}

function DeepSearchReportVersionGate({
  report,
}: {
  report: NonNullable<ReportViewerProps["report"]>;
}) {
  const labels = useTranslations().common.analysisReportWorkspace;
  const upgradeFetcher = useFetcher<{ ok: boolean; error?: string }>();
  const revalidator = useRevalidator();
  const isLegacy = report.compatibility === "legacy";

  useEffect(() => {
    if (upgradeFetcher.data?.ok) revalidator.revalidate();
  }, [revalidator, upgradeFetcher.data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {isLegacy ? labels.upgradeTitle : labels.unsupportedTitle}
        </CardTitle>
        <CardDescription>
          {isLegacy ? labels.upgradeDescription : labels.unsupportedDescription}
        </CardDescription>
      </CardHeader>
      {isLegacy && report.upgradeEligible ? (
        <div className="space-y-3 px-6 pb-6">
          <upgradeFetcher.Form
            method="post"
            action="/api/analysis-reports/upgrade"
          >
            <input type="hidden" name="engine" value="deep_search" />
            <input type="hidden" name="artifactId" value={report.id} />
            <Button type="submit" disabled={upgradeFetcher.state !== "idle"}>
              {labels.upgradeAction}
            </Button>
          </upgradeFetcher.Form>
          {upgradeFetcher.data?.ok === false ? (
            <p className="text-destructive text-sm" role="alert">
              {labels.upgradeError}
            </p>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
