import { Badge } from "~/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { useTranslations } from "~/lib/i18n/context";
import type { SecondOpinionJobView } from "~/lib/queries/second-opinion.server";

export type SecondOpinionProgressCardProps = {
  job: SecondOpinionJobView;
  guidelineId: string;
};

function executionStatus(job: SecondOpinionJobView) {
  if (job.status === "completed" || job.completedAt) return "Complete";
  if (job.status === "failed") return "Needs attention";
  if (job.status === "processing" || job.startedAt || job.currentStage) {
    return "Running";
  }
  return job.attempts > 1 ? "Retrying" : "Waiting";
}

export function SecondOpinionProgressCard({
  job,
}: SecondOpinionProgressCardProps) {
  const t = useTranslations().dashboard.secondOpinionPage.progress;
  const status = executionStatus(job);
  const retrying = status === "Retrying";
  const helper =
    status === "Complete"
      ? t.stages.completed.description
      : status === "Needs attention"
        ? t.errors.generic
        : status === "Waiting"
          ? t.stages.queued.description
          : t.stages.generatingOpinion.description;

  return (
    <Card mobilePresentation="card" className="border-blue-200 bg-info/5">
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="text-base">{t.title}</CardTitle>
          <Badge
            variant={status === "Needs attention" ? "destructive" : "secondary"}
          >
            {status}
          </Badge>
        </div>
        <CardDescription>{helper}</CardDescription>
      </CardHeader>
      {retrying ? (
        <CardContent aria-live="polite">
          <p className="text-muted-foreground text-xs">
            {t.retryAttemptTemplate
              .replace("{current}", String(job.attempts))
              .replace("{max}", String(job.maxAttempts))}
          </p>
        </CardContent>
      ) : null}
    </Card>
  );
}
