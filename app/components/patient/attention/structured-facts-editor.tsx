import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import type { DocumentReviewFacts } from "~/lib/documents/review-facts";
import { useAttentionCopy } from "~/lib/i18n/attention-copy";
import { useTranslations } from "~/lib/i18n/context";
export type ReviewLab = NonNullable<
  DocumentReviewFacts["labResults"]
>[number] & { reviewId: string };
export type ReviewEvent = NonNullable<
  DocumentReviewFacts["timelineEvents"]
>[number] & { reviewId: string };
export function StructuredFactsEditor({
  labs,
  events,
  onLabs,
  onEvents,
}: {
  labs: ReviewLab[];
  events: ReviewEvent[];
  onLabs: (labs: ReviewLab[]) => void;
  onEvents: (events: ReviewEvent[]) => void;
}) {
  const copy = useAttentionCopy();
  const dictionary = useTranslations();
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
        {labs.map((lab, index) => (
          <div
            key={lab.reviewId}
            className="grid gap-2 rounded-md border p-3 sm:grid-cols-2"
          >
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
            {lab.type === "numeric" && (
              <Label htmlFor={`lab-${index}-unit`}>
                {copy.unit}
                <Input
                  id={`lab-${index}-unit`}
                  value={lab.unit}
                  onChange={(event) =>
                    updateLab(index, { unit: event.target.value })
                  }
                />
              </Label>
            )}
            <Label htmlFor={`lab-${index}-date`}>
              {copy.date}
              <Input
                id={`lab-${index}-date`}
                type="date"
                value={lab.observedAt}
                onChange={(event) =>
                  updateLab(index, { observedAt: event.target.value })
                }
              />
            </Label>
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
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          onClick={() =>
            onLabs([
              ...labs,
              {
                reviewId: crypto.randomUUID(),
                type: "qualitative",
                name: "",
                value: "",
                observedAt: "",
              },
            ])
          }
        >
          {copy.review} · {dictionary.dashboard.sidebar.items.biomarkers}
        </Button>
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
                        ? { ...record, eventDate: input.target.value }
                        : record,
                    ),
                  )
                }
              />
            </Label>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() =>
                onEvents(events.filter((_, position) => position !== index))
              }
            >
              {dictionary.common.actions.delete}
            </Button>
          </div>
        ))}
      </fieldset>
    </div>
  );
}
