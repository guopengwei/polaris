import type {
  AlternativeTreatment,
  ClinicalTrialMatch,
  Confidence,
  DifferentialDiagnosis,
  Priority,
  RecommendedTest,
  Urgency,
} from "@workers/second-opinion/types";
import { InfoIcon } from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import { useTranslations } from "~/lib/i18n/context";

// Priority badge component
export function PriorityBadge({ priority }: { priority: Priority }) {
  const t = useTranslations().dashboard.secondOpinionPage.report;
  const variants = {
    critical: {
      variant: "destructive" as const,
      label: t.badges.priority.critical,
    },
    important: {
      variant: "default" as const,
      label: t.badges.priority.important,
    },
    helpful: {
      variant: "secondary" as const,
      label: t.badges.priority.helpful,
    },
  };

  const config = variants[priority] ?? {
    variant: "outline" as const,
    label: t.likelihood.unknown,
  };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}

// Urgency badge component
export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  const t = useTranslations().dashboard.secondOpinionPage.report;
  const variants = {
    immediate: {
      variant: "destructive" as const,
      className: "bg-red-600",
      label: t.badges.urgency.immediate,
    },
    high: {
      variant: "default" as const,
      className: "bg-orange-600",
      label: t.badges.urgency.high,
    },
    moderate: {
      variant: "secondary" as const,
      className: "bg-amber-600",
      label: t.badges.urgency.moderate,
    },
    routine: {
      variant: "outline" as const,
      className: "",
      label: t.badges.urgency.routine,
    },
  };

  const config = variants[urgency] ?? {
    variant: "outline" as const,
    className: "",
    label: t.likelihood.unknown,
  };
  return (
    <Badge variant={config.variant} className={config.className}>
      {config.label}
    </Badge>
  );
}

// Confidence badge component
export function ConfidenceBadge({ confidence }: { confidence: Confidence }) {
  const t = useTranslations().dashboard.secondOpinionPage.report;
  const variants = {
    high: {
      variant: "default" as const,
      className: "bg-green-600",
      label: t.badges.confidence.high,
    },
    moderate: {
      variant: "secondary" as const,
      className: "bg-yellow-600",
      label: t.badges.confidence.moderate,
    },
    low: {
      variant: "outline" as const,
      className: "",
      label: t.badges.confidence.low,
    },
  };

  const config = variants[confidence] ?? {
    variant: "outline" as const,
    className: "",
    label: t.likelihood.unknown,
  };
  return (
    <Badge variant={config.variant} className={config.className}>
      {config.label}
    </Badge>
  );
}

// Likelihood badge component
export function LikelihoodBadge({ likelihood }: { likelihood: string }) {
  const t = useTranslations().dashboard.secondOpinionPage.report;
  const label = likelihood?.trim() || t.likelihood.unknown;
  const normalized = label.toLowerCase();

  const config =
    normalized.includes("high") ||
    normalized.includes("leading") ||
    normalized.includes("probable") ||
    normalized.includes("likely")
      ? {
          variant: "destructive" as const,
          className: "bg-rose-600 text-white",
        }
      : normalized.includes("low") ||
          normalized.includes("minimal") ||
          normalized.includes("rare") ||
          normalized.includes("unlikely")
        ? {
            variant: "secondary" as const,
            className: "border-emerald-200 bg-emerald-50 text-emerald-700",
          }
        : normalized.includes("moderate") || normalized.includes("possible")
          ? {
              variant: "default" as const,
              className: "bg-amber-500 text-white",
            }
          : {
              variant: "outline" as const,
              className: "border-slate-200 bg-slate-100 text-slate-700",
            };

  return (
    <Badge
      variant={config.variant}
      className={`flex-shrink-0 ${config.className}`}
    >
      {label}
    </Badge>
  );
}

// Differential diagnosis table
export function DifferentialDiagnosisTable({
  diagnoses,
}: {
  diagnoses: DifferentialDiagnosis[];
}) {
  const t =
    useTranslations().dashboard.secondOpinionPage.report.diagnosticReview;
  if (diagnoses.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        {t.differentialDiagnoses.empty}
      </p>
    );
  }

  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-2">
      {diagnoses.map((diagnosis) => (
        <article
          key={`${diagnosis.condition}-${diagnosis.likelihood}-${diagnosis.rationale.slice(0, 30)}`}
          className="flex flex-col gap-3 rounded-lg border bg-card p-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="font-medium text-muted-foreground text-xs">
                {t.differentialDiagnoses.columns.condition}
              </p>
              <h4 className="break-words font-semibold text-base">
                {diagnosis.condition}
              </h4>
            </div>
            <LikelihoodBadge likelihood={diagnosis.likelihood} />
          </div>
          <div className="space-y-1 text-sm">
            <p className="font-medium text-muted-foreground text-xs">
              {t.differentialDiagnoses.columns.clinicalReasoning}
            </p>
            <Markdown className="[&>*]:overflow-wrap-anywhere text-muted-foreground">
              {diagnosis.rationale}
            </Markdown>
          </div>
        </article>
      ))}
    </div>
  );
}

