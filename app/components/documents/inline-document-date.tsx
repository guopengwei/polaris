import { CalendarIcon, Loader2 } from "lucide-react";
import {
  type KeyboardEvent,
  type SyntheticEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useFetcher } from "react-router";
import { toast } from "sonner";
import { Badge } from "~/components/ui/badge";
import { Input } from "~/components/ui/input";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import type { LanguageCode } from "~/lib/i18n/types";
import {
  type DocumentStatus,
  isLowConfidenceUploadDate,
  type PatientDateDisplay,
} from "~/lib/services/patient-dashboard/types";
import { cn } from "~/lib/utils";
import type { DocumentMutationResponse } from "~/types/documents";

type InlineDocumentDateProps = {
  documentId: string;
  documentDate: string | null;
  documentStatus?: DocumentStatus;
  onUpdated?: () => void;
  className?: string;
  editable?: boolean;
} & PatientDateDisplay;

type DateConfidenceBadgeProps = {
  label: string;
  detail?: string | null;
  className?: string;
};

export function DateConfidenceBadge({
  label,
  detail,
  className,
}: DateConfidenceBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex min-w-0 flex-col items-start gap-0.5",
        className,
      )}
    >
      <Badge
        variant="outline"
        className="max-w-full border-amber-300/70 bg-amber-50 text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-100"
      >
        <CalendarIcon className="size-3" aria-hidden />
        <span className="truncate">{label}</span>
      </Badge>
      {detail ? (
        <span className="max-w-full truncate text-[11px] text-muted-foreground">
          {detail}
        </span>
      ) : null}
    </span>
  );
}

