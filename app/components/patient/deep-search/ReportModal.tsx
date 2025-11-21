import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import type {
  DeepSearchCitationDetails,
  DeepSearchReportView,
} from "~/lib/services/deep-search-worker.server";
import { DeepSearchReportViewer } from "./ReportViewer";

type DeepSearchReportModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: DeepSearchReportView["report"] | null;
  citations: DeepSearchCitationDetails[];
};

export function DeepSearchReportModal({
  open,
  onOpenChange,
  report,
  citations,
}: DeepSearchReportModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-[95vw] max-w-[1800px] flex-col p-0 sm:max-w-[1800px]">
        <DialogHeader className="shrink-0 border-b px-6 py-4">
          <div className="space-y-1">
            <p className="text-muted-foreground text-xs uppercase tracking-wide">
              User question
            </p>
            <DialogTitle className="text-left text-xl leading-snug">
              {report?.userQuery ?? "Deep Search Report"}
            </DialogTitle>
          </div>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          <DeepSearchReportViewer report={report} citations={citations} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