// Recommended tests table
export function RecommendedTestsTable({ tests }: { tests: RecommendedTest[] }) {
  const t =
    useTranslations().dashboard.secondOpinionPage.report.diagnosticReview;
  if (tests.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        {t.recommendedTests.empty}
      </p>
    );
  }

  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-2">
      {tests.map((test) => (
        <article
          key={`${test.test}-${test.urgency}-${test.rationale.slice(0, 30)}`}
          className="flex flex-col gap-3 rounded-lg border bg-card p-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="font-medium text-muted-foreground text-xs">
                {t.recommendedTests.columns.test}
              </p>
              <h4 className="break-words font-semibold text-base">
                {test.test}
              </h4>
            </div>
            <UrgencyBadge urgency={test.urgency} />
          </div>
          <div className="space-y-1 text-sm">
            <p className="font-medium text-muted-foreground text-xs">
              {t.recommendedTests.columns.whyItHelps}
            </p>
            <Markdown className="[&>*]:overflow-wrap-anywhere text-muted-foreground">
              {test.rationale}
            </Markdown>
          </div>
        </article>
      ))}
    </div>
  );
}

// Alternative treatment card
export function TreatmentOptionCard({
  treatment,
}: {
  treatment: AlternativeTreatment;
}) {
  const { dashboard, common } = useTranslations();
  const t = dashboard.secondOpinionPage.report.treatmentOptions;
  return (
    <div className="space-y-3 rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between">
        <h4 className="break-words font-semibold">{treatment.name}</h4>
        <ConfidenceBadge confidence={treatment.confidence} />
      </div>

      <div className="space-y-2 text-sm">
        <div>
          <span className="break-words font-medium text-muted-foreground">
            {t.labels.evidence}{" "}
          </span>
          <span className="break-words">{treatment.evidenceLevel}</span>
          {treatment.nccnCategory && (
            <Badge variant="outline" className="ml-2">
              {common.sources.nccn} {treatment.nccnCategory}
            </Badge>
          )}
        </div>

        <div>
          <span className="break-words font-medium text-muted-foreground">
            {t.labels.rationale}{" "}
          </span>
          <Markdown className="[&>*]:overflow-wrap-anywhere inline">
            {treatment.rationale}
          </Markdown>
        </div>

        <div>
          <span className="break-words font-medium text-muted-foreground">
            {t.labels.tradeoffs}{" "}
          </span>
          <Markdown className="[&>*]:overflow-wrap-anywhere inline">
            {treatment.tradeoffs}
          </Markdown>
        </div>
      </div>
    </div>
  );
}

// Clinical trial matching card
export function ClinicalTrialCard({ trial }: { trial: ClinicalTrialMatch }) {
  const t =
    useTranslations().dashboard.secondOpinionPage.report.treatmentOptions;
  return (
    <div className="space-y-3 rounded-lg border bg-card p-4">
      <h4 className="break-words font-semibold">{trial.indication}</h4>

      {trial.biomarkers.length > 0 && (
        <div>
          <p className="mb-2 break-words font-medium text-sm">
            {t.labels.relevantBiomarkers}
          </p>
          <div className="flex flex-wrap gap-2">
            {trial.biomarkers.map((marker) => (
              <Badge key={marker} variant="default">
                {marker}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {trial.keywords.length > 0 && (
        <div>
          <p className="mb-2 break-words font-medium text-sm">
            {t.labels.searchKeywords}
          </p>
          <div className="flex flex-wrap gap-2">
            {trial.keywords.map((keyword) => (
              <Badge key={keyword} variant="secondary">
                {keyword}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Section card wrapper
export function SectionCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

// Info callout component
export function InfoCallout({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border-blue-500 border-l-4 bg-blue-50 p-4 dark:bg-blue-950">
      <div className="flex gap-3">
        <InfoIcon className="mt-0.5 size-5 flex-shrink-0 text-blue-600" />
        <div className="text-sm">{children}</div>
      </div>
    </div>
  );
}
