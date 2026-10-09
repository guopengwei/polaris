import { Link, useLocation } from "react-router";
import { useAttentionCopy } from "~/lib/i18n/attention-copy";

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
  const location = useLocation();
  const search = new URLSearchParams(location.search);
  search.set("attention", `document:${documentId}`);
  const label =
    reason === "missing_clinical_dates" ? copy.dateReviewTitle : copy.document;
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
