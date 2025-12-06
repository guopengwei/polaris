import { ArrowRightIcon } from "lucide-react";
import { Link } from "react-router";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import type { AttentionSeverity } from "~/lib/constants/attention";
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

type PatientCardProps = {
  item: PatientQueueItem;
  onSelect?: (patientId: string) => void;
};

export function PatientCard({ item, onSelect }: PatientCardProps) {
  const { patientId, displayName, diagnosis, attention, unreadCounts } = item;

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
          {attention.primaryReason.replace("_", " ")}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="font-medium text-foreground text-sm">Needs attention</p>
          <p className="text-muted-foreground text-sm">{attention.summary}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {attention.reasons.map((reason) => (
              <Badge key={reason} variant="outline">
                {reason.replace("_", " ")}
              </Badge>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          <span className="text-muted-foreground">
            Messages: <strong>{unreadCounts.messages}</strong>
          </span>
          <span className="text-muted-foreground">
            Tasks: <strong>{unreadCounts.tasks}</strong>
          </span>
          <span className="text-muted-foreground">
            Documents: <strong>{unreadCounts.documents}</strong>
          </span>
        </div>
        <Button
          asChild
          className="w-full"
          variant="outline"
          onClick={() => onSelect?.(patientId)}
        >
          <Link
            to={`/dashboard/support/${patientId}`}
            prefetch="intent"
            aria-label={`Open workspace for ${displayName}`}
          >
            Open workspace
            <ArrowRightIcon className="ml-2 size-4" aria-hidden />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