export function InlineDocumentDate({
  documentId,
  documentDate,
  documentStatus,
  dateSource,
  dateConfidence,
  dateNote,
  dateLabel,
  dateDetail,
  onUpdated,
  className,
  editable = true,
}: InlineDocumentDateProps) {
  const translations = useTranslations();
  const { language } = useI18n();
  const tableStrings = translations.dashboard.documents.list.table;
  const timelineStrings = translations.dashboard.timeline;
  const loadingIndicator = translations.common.status.loadingIndicator;
  const fetcher = useFetcher<DocumentMutationResponse>();
  const isSubmitting = fetcher.state !== "idle";
  const wasSubmitting = useRef(false);
  const hasCommittedCurrentEditRef = useRef(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draftDate, setDraftDate] = useState(documentDate ?? "");

  const formattedDate = useMemo(() => {
    return formatDocumentDate(documentDate, language);
  }, [documentDate, language]);
  const lowConfidenceDisplay = useMemo(() => {
    const display: PatientDateDisplay = {
      dateSource,
      dateConfidence,
      dateNote,
      dateLabel,
      dateDetail,
    };
    const isLowConfidenceUploadFallback =
      Boolean(documentDate) && isLowConfidenceUploadDate(display);
    const detail = documentDate
      ? timelineStrings.uploadedDateDetailTemplate.replace(
          "{date}",
          documentDate,
        )
      : (dateDetail ?? null);

    return {
      isLowConfidenceUploadFallback,
      label: timelineStrings.dateUnknown || dateLabel || "Date unknown",
      detail,
    };
  }, [
    dateConfidence,
    dateDetail,
    dateLabel,
    dateNote,
    dateSource,
    documentDate,
    timelineStrings.dateUnknown,
    timelineStrings.uploadedDateDetailTemplate,
  ]);
  const displayDateText = lowConfidenceDisplay.isLowConfidenceUploadFallback
    ? lowConfidenceDisplay.detail
      ? `${lowConfidenceDisplay.label} (${lowConfidenceDisplay.detail})`
      : lowConfidenceDisplay.label
    : formattedDate;

  useEffect(() => {
    if (!isEditing) {
      setDraftDate(documentDate ?? "");
    }
  }, [documentDate, isEditing]);

  useEffect(() => {
    if (wasSubmitting.current && !isSubmitting) {
      if (fetcher.data?.status === "success") {
        toast.success(tableStrings.documentDateUpdated);
        onUpdated?.();
      } else if (fetcher.data?.status === "error") {
        toast.error(fetcher.data.message);
      }
    }
    wasSubmitting.current = isSubmitting;
  }, [fetcher.data, isSubmitting, onUpdated, tableStrings.documentDateUpdated]);

  const stopEvent = (event: SyntheticEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const closeEditor = () => {
    hasCommittedCurrentEditRef.current = false;
    setDraftDate(documentDate ?? "");
    setIsEditing(false);
  };

  const submitDate = (nextDate: string) => {
    if (hasCommittedCurrentEditRef.current) {
      return;
    }

    const normalizedNextDate = nextDate.trim();
    const currentDate = documentDate ?? "";
    const currentDateIsManualHighConfidence =
      dateSource === "manual" && dateConfidence === "high";
    if (
      normalizedNextDate === currentDate &&
      (currentDate.length === 0 || currentDateIsManualHighConfidence)
    ) {
      hasCommittedCurrentEditRef.current = false;
      setIsEditing(false);
      return;
    }

    hasCommittedCurrentEditRef.current = true;
    fetcher.submit(
      { documentDate: normalizedNextDate },
      {
        method: "PATCH",
        action: `/api/documents/${documentId}`,
      },
    );
    setIsEditing(false);
  };

  const handleDateKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      closeEditor();
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      submitDate(draftDate);
    }
  };

  const buttonAriaLabel = documentDate
    ? `${tableStrings.documentDate}: ${displayDateText}`
    : `${tableStrings.documentDate}: ${tableStrings.documentDateMissing}`;

  if (
    !documentDate &&
    (documentStatus === "pending" || documentStatus === "processing")
  ) {
    return (
      <span
        className={cn(
          "inline-flex max-w-full items-center text-muted-foreground text-xs",
          className,
        )}
      >
        {tableStrings.documentDateAwaitingExtraction}
      </span>
    );
  }

  if (!editable) {
    if (documentDate) {
      if (lowConfidenceDisplay.isLowConfidenceUploadFallback) {
        return (
          <DateConfidenceBadge
            label={lowConfidenceDisplay.label}
            detail={lowConfidenceDisplay.detail}
            className={className}
          />
        );
      }

      return (
        <span
          className={cn(
            "inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-md border border-border/60 bg-muted/15 px-2 py-1 font-medium text-foreground",
            className,
          )}
        >
          <CalendarIcon
            className="size-3.5 text-muted-foreground"
            aria-hidden
          />
          <span className="truncate">{formattedDate}</span>
        </span>
      );
    }

    return (
      <span
        className={cn(
          "inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-md border border-destructive/40 border-dashed bg-destructive/5 px-2 py-1 font-medium text-destructive",
          className,
        )}
      >
        <CalendarIcon className="size-3.5" aria-hidden />
        <span className="truncate">{tableStrings.documentDateMissing}</span>
      </span>
    );
  }

  if (isEditing) {
    return (
      <div className={cn("min-h-11 w-full min-w-0", className)}>
        <Input
          type="date"
          name="documentDate"
          autoFocus
          value={draftDate}
          onClick={stopEvent}
          onChange={(event) => {
            const nextDate = event.target.value;
            setDraftDate(nextDate);
          }}
          onKeyDown={handleDateKeyDown}
          onBlur={() => {
            submitDate(draftDate);
          }}
          className="h-11 w-full min-w-0 max-w-full rounded-md border-dashed bg-background px-2 text-sm shadow-none"
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={(event) => {
        stopEvent(event);
        if (!isSubmitting) {
          hasCommittedCurrentEditRef.current = false;
          setIsEditing(true);
        }
      }}
      title={tableStrings.documentDateTooltip}
      aria-label={buttonAriaLabel}
      aria-busy={isSubmitting || undefined}
      disabled={isSubmitting}
      className={cn(
        "group inline-flex min-h-11 max-w-full items-center justify-start rounded-md px-1.5",
        "text-left text-xs transition-colors hover:bg-muted/50 active:bg-muted/70",
        "focus-visible:outline-none focus-visible:ring-2",
        "focus-visible:ring-ring focus-visible:ring-offset-2",
        "focus-visible:ring-offset-background",
        isSubmitting && "cursor-wait",
        className,
      )}
    >
      {isSubmitting ? (
        <span className="inline-flex items-center px-1.5 text-muted-foreground">
          <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
          <span className="sr-only">{loadingIndicator}</span>
        </span>
      ) : documentDate ? (
        lowConfidenceDisplay.isLowConfidenceUploadFallback ? (
          <DateConfidenceBadge
            label={lowConfidenceDisplay.label}
            detail={lowConfidenceDisplay.detail}
          />
        ) : (
          <span className="inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-md border border-border/60 bg-muted/15 px-2 py-1 font-medium text-foreground transition-colors group-hover:border-border group-hover:bg-muted/35">
            <CalendarIcon
              className="size-3.5 text-muted-foreground"
              aria-hidden
            />
            <span className="truncate">{formattedDate}</span>
          </span>
        )
      ) : (
        <span className="inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-md border border-destructive/40 border-dashed bg-destructive/5 px-2 py-1 font-medium text-destructive">
          <CalendarIcon className="size-3.5" aria-hidden />
          <span className="truncate">{tableStrings.documentDateMissing}</span>
        </span>
      )}
    </button>
  );
}

function formatDocumentDate(
  value: string | null,
  language: LanguageCode,
): string {
  if (!value) {
    return "";
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return value;
  }
  const year = Number.parseInt(match[1] ?? "", 10);
  const month = Number.parseInt(match[2] ?? "", 10);
  const day = Number.parseInt(match[3] ?? "", 10);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(date.getTime()) ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return value;
  }
  try {
    return new Intl.DateTimeFormat(getIntlLocaleTag(language), {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(date);
  } catch {
    return value;
  }
}
