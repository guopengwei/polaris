import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import {
  AlertTriangleIcon,
  ClipboardListIcon,
  ShieldAlertIcon,
} from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { Markdown } from "~/components/ui/markdown";
import { useTranslations } from "~/lib/i18n/context";
import { InfoCallout, SectionCard, UrgencyBadge } from "./utils";

export function CriticalIssuesTab({
  report,
}: {
  report: SecondOpinionPayload;
}) {
  const translations = useTranslations();
  const t = translations.dashboard.secondOpinionPage.report.criticalIssues;
  const badgesT = translations.dashboard.secondOpinionPage.report.badges;
  const common = translations.common;
  // Sort red flags by severity
  const sortedRedFlags = [...report.redFlags].sort((a, b) => {
    const severityOrder = { critical: 0, high: 1, moderate: 2 };
    return severityOrder[a.severity] - severityOrder[b.severity];
  });

  // Sort gaps by urgency
  const sortedGaps = [...report.gapsIdentified].sort((a, b) => {
    const urgencyOrder = { immediate: 0, high: 1, moderate: 2, routine: 3 };
    return urgencyOrder[a.urgency] - urgencyOrder[b.urgency];
  });

  const getSeverityConfig = (severity: string) => {
    const configs = {
      critical: {
        variant: "destructive" as const,
        className: "bg-red-600",
        label: badgesT.severity.critical,
      },
      high: {
        variant: "destructive" as const,
        className: "bg-orange-600",
        label: badgesT.severity.high,
      },
      moderate: {
        variant: "default" as const,
        className: "bg-amber-600",
        label: badgesT.severity.moderate,
      },
    };
    return (
      configs[severity as keyof typeof configs] ?? {
        variant: "outline" as const,
        className: "",
        label: common.messages.unknown,
      }
    );
  };

  const hasIssues =
    report.redFlags.length > 0 || report.gapsIdentified.length > 0;

  return (
    <div className="w-full min-w-0 space-y-6 py-4">
      {!hasIssues ? (
        <SectionCard
          title={t.noIssues.title}
          icon={<ClipboardListIcon className="size-5 text-success" />}
        >
          <div className="rounded-lg border-green-500 border-l-4 bg-success/5 p-4 dark:bg-green-950">
            <p className="break-words font-semibold text-sm text-success-foreground dark:text-green-100">
              {t.noIssues.goodTitle}
            </p>
            <p className="mt-2 break-words text-sm text-success-foreground dark:text-green-200">
              {t.noIssues.goodDescription}
            </p>
          </div>
        </SectionCard>
      ) : (
        <>
          {/* Red Flags Section */}
          {report.redFlags.length > 0 && (
            <SectionCard
              title={t.redFlags.title}
              icon={<ShieldAlertIcon className="size-5 text-destructive" />}
            >
              <InfoCallout>
                <p className="break-words font-semibold">
                  {t.redFlags.calloutTitle}
                </p>
                <p className="mt-1 break-words">
                  {t.redFlags.calloutDescription}
                </p>
              </InfoCallout>

              <div className="space-y-4">
                {sortedRedFlags.map((flag) => {
                  const severityConfig = getSeverityConfig(flag.severity);
                  return (
                    <div
                      key={`${flag.flag}-${flag.severity}`}
                      className="rounded-lg border-red-500 border-l-4 bg-destructive/5 p-4 dark:bg-red-950"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <h4 className="break-words font-semibold text-destructive-foreground dark:text-red-100">
                          {flag.flag}
                        </h4>
                        <Badge
                          variant={severityConfig.variant}
                          className={severityConfig.className}
                        >
                          {severityConfig.label}
                        </Badge>
                      </div>
                      <Markdown className="[&>*]:overflow-wrap-anywhere mt-2 text-destructive-foreground text-sm dark:text-red-200">
                        {flag.reasoning}
                      </Markdown>
                    </div>
                  );
                })}
              </div>
            </SectionCard>
          )}

          {/* Gaps Identified Section */}
          {report.gapsIdentified.length > 0 && (
            <SectionCard
              title={t.gaps.title}
              icon={<ClipboardListIcon className="size-5 text-amber-600" />}
            >
              <InfoCallout>
                <p className="break-words font-semibold">
                  {t.gaps.calloutTitle}
                </p>
                <p className="mt-1 break-words">{t.gaps.calloutDescription}</p>
              </InfoCallout>

              <div className="space-y-4">
                {sortedGaps.map((gap) => (
                  <div
                    key={`${gap.gap}-${gap.urgency}`}
                    className="space-y-3 rounded-lg border bg-card p-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <h4 className="break-words font-semibold">{gap.gap}</h4>
                      <UrgencyBadge urgency={gap.urgency} />
                    </div>
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="break-words font-medium text-muted-foreground">
                          {t.gaps.potentialImpactLabel}{" "}
                        </span>
                        <Markdown className="[&>*]:overflow-wrap-anywhere inline text-muted-foreground">
                          {gap.impact}
                        </Markdown>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          {/* Summary Guidance */}
          <SectionCard
            title={t.guidance.title}
            icon={<AlertTriangleIcon className="size-5 text-info" />}
          >
            <div className="space-y-3 text-sm">
              <p className="break-words font-medium">
                {t.guidance.recommendedNextSteps}
              </p>
              <ol className="list-decimal space-y-2 pl-5">
                <li className="break-words">
                  <strong>{t.guidance.steps.reviewTitle}</strong>{" "}
                  {t.guidance.steps.reviewDescription}
                </li>
                <li className="break-words">
                  <strong>{t.guidance.steps.prioritizeTitle}</strong>{" "}
                  {t.guidance.steps.prioritizeDescription}
                </li>
                <li className="break-words">
                  <strong>{t.guidance.steps.documentTitle}</strong>{" "}
                  {t.guidance.steps.documentDescription}
                </li>
                <li className="break-words">
                  <strong>{t.guidance.steps.considerTitle}</strong>{" "}
                  {t.guidance.steps.considerDescription}
                </li>
              </ol>
            </div>
          </SectionCard>
        </>
      )}
    </div>
  );
}
