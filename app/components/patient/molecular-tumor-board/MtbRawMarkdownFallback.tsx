import { MtbReportStatusPlaceholder } from "~/components/patient/molecular-tumor-board/MtbReportStatusPlaceholder";
import { CardContent } from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import type { MarkdownComponents } from "~/components/ui/markdown-types";

type MtbTaskStatus = "queued" | "processing" | "failed" | "completed";

export function MtbRawMarkdownFallback({
  reportMarkdown,
  reportStatus,
  reportMarkdownClassName,
  reportMarkdownComponents,
  processingHint,
  queuedHint,
  failedHint,
  emptyReportHint,
  retryLabel,
  isRetrying,
  onRetry,
}: {
  reportMarkdown: string | null;
  reportStatus: MtbTaskStatus;
  reportMarkdownClassName: string;
  reportMarkdownComponents: MarkdownComponents;
  processingHint: string;
  queuedHint: string;
  failedHint: string;
  emptyReportHint: string;
  retryLabel: string;
  isRetrying: boolean;
  onRetry?: () => void;
}) {
  return (
    <CardContent className="flex flex-col p-0">
      {reportMarkdown ? (
        <div className="print:hidden">
          <div className="space-y-4 p-6 md:p-8">
            <Markdown
              className={reportMarkdownClassName}
              components={reportMarkdownComponents}
            >
              {reportMarkdown}
            </Markdown>
          </div>
        </div>
      ) : (
        <MtbReportStatusPlaceholder
          status={reportStatus}
          processingHint={processingHint}
          queuedHint={queuedHint}
          failedHint={failedHint}
          emptyReportHint={emptyReportHint}
          retryLabel={retryLabel}
          isRetrying={isRetrying}
          onRetry={onRetry}
        />
      )}
    </CardContent>
  );
}
