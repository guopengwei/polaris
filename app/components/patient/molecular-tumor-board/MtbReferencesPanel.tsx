import { ExternalLinkIcon } from "lucide-react";

import { Markdown } from "~/components/ui/markdown";

type ParsedReference = {
  id: number;
  text: string;
  url: string | null;
  domain: string | null;
  year: string | null;
};

export function MtbReferencesPanel({
  markdown,
  openSourceLabel,
  emptyLabel,
}: {
  markdown: string;
  openSourceLabel: string;
  emptyLabel: string;
}) {
  const references = parseReferenceItems(markdown);

  if (references.length === 0) {
    return (
      <div className="space-y-3">
        <p className="text-muted-foreground text-sm">{emptyLabel}</p>
        <Markdown className="[&>*]:overflow-wrap-anywhere text-sm">
          {markdown}
        </Markdown>
      </div>
    );
  }

  return (
    <ol className="space-y-3">
      {references.map((reference) => {
        const metadata = [reference.domain, reference.year].filter(
          Boolean,
        ) as string[];

        return (
          <li key={`${reference.id}-${reference.text}`}>
            <div className="rounded-lg border border-border/70 bg-muted/10 p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex min-w-6 items-center justify-center rounded-full border border-border/80 bg-background px-1.5 py-0.5 font-medium text-xs">
                      {reference.id}
                    </span>
                    {metadata.length > 0 ? (
                      <span className="text-muted-foreground text-xs">
                        {metadata.join(" • ")}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm leading-relaxed">{reference.text}</p>
                </div>

                {reference.url ? (
                  <a
                    href={reference.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-background px-2 py-1 font-medium text-xs transition-colors hover:bg-muted"
                  >
                    <ExternalLinkIcon className="size-3.5" aria-hidden />
                    {openSourceLabel}
                  </a>
                ) : null}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function parseReferenceItems(markdown: string): ParsedReference[] {
  const lines = markdown.split(/\r?\n/);

  const items: Array<{ id: number; lines: string[] }> = [];
  let current: { id: number; lines: string[] } | null = null;

  const flush = () => {
    if (!current) return;
    if (current.lines.length === 0) return;
    items.push(current);
  };

  for (const line of lines) {
    const start = line.match(/^\s*(\d+)\s*[.)-]\s*(.*)$/);
    if (start) {
      flush();
      current = {
        id: Number.parseInt(start[1] ?? "", 10),
        lines: [start[2] ?? ""],
      };
      continue;
    }

    if (current) {
      const normalizedLine = line.trim();
      if (normalizedLine.length > 0) {
        current.lines.push(normalizedLine);
      }
    }
  }

  flush();

  return items
    .map((item) => {
      const rawText = item.lines.join(" ").replace(/\s+/g, " ").trim();
      if (!rawText) return null;

      const urlMatch = rawText.match(/https?:\/\/[^\s)\]]+/i);
      const url = urlMatch ? urlMatch[0].replace(/[.,;:!?]+$/g, "") : null;
      const text = url
        ? rawText.replace(url, "").replace(/\s+/g, " ").trim()
        : rawText;

      const yearMatch = rawText.match(/\b(?:19|20)\d{2}\b/);
      const year = yearMatch?.[0] ?? null;
      const domain = getDomainFromUrl(url);

      return {
        id: item.id,
        text: text.length > 0 ? text : rawText,
        url,
        domain,
        year,
      } satisfies ParsedReference;
    })
    .filter((item): item is ParsedReference => Boolean(item));
}

function getDomainFromUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./i, "");
  } catch {
    return null;
  }
}
