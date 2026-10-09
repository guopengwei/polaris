import { CircleAlertIcon } from "lucide-react";
import { Link, useLocation } from "react-router";
import { Button } from "~/components/ui/button";
import {
  type AttentionCopy,
  useAttentionCopy,
} from "~/lib/i18n/attention-copy";
import { useTranslations } from "~/lib/i18n/context";
import type { PatientAction, PatientActions } from "~/lib/patient-actions";

import { documentReviewExplanation } from "./document-review-guidance";

export function actionLabel(issue: PatientAction, copy: AttentionCopy) {
  if (
    issue.kind === "document" &&
    issue.reasonCode === "missing_clinical_dates"
  )
    return copy.dateReviewTitle;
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
                  className="flex min-w-0 flex-col gap-3 p-4 sm:flex-row sm:items-start"
                >
                  <CircleAlertIcon
                    className="hidden size-5 shrink-0 text-muted-foreground sm:mt-1 sm:block"
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="break-words font-medium">
                      {issue.sourceDocumentTitle || actionLabel(issue, copy)}
                    </h3>
                    {issue.id.startsWith("document:") && (
                      <>
                        {issue.sourceDocumentTitle && (
                          <p className="font-medium text-sm">
                            {actionLabel(issue, copy)}
                          </p>
                        )}
                        <p className="max-w-3xl text-muted-foreground text-sm">
                          {documentReviewExplanation(issue, copy)}
                        </p>
                      </>
                    )}
                    {issue.excluded && (
                      <p className="text-sm">{copy.excluded}</p>
                    )}
                    {issue.affectedWork.length > 0 && (
                      <p className="text-muted-foreground text-sm">
                        {copy.affected}:{" "}
                        {issue.affectedWork
                          .map((work) => labels[work] ?? copy.review)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                  <Button
                    asChild
                    variant="outline"
                    className="h-auto min-h-11 whitespace-normal sm:max-w-52 sm:shrink-0"
                  >
                    <Link
                      aria-label={`${issue.canRetry ? copy.retry : actionLabel(issue, copy)}${issue.sourceDocumentTitle ? `: ${issue.sourceDocumentTitle}` : ""}`}
                      data-attention-trigger={issue.id}
                      to={{ pathname: location.pathname, search: `?${search}` }}
                    >
                      {issue.canRetry ? copy.retry : actionLabel(issue, copy)}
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
