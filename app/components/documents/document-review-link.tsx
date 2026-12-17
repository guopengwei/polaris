import { Link, useLocation } from "react-router";
import { useAttentionCopy } from "~/lib/i18n/attention-copy";
import { useTranslations } from "~/lib/i18n/context";

export function DocumentReviewLink({
  documentId,
  title,
  reason,
}: {
  documentId: string;
  title: string | null;
  reason?: string | null;
}) {
  const copy = useAttentionCopy();
  const status = useTranslations().dashboard.documents.detail.jobStatus;
  const location = useLocation();
  const search = new URLSearchParams(location.search);
  search.set("attention", `document:${documentId}`);
  const label =
    reason === "technical_failure"
      ? status.retryProcessing
      : reason === "missing_clinical_dates"
        ? status.reviewDates
        : copy.document;
  return (
    <Link
      to={{ pathname: location.pathname, search: `?${search}` }}
      data-attention-trigger={`document:${documentId}`}
      aria-label={title ? `${label}: ${title}` : label}
      onClick={(event) => event.stopPropagation()}
      className="inline-flex min-h-11 items-center text-link text-sm underline underline-offset-4"
    >
      {label}
    </Link>
  );
}
