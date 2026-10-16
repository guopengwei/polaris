import { Link } from "react-router";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import type { MtbResult } from "~/lib/analysis-report/mtb-result";
import { renderMtbReferences } from "~/lib/analysis-report/mtb-result-markdown";
import { useTranslations } from "~/lib/i18n/context";
import { MtbReferencesPanel } from "../MtbReferencesPanel";
import { MtbAlterationTable } from "./MtbAlterationTable";

export function MtbStructuredReport({
  result,
  audience,
  trialMatchingHref,
}: {
  result: MtbResult;
  audience: "patient" | "caregiver" | "support";
  trialMatchingHref: string;
}) {
  const t = useTranslations();
  const labels = t.dashboard.molecularTumorBoard.result;
  const list = (items: string[]) => (
    <ul className="list-disc space-y-2 ps-5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
  return (
    <div
      className="min-w-0 space-y-8 p-4 text-sm [overflow-wrap:anywhere] sm:p-6"
      lang={result.language}
      dir={result.language === "ar" ? "rtl" : "ltr"}
    >
      <section
        aria-label={labels.summary.title}
        className="space-y-3 rounded-xl border bg-muted/20 p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold text-lg">{labels.summary.title}</h3>
          <Badge variant="outline">
            {labels.summary[result.summary.assessmentStatus]}
          </Badge>
        </div>
        <p className="max-w-prose text-base leading-relaxed">
          {result.summary.plainLanguage}
        </p>
        <p className="font-medium">{result.summary.clinicianHeadline}</p>
        <p className="text-muted-foreground">
          {Object.values(result.tumorContext).filter(Boolean).join(" · ")}
        </p>
        <p>
          {labels.markdown.specimen}:{" "}
          {Object.values(result.specimen).filter(Boolean).join(" · ") ||
            labels.markdown.unavailable}{" "}
          · {labels.markdown.assay}:{" "}
          {result.assay.platform ?? labels.markdown.unavailable}
        </p>
        <p className="border-t pt-3 font-medium">
          {labels.summary.reviewRequired}
        </p>
      </section>
      <section className="space-y-3">
        <h3 className="font-semibold text-lg">{labels.biomarkers.title}</h3>
        <div className="flex flex-wrap gap-2">
          {result.biomarkers.length ? (
            result.biomarkers.map((b) => (
              <div
                key={`${b.key}-${b.value}`}
                className="max-w-full rounded-lg border bg-muted/20 px-3 py-2"
              >
                <p>
                  <strong>
                    {b.key === "other"
                      ? labels.biomarkers.title
                      : b.key === "pdl1"
                        ? "PD-L1"
                        : b.key.toUpperCase()}
                  </strong>{" "}
                  · {b.value}
                </p>
                {b.interpretation && <p>{b.interpretation}</p>}
                {b.evidence.map((e) => (
                  <p
                    key={`${e.sourceRef}-${e.locator}`}
                    className="text-muted-foreground text-xs"
                  >
                    {result.references.find((r) => r.id === e.sourceRef)?.title}{" "}
                    · {e.locator}
                  </p>
                ))}
              </div>
            ))
          ) : (
            <p>{labels.markdown.noFindings}</p>
          )}
        </div>
      </section>
      <MtbAlterationTable result={result} labels={labels} />
      <section className="space-y-3 rounded-lg border p-4">
        <h3 className="font-semibold text-lg">{labels.gaps.title}</h3>
        {list(result.dataGaps)}
        {result.conflicts.length > 0 && (
          <>
            <h4 className="font-medium">{labels.gaps.conflicts}</h4>
            {list(
              result.conflicts.map(
                (c) =>
                  `${c.topic} — ${labels.references.pathology}: ${c.pathologyValue ?? labels.markdown.unavailable}; ${labels.references.genomics}: ${c.genomicsValue ?? labels.markdown.unavailable}`,
              ),
            )}
          </>
        )}
        {result.notReported.length > 0 && (
          <>
            <h4 className="font-medium">{labels.gaps.notReported}</h4>
            {list(result.notReported)}
          </>
        )}
        {!result.dataGaps.length &&
          !result.conflicts.length &&
          !result.notReported.length && <p>{labels.markdown.noFindings}</p>}
      </section>
      <section className="space-y-3">
        <h3 className="font-semibold text-lg">
          {audience === "support"
            ? labels.discussion.supportTitle
            : labels.discussion.title}
        </h3>
        <ol className="list-decimal space-y-4 ps-5">
          {result.discussionItems.map((d) => (
            <li key={d.id}>
              <p>{d.question}</p>
              <div className="flex flex-wrap gap-2">
                {d.alterationIds.map((id) => {
                  const a = result.alterations.find((a) => a.id === id);
                  return (
                    <a
                      key={id}
                      href={`#mtb-${id}`}
                      className="inline-flex min-h-11 items-center rounded border px-3 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {[a?.gene, a?.alteration].filter(Boolean).join(" · ")}
                    </a>
                  );
                })}
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section className="space-y-3 rounded-lg border bg-muted/20 p-4 print:hidden">
        <h3 className="font-semibold text-lg">{labels.trialsCta.title}</h3>
        <p>{labels.trialsCta.description}</p>
        <Button
          asChild
          className="h-auto min-h-11 max-w-full whitespace-normal"
        >
          <Link to={trialMatchingHref}>{labels.trialsCta.button}</Link>
        </Button>
      </section>
      <section className="space-y-3">
        <h3 className="font-semibold text-lg">{labels.limitations.title}</h3>
        {list(result.limitations)}
      </section>
      <section className="space-y-3">
        <h3 className="font-semibold text-lg">{labels.references.title}</h3>
        <MtbReferencesPanel
          markdown={renderMtbReferences(result)}
          openSourceLabel={
            t.dashboard.molecularTumorBoard.viewer.references.openSource
          }
          emptyLabel={t.dashboard.molecularTumorBoard.viewer.references.empty}
        />
      </section>
    </div>
  );
}
