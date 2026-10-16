import { Fragment } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import type { MtbResult } from "~/lib/analysis-report/mtb-result";
import type { MtbResultLabels } from "~/lib/analysis-report/mtb-result-markdown";
import { MtbTierBadge } from "./MtbTierBadge";
export function MtbAlterationTable({
  result,
  labels,
}: {
  result: MtbResult;
  labels: MtbResultLabels;
}) {
  return (
    <section className="min-w-0 space-y-3">
      <h3 className="font-semibold text-lg">{labels.alterations.title}</h3>
      {!result.alterations.length ? (
        <p>{labels.markdown.noFindings}</p>
      ) : (
        <Table className="block w-full md:table">
          <TableHeader className="sr-only md:not-sr-only md:table-header-group">
            <TableRow>
              {[
                labels.alterations.gene,
                labels.alterations.alteration,
                labels.alterations.classification,
                labels.tier.title,
              ].map((label) => (
                <TableHead key={label} className="text-start">
                  {label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="block md:table-row-group">
            {result.alterations.map((a) => (
              <Fragment key={a.id}>
                <TableRow
                  id={`mtb-${a.id}`}
                  className="grid grid-cols-1 border-x border-t bg-muted/20 p-3 md:table-row md:border-x-0 md:p-0"
                >
                  <TableCell className="whitespace-normal font-medium">
                    {a.gene ?? labels.markdown.unavailable}
                  </TableCell>
                  <TableCell className="whitespace-normal [overflow-wrap:anywhere]">
                    {a.alteration}
                    <div className="text-muted-foreground text-xs">
                      {[
                        a.hgvs,
                        a.vaf ? `VAF: ${a.vaf}` : null,
                        a.copyNumber ? `CN: ${a.copyNumber}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <span className="md:hidden">
                      {labels.alterations.classification}:{" "}
                    </span>
                    {a.classification ?? labels.markdown.unavailable}
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <MtbTierBadge tier={a.tier} labels={labels} />
                  </TableCell>
                </TableRow>
                <TableRow className="mb-4 block border-x border-b md:table-row md:border-x-0">
                  <TableCell
                    colSpan={4}
                    className="block whitespace-normal md:table-cell"
                  >
                    <details className="group">
                      <summary className="flex min-h-11 cursor-pointer items-center rounded px-2 text-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                        {labels.alterations.details} · {a.gene ?? a.alteration}
                      </summary>
                      <div className="space-y-3 p-3 text-sm [overflow-wrap:anywhere]">
                        <p>
                          <strong>{labels.markdown.rationale}: </strong>
                          {a.tier.rationale}
                        </p>
                        {a.clinicalNotes.map((note) => (
                          <p key={note}>{note}</p>
                        ))}
                        {[...a.evidence, ...a.tier.evidence].map((e) => (
                          <blockquote
                            key={`${e.sourceRef}-${e.locator}-${e.quote}`}
                            className="border-s-2 ps-3"
                          >
                            {e.quote && <p>“{e.quote}”</p>}
                            <cite className="text-muted-foreground not-italic">
                              {
                                result.references.find(
                                  (r) => r.id === e.sourceRef,
                                )?.title
                              }{" "}
                              · {e.locator}
                            </cite>
                          </blockquote>
                        ))}
                      </div>
                    </details>
                  </TableCell>
                </TableRow>
              </Fragment>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
