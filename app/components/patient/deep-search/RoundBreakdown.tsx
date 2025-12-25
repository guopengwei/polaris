import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";

import { Badge } from "~/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import { DEEP_SEARCH_FALLBACK_ROUND_SUMMARY } from "~/lib/constants/deep-search";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import type { DeepSearchRoundDetails } from "~/lib/services/deep-search-worker.server";
import { cn } from "~/lib/utils";

type RoundBreakdownProps = {
  round: DeepSearchRoundDetails;
  defaultOpen?: boolean;
};

export function RoundBreakdown({ round, defaultOpen }: RoundBreakdownProps) {
  const [open, setOpen] = useState(Boolean(defaultOpen));
  const t = useTranslations().dashboard.deepSearch;
  const tv = t.reportViewer;
  const { language } = useI18n();
  const summary =
    round.summary?.trim() === DEEP_SEARCH_FALLBACK_ROUND_SUMMARY
      ? t.errors.roundSummaryFallback
      : round.summary;

  return (
    <Card className="border-border/60">
      <Collapsible open={open} onOpenChange={setOpen}>
        <CardHeader className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge variant="outline">
              {tv.rounds.badgeTemplate.replace(
                "{n}",
                String(round.roundNumber),
              )}
            </Badge>
            <span className="text-muted-foreground text-xs">
              {round.completedAt
                ? new Date(round.completedAt).toLocaleString(
                    getIntlLocaleTag(language),
                  )
                : tv.rounds.inProgress}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <CardTitle className="text-base leading-tight">{summary}</CardTitle>
            <CollapsibleTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center rounded-md border px-2 py-1 text-muted-foreground text-xs transition hover:bg-muted"
              >
                <ChevronDownIcon
                  className={cn(
                    "size-4 transition-transform",
                    open ? "rotate-180" : "rotate-0",
                  )}
                  aria-hidden
                />
                <span className="sr-only">{tv.rounds.toggleDetails}</span>
              </button>
            </CollapsibleTrigger>
          </div>
          <CardDescription className="text-xs">
            {`${tv.rounds.queryPrefix} `}
            <span className="font-medium">{round.queryUsed}</span>
          </CardDescription>
        </CardHeader>
        <CollapsibleContent>
          <CardContent className="space-y-4">
            {round.keyFindings.length > 0 && (
              <section className="space-y-2">
                <p className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">
                  {tv.rounds.keyFindings}
                </p>
                <ul className="space-y-2 text-muted-foreground text-sm leading-relaxed">
                  {round.keyFindings.map((finding) => {
                    const findingKey =
                      finding.statement ??
                      finding.rationale ??
                      finding.focus ??
                      finding.citationKeys.join("-") ??
                      crypto.randomUUID();
                    return (
                      <li
                        key={findingKey}
                        className="rounded-md border border-border/50 p-3"
                      >
                        <p className="font-medium text-foreground">
                          {finding.statement}{" "}
                          {finding.citationKeys.length > 0 && (
                            <span className="text-primary">
                              {finding.citationKeys.join("")}
                            </span>
                          )}
                        </p>
                        {finding.rationale && (
                          <p className="mt-1 text-xs">{finding.rationale}</p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {round.recommendations.length > 0 && (
              <section className="space-y-2">
                <p className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">
                  {tv.rounds.recommendationsTitle}
                </p>
                <ul className="space-y-2 text-muted-foreground text-sm">
                  {round.recommendations.map((rec) => {
                    const recommendationKey =
                      rec.action ??
                      rec.citationKeys.join("-") ??
                      crypto.randomUUID();
                    return (
                      <li
                        key={recommendationKey}
                        className="flex items-start gap-2 rounded-md bg-muted/40 p-3"
                      >
                        <span className="mt-1 size-1.5 rounded-full bg-primary" />
                        <span className="text-foreground">
                          {rec.action}{" "}
                          {rec.citationKeys.length > 0 && (
                            <span className="text-primary">
                              {rec.citationKeys.join("")}
                            </span>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
