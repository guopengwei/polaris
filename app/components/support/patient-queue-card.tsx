import { ArrowRightIcon } from "lucide-react";
import { Link } from "react-router";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import type { AttentionSeverity } from "~/lib/constants/attention";
import { useTranslations } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";
import type { PatientQueueItem } from "~/lib/types/support";

const severityVariant: Record<
  AttentionSeverity,
  "secondary" | "default" | "destructive" | "outline"
> = {
  low: "secondary",
  medium: "default",
  high: "destructive",
  critical: "destructive",
};

type PatientQueueCardProps = {
  item: PatientQueueItem;
  onSelect?: (patientId: string) => void;
};

export function PatientQueueCard({ item, onSelect }: PatientQueueCardProps) {
  const { patientId, displayName, diagnosis, attention, unreadCounts } = item;
  const translations = useTranslations();
  const t = translations.supportWorkspace.queue;
  const attentionLabels = t.attentionReasons;
  const attentionSummary = t.attentionSummary;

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

  return (
    <Card className="border-border/60">
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <div className="space-y-1">
          <CardTitle className="font-semibold text-lg">{displayName}</CardTitle>
          {diagnosis ? (
            <p className="text-muted-foreground text-sm">{diagnosis}</p>
          ) : null}
        </div>
        <Badge variant={severityVariant[attention.severity]}>
          {attentionLabels[attention.primaryReason] ??
            attention.primaryReason.replace("_", " ")}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="font-medium text-foreground text-sm">
            {t.patientCard.needsAttention}
          </p>
          <p className="text-muted-foreground text-sm">{summaryText}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {attention.reasons.map((reason) => (
              <Badge key={reason} variant="outline">
                {attentionLabels[reason] ?? reason.replace("_", " ")}
              </Badge>
            ))}
          </div>
        </div>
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
            to={`/dashboard/caregiver/${patientId}`}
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
