import {
  ChevronDownIcon,
  DownloadIcon,
  Loader2Icon,
  MailIcon,
  PrinterIcon,
} from "lucide-react";
import { useMemo } from "react";

import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { cn } from "~/lib/utils";

type ReportActionLabels = {
  downloadPdf: string;
  emailReport: string;
  printFallback: string;
  generatingPdf: string;
  pdfUnavailable: string;
  menuAriaLabel: string;
};

type ReportActionMenuProps = {
  downloadHref: string | null;
  onEmail: () => void;
  onPrint: () => void;
  isPdfReady: boolean;
  isPdfGenerating: boolean;
  isPdfFailed: boolean;
  labels: ReportActionLabels;
  className?: string;
  forceMenuContentMount?: boolean;
};

export function ReportActionMenu({
  downloadHref,
  onEmail,
  onPrint,
  isPdfReady,
  isPdfGenerating,
  isPdfFailed,
  labels,
  className,
  forceMenuContentMount = false,
}: ReportActionMenuProps) {
  const canDownload = isPdfReady && Boolean(downloadHref);
  const canEmail = isPdfReady;

  const primaryLabel = useMemo(() => {
    if (canDownload) {
      return labels.downloadPdf;
    }

    if (isPdfGenerating) {
      return labels.generatingPdf;
    }

    if (isPdfFailed) {
      return labels.pdfUnavailable;
    }

    return labels.generatingPdf;
  }, [canDownload, isPdfFailed, isPdfGenerating, labels]);

  const handleDownload = () => {
    if (!canDownload || !downloadHref || typeof window === "undefined") {
      return;
    }

    window.location.assign(downloadHref);
  };

  const primaryIcon = canDownload ? (
    <DownloadIcon className="size-4" aria-hidden />
  ) : isPdfGenerating ? (
    <Loader2Icon
      className="size-4 animate-spin motion-reduce:animate-none"
      aria-hidden
    />
  ) : (
    <DownloadIcon className="size-4" aria-hidden />
  );

  return (
    <div className={cn("inline-flex items-stretch", className)}>
      <Button
        type="button"
        variant="outline"
        className="h-11 rounded-e-none px-3 sm:px-4"
        onClick={handleDownload}
        disabled={!canDownload}
        data-testid="report-action-primary"
      >
        {primaryIcon}
        <span
          data-testid="report-action-primary-label"
          className="sr-only sm:not-sr-only"
        >
          {primaryLabel}
        </span>
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-11 rounded-s-none border-s-0"
            aria-label={labels.menuAriaLabel}
          >
            <ChevronDownIcon className="size-4" aria-hidden />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          className="w-48"
          {...(forceMenuContentMount ? { forceMount: true } : {})}
        >
          <DropdownMenuItem
            data-testid="report-action-download-item"
            disabled={!canDownload}
            onSelect={(event) => {
              event.preventDefault();
              handleDownload();
            }}
          >
            <DownloadIcon className="size-4" aria-hidden />
            {labels.downloadPdf}
          </DropdownMenuItem>

          <DropdownMenuItem
            data-testid="report-action-email-item"
            disabled={!canEmail}
            onSelect={(event) => {
              event.preventDefault();
              if (!canEmail) {
                return;
              }
              onEmail();
            }}
          >
            <MailIcon className="size-4" aria-hidden />
            {labels.emailReport}
          </DropdownMenuItem>

          <DropdownMenuItem
            data-testid="report-action-print-item"
            onSelect={(event) => {
              event.preventDefault();
              onPrint();
            }}
          >
            <PrinterIcon className="size-4" aria-hidden />
            {labels.printFallback}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export type { ReportActionLabels, ReportActionMenuProps };
