import { ExternalLinkIcon } from "lucide-react";
import { useTranslations } from "~/lib/i18n/context";
import type { DeepSearchCitationDetails } from "~/lib/services/deep-search-worker.server";
import { cn } from "~/lib/utils";

type CitationListProps = {
  citations: DeepSearchCitationDetails[];
  className?: string;
};

function parseCitationIndex(citationKey: string) {
  const match = citationKey.match(/\d+/);
  return match ? Number.parseInt(match[0], 10) : null;
}

export function DeepSearchCitationList({
  citations,
  className,
}: CitationListProps) {
  const t = useTranslations().dashboard.deepSearch;
  if (citations.length === 0) {
    return (
      <p className={cn("text-muted-foreground", "text-sm", className)}>
        {t?.citations?.empty ??
          "Citations will appear here once at least one round completes."}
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
        <li key={citation.id} className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-primary">
              {`[${index + 1}]`}
            </span>
            <p className="font-medium text-foreground">{citation.title}</p>
          </div>
          <div className="text-muted-foreground text-xs">
            {citation.authors.length > 0 && (
              <p>{citation.authors.join(", ")}</p>
            )}
            {(citation.publicationDate || citation.accessedAt) && (
              <p>
                {citation.publicationDate &&
                  `${t?.citations?.publishedPrefix ?? "Published "}${
                    citation.publicationDate
                  }`}
                {citation.publicationDate && citation.accessedAt && " · "}
                {citation.accessedAt &&
                  `${t?.citations?.accessedPrefix ?? "Accessed "}${new Date(
                    citation.accessedAt,
                  ).toLocaleDateString()}`}
              </p>
            )}
          </div>
          {citation.url && (
            <a
              href={citation.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-primary text-xs underline-offset-2 hover:underline"
            >
              {t?.citations?.viewSource ?? "View source"}
              <ExternalLinkIcon className="size-3.5" aria-hidden />
            </a>
          )}
        </li>
      ))}
    </ol>
  );
}
