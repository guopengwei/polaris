import { CircleAlertIcon } from "lucide-react";
import { Link, useLocation } from "react-router";
import { Button } from "~/components/ui/button";
import {
  type AttentionCopy,
  useAttentionCopy,
} from "~/lib/i18n/attention-copy";
import { useTranslations } from "~/lib/i18n/context";
import type { PatientAction, PatientActions } from "~/lib/patient-actions";

export function actionLabel(issue: PatientAction, copy: AttentionCopy) {
  if (issue.kind === "configuration" && !issue.id.startsWith("document:"))
    return copy.service;
  if (issue.kind === "configuration" || issue.kind === "consent")
    return copy.document;
  return issue.kind in copy
    ? copy[issue.kind as keyof AttentionCopy]
    : copy.review;
}
export function useWorkLabels() {
  const translations = useTranslations();
  const t = translations.dashboard.sidebar.items;
  return {
    guideline_recommendation: t.guidelines,
    deep_search: t.deepSearch,
    guideline_analysis: t.guidelines,
    second_opinion: translations.supportWorkspace.layout.tabs["second-opinion"],
    trial_candidate_assessment: t.trials,
    molecular_tumor_board: t.molecularTumorBoard,
  } as Record<string, string>;
}
export function PatientActionList({ actions }: { actions: PatientActions }) {
  const copy = useAttentionCopy();
  const labels = useWorkLabels();
  const location = useLocation();
  return (
    <div className="space-y-5">
      {actions.counts.total === 0 && (
        <p role="status" className="text-muted-foreground">
          {copy.empty}
        </p>
      )}
      {(["input", "service", "resolved"] as const).map((group) => {
        const issues = actions.issues.filter((issue) => issue.group === group);
        if (!issues.length) return null;
        const list = (
          <ul key={group} className="divide-y rounded-lg border bg-card">
            {issues.map((issue) => {
              const search = new URLSearchParams(location.search);
              search.set("attention", issue.id);
              return (
                <li
                  key={issue.id}
                  className="flex min-w-0 flex-wrap items-center gap-3 p-4"
                >
                  <CircleAlertIcon
                    className="size-5 shrink-0 text-muted-foreground"
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-medium">{actionLabel(issue, copy)}</h3>
                    {issue.excluded && (
                      <p className="text-sm">{copy.excluded}</p>
                    )}
                    <p className="text-muted-foreground text-sm">
                      {copy.affected}:{" "}
                      {issue.affectedWork
                        .map((work) => labels[work] ?? copy.review)
                        .join(" · ")}
                    </p>
                  </div>
                  <Button asChild variant="outline" className="min-h-11">
                    <Link
                      data-attention-trigger={issue.id}
                      to={{ pathname: location.pathname, search: `?${search}` }}
                    >
                      {issue.canRetry ? copy.retry : copy.review}
                    </Link>
                  </Button>
                </li>
              );
            })}
          </ul>
        );
        return group === "resolved" ? (
          <details key={group}>
            <summary className="mb-2 cursor-pointer font-medium">
              {copy.resolved} ({issues.length})
            </summary>
            {list}
          </details>
        ) : (
          <section key={group} aria-label={copy[group]}>
            <h2 className="mb-2 font-semibold">
              {copy[group]} ({issues.length})
            </h2>
            {list}
          </section>
        );
      })}
    </div>
  );
}
