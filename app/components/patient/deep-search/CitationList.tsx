import { ExternalLinkIcon } from "lucide-react";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import type { DeepSearchCitationDetails } from "~/lib/services/deep-search-worker.server";
import { cn, formatDate } from "~/lib/utils";

type CitationListProps = {
  citations: DeepSearchCitationDetails[];
  className?: string;
  dateFormat?: "iso" | "localized";
};

function parseCitationIndex(citationKey: string) {
  const match = citationKey.match(/\d+/);
  return match ? Number.parseInt(match[0], 10) : null;
}

export function DeepSearchCitationList({
  citations,
  className,
  dateFormat = "localized",
}: CitationListProps) {
  const t = useTranslations().dashboard.deepSearch;
  const { language } = useI18n();

  if (citations.length === 0) {
    return (
      <p className={cn("text-muted-foreground", "text-sm", className)}>
        {t.citations.empty}
      </p>
    );
  }

  const sortedCitations = [...citations].sort((left, right) => {
    const leftIndex = parseCitationIndex(left.citationKey);
    const rightIndex = parseCitationIndex(right.citationKey);
    if (leftIndex !== null && rightIndex !== null) {
      return leftIndex - rightIndex;
    }
    if (leftIndex !== null) {
      return -1;
    }
    if (rightIndex !== null) {
      return 1;
    }
    return left.citationKey.localeCompare(right.citationKey);
  });

  return (
    <ol className={cn("space-y-3", "text-sm", className)}>
      {sortedCitations.map((citation, index) => (
        <li
          key={citation.id}
          className="grid min-w-0 grid-cols-[2rem_minmax(0,1fr)] gap-x-2 border-border/70 border-b pb-3 last:border-b-0 last:pb-0"
        >
          <span className="font-semibold text-primary tabular-nums">
            {`[${index + 1}]`}
          </span>
          <div className="min-w-0 space-y-1">
            <p className="break-words font-medium text-foreground leading-5">
              {citation.title}
            </p>
            <div className="break-words text-muted-foreground text-xs leading-5">
              {citation.authors.length > 0 && (
                <p>{citation.authors.join(", ")}</p>
              )}
              {(citation.publicationDate || citation.accessedAt) && (
                <p>
                  {citation.publicationDate &&
                    `${t.citations.publishedPrefix}${citation.publicationDate}`}
                  {citation.publicationDate && citation.accessedAt && " · "}
                  {citation.accessedAt &&
                    `${t.citations.accessedPrefix}${
                      dateFormat === "iso"
                        ? formatDate(citation.accessedAt, "yyyy-MM-dd")
                        : new Date(citation.accessedAt).toLocaleDateString(
                            getIntlLocaleTag(language),
                          )
                    }`}
                </p>
              )}
            </div>
            {citation.url && (
              <a
                href={citation.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-1 font-medium text-primary text-xs underline-offset-2 hover:underline sm:min-h-0"
              >
                {t.citations.viewSource}
                <ExternalLinkIcon className="size-3.5" aria-hidden />
              </a>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
