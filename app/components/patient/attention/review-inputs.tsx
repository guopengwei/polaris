import { useState } from "react";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { useAttentionCopy } from "~/lib/i18n/attention-copy";
import type { getPatientActionDetails } from "~/lib/services/patient-action-queries.server";

type Details = Awaited<ReturnType<typeof getPatientActionDetails>>;

export function DraftComparison({
  draft,
  details,
}: {
  draft: string;
  details: Details;
}) {
  const copy = useAttentionCopy();
  const record = details.evidence[0];
  try {
    const saved = JSON.parse(draft);
    const facts = saved.facts;
    const rows = [
      [copy.date, saved.date ?? facts?.documentDate, record?.documentDate],
      [copy.condition, saved.label, details.condition?.label],
      [
        copy.source,
        saved.sourceDocumentId,
        details.condition?.sourceDocumentId,
      ],
      [copy.evidence, saved.markdown, record?.text],
      [
        copy.diagnoses,
        facts?.diagnoses,
        record?.entities
          .filter((row) => row.kind === "diagnosis")
          .map((row) => row.value),
      ],
      [
        copy.treatments,
        facts?.treatments,
        record?.entities
          .filter((row) => row.kind === "treatment")
          .map((row) => row.value),
      ],
      [
        copy.medications,
        facts?.medications,
        record?.entities
          .filter((row) => row.kind === "medication")
          .map((row) => row.value),
      ],
      [copy.value, facts?.labResults, record?.labResults],
      [copy.affected, facts?.timelineEvents, record?.timelineEvents],
      [copy.guideline, saved.guidelineId, undefined],
      [copy.reason, saved.reason, undefined],
    ].filter(([, previous]) => previous !== undefined);
    const display = (value: unknown) =>
      typeof value === "string"
        ? value
        : (JSON.stringify(
            value,
            (key, item) => (key === "reviewId" ? undefined : item),
            2,
          ) ?? "—");
    return (
      <div className="max-h-64 space-y-2 overflow-auto break-words">
        {rows.map(([field, previous, current]) => (
          <div key={String(field)}>
            <strong>{String(field)}</strong>
            <p className="whitespace-pre-wrap">
              {copy.previousDraft}: {display(previous)}
            </p>
            <p className="whitespace-pre-wrap">
              {copy.source}: {display(current)}
            </p>
          </div>
        ))}
      </div>
    );
  } catch {
    return <p>{copy.error}</p>;
  }
}

export function useConditionSelection(details: Details) {
  const [label, setLabel] = useState(details.condition?.label ?? "");
  const [provenance, setProvenance] = useState(
    details.condition?.provenance ?? "record",
  );
  const [entryMode, setEntryMode] = useState<"manual" | "candidate">("manual");
  const [reference, setReference] = useState<{
    documentId: string;
    jobId: string | null;
  }>({
    documentId: details.condition?.sourceDocumentId ?? "",
    jobId: details.condition?.sourceJobId ?? null,
  });
  const available = details.evidence.filter(
    (item) => item.status !== "archived",
  );
  const sourceRecord = available.find(
    (item) =>
      item.documentId === reference.documentId &&
      (item.sourceJobId ?? null) === reference.jobId,
  );
  const candidates = details.candidates.filter((candidate) =>
    available.some(
      (item) =>
        item.documentId === candidate.sourceDocumentId &&
        item.sourceJobId === candidate.sourceJobId,
    ),
  );
  const candidateIndex =
    entryMode === "candidate"
      ? candidates.findIndex(
          (candidate) =>
            candidate.label === label &&
            candidate.sourceDocumentId === reference.documentId &&
            candidate.sourceJobId === reference.jobId,
        )
      : -1;
  return {
    label,
    setLabel,
    provenance,
    setProvenance,
    entryMode,
    setEntryMode,
    setReference,
    sourceRecord,
    candidateIndex,
    candidates,
    available,
  };
}
export function ConditionFields({
  selection,
  validation,
}: {
  selection: ReturnType<typeof useConditionSelection>;
  validation: boolean;
}) {
  const copy = useAttentionCopy();
  const {
    label,
    setLabel,
    provenance,
    setProvenance,
    entryMode,
    setEntryMode,
    setReference,
    sourceRecord,
    candidateIndex,
    candidates,
    available,
  } = selection;
  return (
    <>
      {provenance === "record" &&
        (candidates.length > 0 || entryMode === "candidate") && (
          <>
            <Label htmlFor="condition-candidates">{copy.record}</Label>
            <select
              id="condition-candidates"
              className="min-h-11 w-full rounded-md border bg-background p-2"
              value={entryMode === "candidate" ? String(candidateIndex) : ""}
              onChange={(event) => {
                const index = event.target.value;
                const candidate =
                  index === "" ? undefined : candidates[Number(index)];
                setEntryMode(candidate ? "candidate" : "manual");
                setLabel(candidate?.label ?? "");
                setReference({
                  documentId: candidate?.sourceDocumentId ?? "",
                  jobId: candidate?.sourceJobId ?? null,
                });
              }}
            >
              <option value="">{copy.manualEntry}</option>
              {entryMode === "candidate" && candidateIndex < 0 && (
                <option disabled value="-1">
                  {copy.changed}
                </option>
              )}
              {candidates.map((candidate, index) => (
                <option
                  key={JSON.stringify([
                    candidate.sourceDocumentId,
                    candidate.sourceJobId,
                    candidate.label,
                  ])}
                  value={String(index)}
                >
                  {candidate.label} ·{" "}
                  {available.find(
                    (item) => item.documentId === candidate.sourceDocumentId,
                  )?.title || copy.source}{" "}
                  ({index + 1})
                </option>
              ))}
            </select>
          </>
        )}
      <Label htmlFor="condition-label">{copy.condition}</Label>
      <Input
        id="condition-label"
        value={label}
        readOnly={entryMode === "candidate"}
        onChange={(event) => setLabel(event.target.value)}
        aria-invalid={validation && !label}
      />
      <fieldset className="flex flex-wrap gap-4">
        <legend className="mb-2 font-medium text-sm">{copy.source}</legend>
        {(["record", "personal_knowledge"] as const).map((value) => (
          <label key={value} className="flex min-h-11 items-center gap-2">
            <input
              type="radio"
              name="provenance"
              checked={provenance === value}
              onChange={() => {
                setEntryMode("manual");
                if (entryMode === "candidate") setLabel("");
                setReference({ documentId: "", jobId: null });
                setProvenance(value);
              }}
            />
            {value === "record" ? copy.record : copy.knowledge}
          </label>
        ))}
      </fieldset>
      {provenance === "record" && (
        <>
          <Label htmlFor="condition-source">{copy.source}</Label>
          <select
            id="condition-source"
            className="min-h-11 w-full rounded-md border bg-background p-2"
            disabled={entryMode === "candidate"}
            value={sourceRecord?.documentId ?? ""}
            aria-invalid={validation && !sourceRecord}
            onChange={(event) => {
              const next = available.find(
                (item) => item.documentId === event.target.value,
              );
              setReference({
                documentId: next?.documentId ?? "",
                jobId: next?.sourceJobId ?? null,
              });
            }}
          >
            <option value="">{copy.source}</option>
            {available.map((source, index) => (
              <option key={source.documentId} value={source.documentId}>
                {source.title ?? copy.source} ({index + 1})
              </option>
            ))}
          </select>
        </>
      )}
    </>
  );
}
