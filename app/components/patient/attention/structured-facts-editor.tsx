import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import type { UnresolvedLabRow } from "~/lib/documents/review-candidates";
import type { DocumentReviewFacts } from "~/lib/documents/review-facts";
import { useAttentionCopy } from "~/lib/i18n/attention-copy";
import { useTranslations } from "~/lib/i18n/context";
export type ReviewLab = NonNullable<
  DocumentReviewFacts["labResults"]
>[number] & {
  reviewId: string;
  observedAtConfidence?: string;
  observedAtSource?: string;
  observedAtNote?: string | null;
  abnormalFlag?: boolean;
  sourceRows?: string[];
};
export type ReviewEvent = NonNullable<
  DocumentReviewFacts["timelineEvents"]
>[number] & {
  reviewId: string;
  eventDateConfidence?: string;
  eventDateSource?: string;
  eventDateNote?: string | null;
};
export function StructuredFactsEditor({
  labs,
  events,
  onLabs,
  onEvents,
  unresolved,
  excluded,
  onExcluded,
}: {
  unresolved: UnresolvedLabRow[];
  excluded: string[];
  onExcluded: (ids: string[]) => void;
  labs: ReviewLab[];
  events: ReviewEvent[];
  onLabs: (labs: ReviewLab[]) => void;
  onEvents: (events: ReviewEvent[]) => void;
}) {
  const copy = useAttentionCopy();
  const dictionary = useTranslations();
  const biomarkerCopy = dictionary.dashboard.biomarkers;
  const addLab = (id: string, type: "numeric" | "qualitative") =>
    onLabs([
      ...labs,
      {
        reviewId: id,
        name: "",
        observedAt: "",
        ...(type === "numeric"
          ? { type, value: Number.NaN, unit: "" }
          : { type, value: "" }),
      },
    ]);
  const addButtons = (id?: string) => (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="outline"
        className="min-h-11"
        onClick={() => addLab(id ?? `new:${crypto.randomUUID()}`, "numeric")}
      >
        {copy.manualEntry} · {copy.value} + {copy.unit}
      </Button>
      <Button
        type="button"
        variant="outline"
        className="min-h-11"
        onClick={() =>
          addLab(id ?? `new:${crypto.randomUUID()}`, "qualitative")
        }
      >
        {copy.manualEntry} · {biomarkerCopy.status.qualitative}
      </Button>
    </div>
  );
  const updateLab = (index: number, patch: Partial<ReviewLab>) =>
    onLabs(
      labs.map((lab, position) =>
        position === index ? ({ ...lab, ...patch } as ReviewLab) : lab,
      ),
    );
  return (
    <div className="space-y-4">
      <fieldset className="space-y-3">
        <legend className="font-medium">
          {dictionary.dashboard.sidebar.items.biomarkers}
        </legend>
        {unresolved.map((row) => {
          const id = `correction:${row.id}`;
          const corrected = labs.some((lab) => lab.reviewId === id);
          const ignored = excluded.includes(row.id);
          return (
            <div key={id} className="space-y-2 rounded-md border p-3">
              <p className="font-medium">
                {copy.review} · {copy.source} {row.id}
              </p>
              <p className="break-all text-sm" dir="auto">
                {row.text}
              </p>
              {!corrected && !ignored && addButtons(id)}
              {!corrected && (
                <label className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={ignored}
                    onChange={() =>
                      onExcluded(
                        ignored
                          ? excluded.filter((value) => value !== row.id)
                          : [...excluded, row.id],
                      )
                    }
                  />
                  {copy.confirmSkip} · {row.id}
                </label>
              )}
            </div>
          );
        })}
        {labs.map((lab, index) => (
          <div
            key={lab.reviewId}
            className="grid gap-2 rounded-md border p-3 sm:grid-cols-2"
          >
            {lab.sourceRows?.length ||
            lab.reviewId.startsWith("correction:") ? (
              <p className="text-sm sm:col-span-2">
                {copy.source} ·{" "}
                {lab.sourceRows?.join(", ") ??
                  lab.reviewId.slice("correction:".length)}
              </p>
            ) : null}
            {lab.abnormalFlag && (
              <p className="text-sm sm:col-span-2">
                {biomarkerCopy.status.flagged}
              </p>
            )}
            <Label htmlFor={`lab-${index}-name`}>
              {copy.name}
              <Input
                id={`lab-${index}-name`}
                value={lab.name}
                onChange={(event) =>
                  updateLab(index, { name: event.target.value })
                }
              />
            </Label>
            <Label htmlFor={`lab-${index}-value`}>
              {copy.value}
              <Input
                id={`lab-${index}-value`}
                type={lab.type === "numeric" ? "number" : "text"}
                step="any"
                value={
                  typeof lab.value === "number" && !Number.isFinite(lab.value)
                    ? ""
                    : lab.value
                }
                onChange={(event) =>
                  updateLab(index, {
                    value:
                      lab.type === "numeric"
                        ? event.target.value.trim()
                          ? Number(event.target.value)
                          : Number.NaN
                        : event.target.value,
                  } as Partial<ReviewLab>)
                }
              />
            </Label>
            {(lab.type === "numeric" || lab.unit !== undefined) && (
              <Label htmlFor={`lab-${index}-unit`}>
                {copy.unit}
                <Input
                  id={`lab-${index}-unit`}
                  value={lab.unit ?? ""}
                  onChange={(event) =>
                    updateLab(index, { unit: event.target.value })
                  }
                />
              </Label>
            )}
            {lab.type === "numeric" &&
              (["referenceMin", "referenceMax"] as const).map((key) => (
                <Label key={key} htmlFor={`lab-${index}-${key}`}>
                  {key === "referenceMin"
                    ? biomarkerCopy.dialog.form.refMinLabel
                    : biomarkerCopy.dialog.form.refMaxLabel}
                  <Input
                    type="number"
                    step="any"
                    id={`lab-${index}-${key}`}
                    value={lab[key] ?? ""}
                    onChange={(event) =>
                      updateLab(index, {
                        [key]: event.target.value
                          ? Number(event.target.value)
                          : undefined,
                      })
                    }
                  />
                </Label>
              ))}
            <Label htmlFor={`lab-${index}-date`}>
              {copy.date}
              <Input
                id={`lab-${index}-date`}
                type="date"
                value={lab.observedAt}
                onChange={(event) =>
                  updateLab(index, {
                    observedAt: event.target.value,
                    dateConfirmed: false,
                  })
                }
              />
            </Label>
            {(lab.observedAt || lab.dateConfirmed !== undefined) && (
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={lab.dateConfirmed ?? false}
                  onChange={(event) =>
                    updateLab(index, { dateConfirmed: event.target.checked })
                  }
                />
                {dictionary.common.actions.confirm} · {copy.date}
                {!lab.dateConfirmed && lab.observedAtConfidence && (
                  <span>
                    {lab.observedAtSource} · {lab.observedAtConfidence}{" "}
                    {lab.observedAtNote}
                  </span>
                )}
              </label>
            )}
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() =>
                onLabs(labs.filter((_, position) => position !== index))
              }
            >
              {dictionary.common.actions.delete}
            </Button>
          </div>
        ))}
        {addButtons()}
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="font-medium">
          {dictionary.dashboard.sidebar.items.timeline}
        </legend>
        {events.map((event, index) => (
          <div
            key={event.reviewId}
            className="grid gap-2 rounded-md border p-3 sm:grid-cols-2"
          >
            {event.reviewId.startsWith("undated:") && (
              <p className="text-sm sm:col-span-2">
                {copy.review} · {copy.source}{" "}
                {event.reviewId.slice("undated:".length)}
                {event.description && (
                  <span dir="auto" className="block break-words">
                    {event.description}
                  </span>
                )}
              </p>
            )}
            <Label htmlFor={`event-${index}-title`}>
              {copy.name}
              <Input
                id={`event-${index}-title`}
                value={event.title}
                onChange={(input) =>
                  onEvents(
                    events.map((record, position) =>
                      position === index
                        ? { ...record, title: input.target.value }
                        : record,
                    ),
                  )
                }
              />
            </Label>
            <Label htmlFor={`event-${index}-date`}>
              {copy.date}
              <Input
                id={`event-${index}-date`}
                type="date"
                value={event.eventDate}
                onChange={(input) =>
                  onEvents(
                    events.map((record, position) =>
                      position === index
                        ? {
                            ...record,
                            eventDate: input.target.value,
                            dateConfirmed: false,
                          }
                        : record,
                    ),
                  )
                }
              />
            </Label>
            {(event.eventDate || event.dateConfirmed !== undefined) && (
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={event.dateConfirmed ?? false}
                  onChange={(input) =>
                    onEvents(
                      events.map((row, pos) =>
                        pos === index
                          ? { ...row, dateConfirmed: input.target.checked }
                          : row,
                      ),
                    )
                  }
                />
                {dictionary.common.actions.confirm} · {copy.date}
                {!event.dateConfirmed && event.eventDateConfidence && (
                  <span>
                    {event.eventDateSource} · {event.eventDateConfidence}{" "}
                    {event.eventDateNote}
                  </span>
                )}
              </label>
            )}
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() =>
                onEvents(events.filter((_, position) => position !== index))
              }
            >
              {event.reviewId.startsWith("undated:")
                ? copy.confirmSkip
                : dictionary.common.actions.delete}
            </Button>
          </div>
        ))}
      </fieldset>
    </div>
  );
}
