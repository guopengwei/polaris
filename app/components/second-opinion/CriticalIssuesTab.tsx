import type { SecondOpinionPayload } from "@workers/second-opinion/shared";
import {
  AlertTriangleIcon,
  ClipboardListIcon,
  ShieldAlertIcon,
} from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { InfoCallout, SectionCard, UrgencyBadge } from "./utils";

export function CriticalIssuesTab({
  report,
}: {
  report: SecondOpinionPayload;
}) {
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

  const getSeverityConfig = (severity: "critical" | "high" | "moderate") => {
    const configs = {
      critical: {
        variant: "destructive" as const,
        className: "bg-red-600",
        label: "Critical",
      },
      high: {
        variant: "destructive" as const,
        className: "bg-orange-600",
        label: "High",
      },
      moderate: {
        variant: "default" as const,
        className: "bg-amber-600",
        label: "Moderate",
      },
    };
    return configs[severity];
  };

  const hasIssues =
    report.redFlags.length > 0 || report.gapsIdentified.length > 0;

  return (
    <div className="max-w-full space-y-6 overflow-hidden py-4">
      {!hasIssues ? (
        <SectionCard
          title="Care Assessment"
          icon={<ClipboardListIcon className="size-5 text-green-600" />}
        >
          <div className="rounded-lg border-green-500 border-l-4 bg-green-50 p-4 dark:bg-green-950">
            <p className="break-words font-semibold text-green-900 text-sm dark:text-green-100">
              ✓ No Critical Issues Identified
            </p>
            <p className="mt-2 break-words text-green-800 text-sm dark:text-green-200">
              No significant red flags or critical gaps were identified in the
              current care approach. This suggests that care is being managed
              appropriately based on available information.
            </p>
          </div>
        </SectionCard>
      ) : (
        <>
          {/* Red Flags Section */}
          {report.redFlags.length > 0 && (
            <SectionCard
              title="Red Flags"
              icon={<ShieldAlertIcon className="size-5 text-red-600" />}
            >
              <InfoCallout>
                <p className="break-words font-semibold">
                  Understanding Red Flags:
                </p>
                <p className="mt-1 break-words">
                  These are concerning patterns or issues that warrant immediate
                  attention. Red flags are prioritized by severity (Critical →
                  High → Moderate). Discuss these findings with your oncologist
                  as soon as possible.
                </p>
              </InfoCallout>

              <div className="space-y-4">
                {sortedRedFlags.map((flag, idx) => {
                  const severityConfig = getSeverityConfig(flag.severity);
                  return (
                    <div
                      key={`${flag.flag.slice(0, 40)}-${flag.severity}-${idx}`}
                      className="rounded-lg border-red-500 border-l-4 bg-red-50 p-4 dark:bg-red-950"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <h4 className="break-words font-semibold text-red-900 dark:text-red-100">
                          {flag.flag}
                        </h4>
                        <Badge
                          variant={severityConfig.variant}
                          className={severityConfig.className}
                        >
                          {severityConfig.label}
                        </Badge>
                      </div>
                      <p className="mt-2 break-words text-red-800 text-sm dark:text-red-200">
                        {flag.reasoning}
                      </p>
                    </div>
                  );
                })}
              </div>
            </SectionCard>
          )}

          {/* Gaps Identified Section */}
          {report.gapsIdentified.length > 0 && (
            <SectionCard
              title="Gaps in Care"
              icon={<ClipboardListIcon className="size-5 text-amber-600" />}
            >
              <InfoCallout>
                <p className="break-words font-semibold">About Care Gaps:</p>
                <p className="mt-1 break-words">
                  These are elements of standard care that appear to be missing
                  or incomplete based on available information. Gaps are
                  prioritized by urgency (Immediate → High → Moderate →
                  Routine). Addressing these gaps could improve outcomes or
                  quality of care.
                </p>
              </InfoCallout>

              <div className="space-y-4">
                {sortedGaps.map((gap, idx) => (
                  <div
                    key={`${gap.gap.slice(0, 40)}-${gap.urgency}-${idx}`}
                    className="space-y-3 rounded-lg border bg-card p-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <h4 className="break-words font-semibold">{gap.gap}</h4>
                      <UrgencyBadge urgency={gap.urgency} />
                    </div>
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="break-words font-medium text-muted-foreground">
                          Potential Impact:{" "}
                        </span>
                        <span className="break-words text-muted-foreground">
                          {gap.impact}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          {/* Summary Guidance */}
          <SectionCard
            title="How to Address These Issues"
            icon={<AlertTriangleIcon className="size-5 text-blue-600" />}
          >
            <div className="space-y-3 text-sm">
              <p className="break-words font-medium">Recommended Next Steps:</p>
              <ol className="list-decimal space-y-2 pl-5">
                <li className="break-words">
                  <strong>Review with Your Oncologist:</strong> Share this
                  second opinion report with your care team. Ask them to address
                  each red flag and gap identified.
                </li>
                <li className="break-words">
                  <strong>Prioritize by Severity/Urgency:</strong> Focus first
                  on critical/immediate issues, then work through high-priority
                  items.
                </li>
                <li className="break-words">
                  <strong>Document Responses:</strong> Keep notes on how your
                  oncologist addresses each concern. If explanations are
                  unclear, ask for clarification.
                </li>
                <li className="break-words">
                  <strong>Consider a Second Medical Opinion:</strong> If you
                  have concerns about how issues are being addressed, you may
                  want to consult another oncologist in person.
                </li>
              </ol>
            </div>
          </SectionCard>
        </>
      )}
    </div>
  );
}
