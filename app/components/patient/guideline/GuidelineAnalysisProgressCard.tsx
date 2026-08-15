import { Badge } from "~/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { useTranslations } from "~/lib/i18n/context";
import type { GuidelineJobView } from "~/lib/queries/guidelines.server";

export type GuidelineAnalysisProgressCardProps = {
  job: GuidelineJobView | null;
  guidelineId: string;
  status?: "failed";
};

function executionStatus(job: GuidelineJobView | null, status?: "failed") {
  if (status === "failed") return "Needs attention";
  if (!job) return "Waiting";
  if (job.status === "completed") return "Complete";
  if (job.status === "failed") return "Needs attention";
  if (job.status === "processing") return "Running";
  return job.attempts > 1 ? "Retrying" : "Waiting";
}

export function GuidelineAnalysisProgressCard({
  job,
  status: statusOverride,
}: GuidelineAnalysisProgressCardProps) {
  const t = useTranslations().dashboard.guidelines.progress;
  const status = executionStatus(job, statusOverride);
  const retrying = status === "Retrying";
  const helper =
    status === "Complete"
      ? t.stages.completed.description
      : status === "Needs attention"
        ? t.errors.generic
        : status === "Waiting"
          ? t.stages.queued.description
          : t.stages.analyzing.description;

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
      {retrying && job ? (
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
