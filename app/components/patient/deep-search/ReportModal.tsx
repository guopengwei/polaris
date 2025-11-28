import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "~/components/ui/responsive-dialog";
import type {
  DeepSearchCitationDetails,
  DeepSearchReportView,
  DeepSearchRoundDetails,
} from "~/lib/services/deep-search-worker.server";
import { DeepSearchReportViewer } from "./ReportViewer";

type DeepSearchReportModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: DeepSearchReportView["report"] | null;
  citations: DeepSearchCitationDetails[];
  rounds: DeepSearchRoundDetails[];
};

export function DeepSearchReportModal({
  open,
  onOpenChange,
  report,
  citations,
  rounds,
}: DeepSearchReportModalProps) {
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="flex max-h-[90vh] w-[95vw] max-w-[1800px] flex-col p-0 sm:max-w-[1800px]">
        <ResponsiveDialogHeader className="shrink-0 border-b px-6 py-4">
          <div className="space-y-1">
            <p className="text-muted-foreground text-xs uppercase tracking-wide">
              User question
            </p>
            <ResponsiveDialogTitle className="text-left text-xl leading-snug">
              {report?.userQuery ?? "Deep Search Report"}
            </ResponsiveDialogTitle>
          </div>
        </ResponsiveDialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          <DeepSearchReportViewer
            report={report}
            citations={citations}
            rounds={rounds}
          />
        </div>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
