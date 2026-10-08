import { ArrowRightIcon } from "lucide-react";
import { Link } from "react-router";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import type { AttentionSeverity } from "~/lib/constants/attention";
import { useAttentionCopy } from "~/lib/i18n/attention-copy";
import { useTranslations } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";
import { supportPatientRoutes } from "~/lib/routes";
import type { PatientQueueItem } from "~/lib/types/support";
import { AttentionReasonIcon } from "./attention-reason-icons";
import { SLACountdown } from "./sla-countdown";

const severityVariant: Record<
  AttentionSeverity,
  "secondary" | "default" | "destructive" | "outline"
> = {
  low: "secondary",
  medium: "default",
  high: "destructive",
  critical: "destructive",
};

const severityBorder: Record<AttentionSeverity, string> = {
  critical: "border-l-red-500",
  high: "border-l-orange-500",
  medium: "border-l-yellow-500",
  low: "border-l-slate-300 dark:border-l-slate-700",
};

type PatientQueueCardProps = {
  item: PatientQueueItem;
  onSelect?: (patientId: string) => void;
  compact?: boolean;
};

export function PatientQueueCard({
  item,
  onSelect,
  compact,
}: PatientQueueCardProps) {
  const { patientId, displayName, diagnosis, attention, unreadCounts } = item;
  const attentionCopy = useAttentionCopy();
  const translations = useTranslations();
  const t = translations.supportWorkspace.queue;
  const attentionLabels = t.attentionReasons;
  const attentionSummary = t.attentionSummary;

  const isCritical = attention.severity === "critical";
  const isHighOrCritical = ["high", "critical"].includes(attention.severity);

  const summaryText =
    attention.summaries.length > 0
      ? attention.summaries
          .map((entry) => {
            const translation = attentionSummary[entry.reason];
            if (entry.count && entry.count > 0 && translation) {
              if (
                entry.count === 1 &&
                "singular" in translation &&
                translation.singular
              ) {
                return translation.singular;
              }
              if (
                "pluralTemplate" in translation &&
                translation.pluralTemplate
              ) {
                return formatTranslation(translation.pluralTemplate, {
                  count: entry.count,
                });
              }
            }
            return (
              translation?.label ??
              attentionLabels[entry.reason] ??
              entry.reason.replace("_", " ")
            );
          })
          .join(" • ")
      : attention.summary;

  const attentionLink = item.actionCounts?.total ? (
    <Button asChild variant="outline" className="min-h-11">
      <Link to={`${supportPatientRoutes.workspace(patientId)}/needs-attention`}>
        {attentionCopy.title} ({item.actionCounts.total})
      </Link>
    </Button>
  ) : null;

  return (
    <Card
      className={`border-border/60 border-l-4 ${severityBorder[attention.severity]}`}
    >
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 font-semibold text-lg">
            {isCritical && (
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75 motion-reduce:hidden" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-red-600" />
              </span>
            )}
            {displayName}
          </CardTitle>
          {diagnosis ? (
            <p className="text-muted-foreground text-sm">{diagnosis}</p>
          ) : null}
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge variant={severityVariant[attention.severity]}>
            {attentionLabels[attention.primaryReason] ??
              attention.primaryReason.replace("_", " ")}
          </Badge>
          {isHighOrCritical && (
            <SLACountdown
              detectedAt={attention.detectedAt}
              reason={attention.primaryReason}
              className="text-[10px] uppercase tracking-wider"
            />
          )}
        </div>
      </CardHeader>
      {attentionLink}
      <CardContent className="space-y-4">
        {!compact && (
          <div>
            <p className="font-medium text-foreground text-sm">
              {t.patientCard.needsAttention}
            </p>
            <p className="text-muted-foreground text-sm">{summaryText}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {attention.reasons.map((reason) => (
                <div
                  key={reason}
                  className="flex items-center gap-1 rounded-md border border-border/60 bg-muted/30 px-2 py-1"
                  title={attentionLabels[reason] ?? reason.replace("_", " ")}
                >
                  <AttentionReasonIcon reason={reason} className="size-3.5" />
                  <span className="text-muted-foreground text-xs">
                    {attentionLabels[reason] ?? reason.replace("_", " ")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-4 text-sm">
          <span className="text-muted-foreground">
            {t.patientCard.counts.messages}:{" "}
            <strong>{unreadCounts.messages}</strong>
          </span>
          <span className="text-muted-foreground">
            {t.patientCard.counts.tasks}: <strong>{unreadCounts.tasks}</strong>
          </span>
          <span className="text-muted-foreground">
            {t.patientCard.counts.documents}:{" "}
            <strong>{unreadCounts.documents}</strong>
          </span>
        </div>
        <Button
          asChild
          className="w-full"
          variant="outline"
          onClick={() => onSelect?.(patientId)}
        >
          <Link
            to={supportPatientRoutes.workspace(patientId)}
            prefetch="intent"
            aria-label={formatTranslation(t.patientCard.openWorkspaceAria, {
              name: displayName,
            })}
          >
            {t.patientCard.openWorkspace}
            <ArrowRightIcon className="ml-2 size-4" aria-hidden />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
