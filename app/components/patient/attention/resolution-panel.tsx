import { useEffect, useRef, useState } from "react";
import {
  Link,
  useFetcher,
  useLocation,
  useNavigate,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "~/components/ui/sheet";
import { Textarea } from "~/components/ui/textarea";
import { useAttentionCopy } from "~/lib/i18n/attention-copy";
import { useI18n } from "~/lib/i18n/context";
import type { getPatientActionDetails } from "~/lib/services/patient-action-queries.server";
import { actionLabel, useWorkLabels } from "./action-list";
import { DocumentReviewGuidance } from "./document-review-guidance";
import {
  type ReviewEvent,
  type ReviewLab,
  StructuredFactsEditor,
} from "./structured-facts-editor";

type Details = Awaited<ReturnType<typeof getPatientActionDetails>>;
export function PatientResolutionPanel({ patientId }: { patientId: string }) {
  const location = useLocation();
  const returnTo = encodeURIComponent(location.pathname + location.search);
  const navigate = useNavigate();
  const { direction } = useI18n();
  const copy = useAttentionCopy();
  const issueId = new URLSearchParams(location.search).get("attention");
  const openingTrigger = useRef<HTMLElement | null>(null);
  const lastIssueId = useRef(issueId);
  if (issueId) lastIssueId.current = issueId;
  const [outcome, setOutcome] = useState<string | null>(null);
  const details = useFetcher<Details>();
  const detailLoad = details.load;
  useEffect(() => {
    setOutcome(null);
    if (issueId)
      detailLoad(
        `/api/patients/${encodeURIComponent(patientId)}/actions?issue=${encodeURIComponent(issueId)}&returnTo=${returnTo}`,
      );
  }, [issueId, patientId, detailLoad, returnTo]);
  const close = () => {
    const search = new URLSearchParams(location.search);
    search.delete("attention");
    navigate(
      { pathname: location.pathname, search: search.size ? `?${search}` : "" },
      { preventScrollReset: true },
    );
  };
  return (
    <Sheet
      open={Boolean(issueId)}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <SheetContent
        side={direction === "rtl" ? "left" : "right"}
        className="w-full overflow-y-auto sm:max-w-xl"
        onOpenAutoFocus={() => {
          const active = document.activeElement;
          openingTrigger.current =
            active instanceof HTMLElement &&
            active.dataset.attentionTrigger === issueId
              ? active
              : null;
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const trigger = openingTrigger.current?.isConnected
            ? openingTrigger.current
            : lastIssueId.current
              ? Array.from(
                  document.querySelectorAll<HTMLElement>(
                    `[data-attention-trigger="${CSS.escape(lastIssueId.current)}"]`,
                  ),
                ).find((element) => element.getClientRects().length > 0)
              : null;
          (trigger ?? document.getElementById("app-main-content"))?.focus({
            preventScroll: true,
          });
        }}
      >
        <SheetHeader style={{ paddingInlineEnd: "3rem" }}>
          <SheetTitle>
            {details.data?.issue.id === issueId
              ? actionLabel(details.data.issue, copy)
              : copy.title}
          </SheetTitle>
          <SheetDescription>{copy.outcome}</SheetDescription>
        </SheetHeader>
        {details.data?.issue.id === issueId && (
          <DecisionForm
            key={issueId}
            details={details.data}
            patientId={patientId}
            onSaved={(state) => {
              if (state !== "draft") {
                toast.success(
                  state === "saved_pending"
                    ? copy.pending
                    : state === "saved"
                      ? copy.savedOnly
                      : copy.saved,
                );
                close();
              } else {
                setOutcome(state);
              }
            }}
          />
        )}
        {outcome && (
          <p className="px-4 pb-4 text-sm" role="status">
            {outcome === "saved_pending"
              ? copy.pending
              : outcome === "draft"
                ? copy.saveLater
                : outcome === "saved"
                  ? copy.savedOnly
                  : copy.saved}
          </p>
        )}
      </SheetContent>
    </Sheet>
  );
}

function DecisionForm({
  details,
  patientId,
  onSaved,
}: {
  details: Details;
  patientId: string;
  onSaved: (state: string) => void;
}) {
  const copy = useAttentionCopy();
  const labels = useWorkLabels();
  const location = useLocation();
  const returnTo = encodeURIComponent(location.pathname + location.search);
  const { issue } = details;
  const [source, setSource] = useState({
    revision: issue.revision,
    fingerprint: issue.fingerprint,
  });
  const stale =
    source.fingerprint !== issue.fingerprint ||
    source.revision !== issue.revision;
  const restoredDraft = useRef(false);
  const record = details.evidence[0];
  const documentAction = issue.id.startsWith("document:");
  const dateOnly =
    documentAction && issue.reasonCode === "missing_clinical_dates";
  const [dateScope, setDateScope] = useState(false);
  const [label, setLabel] = useState(details.condition?.label ?? "");
  const [provenance, setProvenance] = useState(
    details.condition?.provenance ?? "record",
  );
  const [sourceId, setSourceId] = useState(
    details.condition?.sourceDocumentId ?? record?.documentId ?? "",
  );
  const [markdown, setMarkdown] = useState(record?.text ?? "");
  const [reason, setReason] = useState("");
  const [guidelineId, setGuidelineId] = useState("");
  const [diagnoses, setDiagnoses] = useState(
    record?.entities
      .filter((fact) => fact.kind === "diagnosis")
      .map((fact) => fact.value)
      .join("\n") ?? "",
  );
  const [treatments, setTreatments] = useState(
    record?.entities
      .filter((fact) => fact.kind === "treatment")
      .map((fact) => fact.value)
      .join("\n") ?? "",
  );
  const [medications, setMedications] = useState(
    record?.entities
      .filter((fact) => fact.kind === "medication")
      .map((fact) => fact.value)
      .join("\n") ?? "",
  );
  const [documentDate, setDocumentDate] = useState(record?.documentDate ?? "");
  const [labs, setLabs] = useState<ReviewLab[]>(record?.labResults ?? []);
  const [events, setEvents] = useState<ReviewEvent[]>(
    (record?.timelineEvents ?? []).filter((event): event is ReviewEvent =>
      [
        "diagnosis",
        "treatment",
        "test",
        "scan",
        "consultation",
        "surgery",
        "medication",
      ].includes(event.eventType),
    ),
  );
  const [labsChanged, setLabsChanged] = useState(false);
  const [eventsChanged, setEventsChanged] = useState(false);
  const [confirmSkip, setConfirmSkip] = useState(false);
  const skipConfirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (confirmSkip) skipConfirmRef.current?.focus();
  }, [confirmSkip]);
  const [validation, setValidation] = useState(false);
  const keys = useRef({
    resolve: crypto.randomUUID(),
    draft: crypto.randomUUID(),
    retry: crypto.randomUUID(),
  });
  const [submission, setSubmission] = useState<{
    success?: boolean;
    state?: string;
    nextRetryAt?: string;
    error?: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const revalidator = useRevalidator();
  const revalidate = revalidator.revalidate;
  const completed = useRef(false);
  useEffect(() => {
    if (submission?.success && !completed.current) {
      completed.current = true;
      onSaved(submission.state ?? "resuming");
      if (submission.state === "draft")
        keys.current.draft = crypto.randomUUID();
      revalidate();
    }
  }, [submission, revalidate, onSaved]);
  useEffect(() => {
    if (!details.draft || restoredDraft.current) return;
    restoredDraft.current = true;
    try {
      const draft = JSON.parse(details.draft) as Record<string, unknown>;
      if (draft.type === "document_date" && typeof draft.date === "string") {
        setDocumentDate(draft.date);
        setDateScope(draft.appliesToUndated === true);
      }
      if (typeof draft.label === "string") setLabel(draft.label);
      if (typeof draft.markdown === "string") setMarkdown(draft.markdown);
      if (typeof draft.reason === "string") setReason(draft.reason);
      if (
        draft.provenance === "record" ||
        draft.provenance === "personal_knowledge"
      )
        setProvenance(draft.provenance);
      if (typeof draft.sourceDocumentId === "string")
        setSourceId(draft.sourceDocumentId);
      if (typeof draft.guidelineId === "string")
        setGuidelineId(draft.guidelineId);
      if (draft.facts && typeof draft.facts === "object") {
        const facts = draft.facts as Record<string, unknown>;
        for (const [field, setter] of [
          ["diagnoses", setDiagnoses],
          ["treatments", setTreatments],
          ["medications", setMedications],
        ] as const) {
          if (Array.isArray(facts[field]))
            setter((facts[field] as string[]).join("\n"));
        }
        if (typeof facts.documentDate === "string")
          setDocumentDate(facts.documentDate);
        if (Array.isArray(facts.labResults)) {
          setLabs(facts.labResults as ReviewLab[]);
          setLabsChanged(true);
        }
        if (Array.isArray(facts.timelineEvents)) {
          setEvents(facts.timelineEvents as ReviewEvent[]);
          setEventsChanged(true);
        }
      }
    } catch {
      /* A malformed historical draft does not prevent manual input. */
    }
  }, [details.draft]);
  const guidance = useFetcher<{ success?: boolean; suggestion?: string }>();
  const ask = (mode: "explain" | "fill") =>
    guidance.submit(
      {
        intent: mode,
        issueId: issue.id,
        expectedRevision: issue.revision,
        sourceFingerprint: issue.fingerprint,
        idempotencyKey: crypto.randomUUID(),
      },
      {
        method: "POST",
        action: `/api/patients/${encodeURIComponent(patientId)}/actions?returnTo=${returnTo}`,
        encType: "application/json",
      },
    );
  const readOnly = !issue.canResolve && !issue.canRetry && !issue.canExclude;
  const split = (value: string) =>
    value
      .split("\n")
      .map((fact) => fact.trim())
      .filter(Boolean);
  const decision = () => {
    if (dateOnly)
      return {
        type: "document_date",
        date: documentDate,
        appliesToUndated: dateScope,
      };
    if (issue.kind === "condition") {
      const source = details.evidence.find(
        (record) => record.documentId === sourceId,
      );
      return {
        type: "condition",
        label,
        provenance,
        sourceDocumentId:
          provenance === "record" ? source?.documentId : undefined,
        sourceJobId:
          provenance === "record"
            ? (source?.sourceJobId ?? undefined)
            : undefined,
        reason,
      };
    }
    if (issue.kind === "guideline")
      return { type: "guideline", guidelineId, reason };
    return {
      type: "document",
      markdown,
      facts: {
        diagnoses: split(diagnoses),
        treatments: split(treatments),
        medications: split(medications),
        documentDate: documentDate || null,
        ...(labsChanged ? { labResults: labs } : {}),
        ...(eventsChanged ? { timelineEvents: events } : {}),
      },
      reason,
    };
  };
  const submit = async (
    intent: "resolve" | "draft" | "retry",
    override?: Record<string, unknown>,
  ) => {
    if (submitting.current) return;
    if (stale && intent !== "draft") {
      setValidation(true);
      return;
    }
    if (
      dateOnly &&
      intent === "resolve" &&
      !override &&
      (!documentDate || !dateScope)
    ) {
      setValidation(true);
      return;
    }
    if (
      !(dateOnly && !override) &&
      intent !== "draft" &&
      intent !== "retry" &&
      (!reason.trim() ||
        (!override &&
          ((issue.kind === "condition" && !label.trim()) ||
            (issue.kind === "guideline" && !guidelineId) ||
            (["document", "configuration"].includes(issue.kind) &&
              !markdown.trim()))))
    ) {
      setValidation(true);
      return;
    }
    setValidation(false);
    completed.current = false;
    // A lost response must preserve the form and idempotency key. Router
    // fetcher transport errors instead escape to the page error boundary.
    submitting.current = true;
    setBusy(true);
    setSubmission(null);
    try {
      const response = await fetch(
        `/api/patients/${encodeURIComponent(patientId)}/actions?returnTo=${returnTo}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            intent,
            issueId: issue.id,
            expectedRevision: source.revision,
            sourceFingerprint: source.fingerprint,
            idempotencyKey: keys.current[intent],
            decision: override ?? decision(),
          }),
        },
      );
      if (response.redirected) {
        const destination = new URL(response.url);
        if (
          destination.origin === window.location.origin &&
          destination.pathname === "/auth/sign-in"
        ) {
          window.location.assign(destination.href);
          return;
        }
      }
      const result = (await response.json()) as NonNullable<typeof submission>;
      setSubmission({
        ...result,
        success: response.ok && result.success === true,
      });
    } catch {
      setSubmission({ success: false, error: "request_interrupted" });
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };
  const retryAt = submission?.nextRetryAt ?? issue.nextRetryAt;
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  const coolingDown = retryAt ? new Date(retryAt).getTime() > now : false;
  const recommendations: unknown = details.recommendations
    ? JSON.parse(details.recommendations)
    : [];
  const guidelineOptions = Array.isArray(recommendations)
    ? recommendations
    : recommendations && typeof recommendations === "object"
      ? ((recommendations as { recommendations?: unknown[] }).recommendations ??
        [])
      : [];
  return (
    <div className="space-y-5 px-4 pb-8">
      {stale && (
        <section
          role="alert"
          className="space-y-2 rounded-md border p-3 text-sm"
        >
          <p>{copy.changed}</p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSource({
                revision: issue.revision,
                fingerprint: issue.fingerprint,
              });
              keys.current.resolve = crypto.randomUUID();
              keys.current.retry = crypto.randomUUID();
              setValidation(false);
            }}
          >
            {copy.confirmCurrent}
          </Button>
        </section>
      )}
      <DocumentReviewGuidance issue={issue} copy={copy} />
      {documentAction &&
        record &&
        ["document", "configuration"].includes(issue.kind) && (
          <fieldset
            disabled={busy || readOnly}
            className="space-y-2 rounded-lg border p-4"
          >
            <Label htmlFor="review-date">{copy.date}</Label>
            <Input
              id="review-date"
              className="min-h-11"
              type="date"
              aria-describedby={
                issue.reasonCode === "missing_clinical_dates"
                  ? "review-date-help"
                  : undefined
              }
              aria-invalid={dateOnly && validation && !documentDate}
              value={documentDate}
              onChange={(event) => setDocumentDate(event.target.value)}
            />
            {issue.reasonCode === "missing_clinical_dates" && (
              <p
                id="review-date-help"
                className="text-muted-foreground text-sm"
              >
                {copy.dateReviewHelp}
              </p>
            )}
            {dateOnly && (
              <label className="flex min-h-11 items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={dateScope}
                  aria-invalid={validation && !dateScope}
                  onChange={(event) => setDateScope(event.target.checked)}
                />
                {copy.dateScope}
              </label>
            )}
          </fieldset>
        )}
      {issue.affectedWork.length > 0 && (
        <section>
          <h2 className="font-semibold">{copy.affected}</h2>
          <ul className="list-disc px-4 text-sm">
            {issue.affectedWork.map((work) => (
              <li key={work}>{labels[work] ?? copy.review}</li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-muted-foreground text-sm">{copy.free}</p>
      {issue.kind === "configuration" && !documentAction && (
        <p role="status" className="text-sm">
          {copy.operations}
        </p>
      )}
      {readOnly && (
        <p role="status">
          {issue.pendingApplication
            ? copy.pending
            : issue.group === "resolved"
              ? copy.resolved
              : copy.viewOnly}
        </p>
      )}
      {issue.prerequisiteIssueId && (
        <Button asChild variant="outline">
          <Link
            to={{
              pathname: location.pathname,
              search: `?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(location.search)), attention: issue.prerequisiteIssueId })}`,
            }}
          >
            {copy.dependency}
          </Link>
        </Button>
      )}
      {["access", "consent", "credits"].includes(issue.kind) && (
        <Button asChild variant="outline">
          <Link
            to={`${issue.kind === "credits" ? "/settings/credits" : issue.kind === "access" ? (workspaceBase(location.pathname) === "/dashboard" ? "/dashboard/caregivers" : `${workspaceBase(location.pathname)}/${location.pathname.includes("/managed-patients/") ? "settings" : "access"}`) : `${location.pathname.includes("/managed-patients/") ? `/dashboard/support/patients/${encodeURIComponent(patientId)}` : workspaceBase(location.pathname)}/research-contribution`}?patientId=${encodeURIComponent(patientId)}&returnTo=${encodeURIComponent(location.pathname + location.search)}`}
          >
            {copy.review}
          </Link>
        </Button>
      )}
      {details.evidence.map((evidence) => (
        <details
          key={evidence.documentId}
          open={issue.kind === "document" || issue.kind === "condition"}
        >
          <summary className="min-h-11 cursor-pointer py-2 font-medium">
            {evidence.title ?? copy.source}
          </summary>
          <div className="grid gap-3 lg:grid-cols-2">
            <div>
              <Button asChild variant="outline" className="min-h-11">
                <a
                  href={`/api/documents/${encodeURIComponent(evidence.documentId)}/download`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {copy.source}
                </a>
              </Button>
              {evidence.contentType === "application/pdf" && (
                <iframe
                  title={evidence.title ?? copy.source}
                  src={`/api/documents/${encodeURIComponent(evidence.documentId)}/download?disposition=inline`}
                  className="mt-3 h-64 w-full rounded-md border"
                />
              )}
              {evidence.contentType.startsWith("image/") && (
                <img
                  alt={evidence.title ?? copy.source}
                  src={`/api/documents/${encodeURIComponent(evidence.documentId)}/download?disposition=inline`}
                  className="mt-3 max-h-80 w-full object-contain"
                />
              )}
              <p className="mt-2 whitespace-pre-wrap text-sm">
                {evidence.summary}
              </p>
            </div>
            <div>
              <h3 className="font-medium text-sm">{copy.evidence}</h3>
              <div className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-md border p-3 text-sm">
                {evidence.text}
              </div>
            </div>
          </div>
        </details>
      ))}
      {!readOnly && !dateOnly && (
        <section className="space-y-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={guidance.state !== "idle"}
            onClick={() => ask("explain")}
          >
            {copy.help}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="min-h-11"
            disabled={guidance.state !== "idle"}
            onClick={() => ask("fill")}
          >
            {copy.fill}
          </Button>
          <p className="text-muted-foreground text-sm">{copy.uncertain}</p>
          {guidance.data && (
            <p
              role="status"
              className="whitespace-pre-wrap rounded-md border p-3 text-sm"
            >
              {guidance.data.suggestion ?? copy.error}
            </p>
          )}
        </section>
      )}
      {issue.kind === "document" && !record && (
        <Button asChild variant="outline" className="min-h-11">
          <Link
            to={`${workspaceBase(location.pathname)}/documents?returnTo=${encodeURIComponent(location.pathname + location.search)}`}
          >
            {copy.upload}
          </Link>
        </Button>
      )}
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit("resolve");
        }}
      >
        <fieldset disabled={busy || readOnly} className="space-y-4">
          {issue.kind === "condition" && (
            <>
              <Label htmlFor="condition-label">{copy.condition}</Label>
              <Input
                id="condition-label"
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                list="condition-candidates"
                aria-invalid={validation && !label}
              />
              <datalist id="condition-candidates">
                {details.candidates.map((candidate) => (
                  <option
                    key={`${candidate.label}:${candidate.sourceJobId}`}
                    value={candidate.label}
                  />
                ))}
              </datalist>
              <fieldset className="flex flex-wrap gap-4">
                <legend className="mb-2 font-medium text-sm">
                  {copy.source}
                </legend>
                {(["record", "personal_knowledge"] as const).map((value) => (
                  <label
                    key={value}
                    className="flex min-h-11 items-center gap-2"
                  >
                    <input
                      type="radio"
                      name="provenance"
                      checked={provenance === value}
                      onChange={() => setProvenance(value)}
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
                    value={sourceId}
                    onChange={(event) => setSourceId(event.target.value)}
                  >
                    {details.evidence.map((source) => (
                      <option key={source.documentId} value={source.documentId}>
                        {source.title ?? copy.source}
                      </option>
                    ))}
                  </select>
                </>
              )}
              <Button asChild variant="outline" className="min-h-11">
                <Link
                  to={`${workspaceBase(location.pathname)}/documents?returnTo=${encodeURIComponent(location.pathname + location.search)}`}
                >
                  {copy.upload}
                </Link>
              </Button>
            </>
          )}
          {documentAction &&
            !dateOnly &&
            ["document", "configuration"].includes(issue.kind) &&
            record && (
              <>
                <Label htmlFor="review-markdown">{copy.evidence}</Label>
                <Textarea
                  id="review-markdown"
                  rows={8}
                  value={markdown}
                  onChange={(event) => setMarkdown(event.target.value)}
                  aria-invalid={validation && !markdown}
                />
                <Label htmlFor="review-diagnoses">{copy.diagnoses}</Label>
                <Textarea
                  id="review-diagnoses"
                  value={diagnoses}
                  onChange={(event) => setDiagnoses(event.target.value)}
                />
                <Label htmlFor="review-treatments">{copy.treatments}</Label>
                <Textarea
                  id="review-treatments"
                  value={treatments}
                  onChange={(event) => setTreatments(event.target.value)}
                />
                <Label htmlFor="review-medications">{copy.medications}</Label>
                <Textarea
                  id="review-medications"
                  value={medications}
                  onChange={(event) => setMedications(event.target.value)}
                />
                <StructuredFactsEditor
                  labs={labs}
                  events={events}
                  onLabs={(rows) => {
                    setLabs(rows);
                    setLabsChanged(true);
                  }}
                  onEvents={(rows) => {
                    setEvents(rows);
                    setEventsChanged(true);
                  }}
                />
              </>
            )}
          {issue.kind === "guideline" && (
            <>
              <Label htmlFor="guideline-id">{copy.guideline}</Label>
              <select
                id="guideline-id"
                className="min-h-11 w-full rounded-md border bg-background p-2"
                value={guidelineId}
                onChange={(event) => setGuidelineId(event.target.value)}
              >
                <option value="">{copy.guideline}</option>
                {guidelineOptions.map((option: Record<string, unknown>) => (
                  <option
                    key={String(option.id ?? option.guidelineId)}
                    value={String(option.id ?? option.guidelineId)}
                  >
                    {String(
                      option.title ??
                        option.name ??
                        option.id ??
                        option.guidelineId,
                    )}
                  </option>
                ))}
              </select>
            </>
          )}
          {issue.kind === "guideline" && (
            <ul className="space-y-2 text-sm">
              {guidelineOptions.map((option: Record<string, unknown>) => (
                <li
                  key={String(option.guidelineId ?? option.id)}
                  className="rounded-md border p-3"
                >
                  <strong>
                    {String(
                      option.title ??
                        option.name ??
                        option.guidelineId ??
                        option.id,
                    )}
                  </strong>
                  <p className="mt-1 whitespace-pre-wrap">
                    {String(option.rationale ?? "")}
                  </p>
                  <Link
                    className="inline-flex min-h-11 items-center text-link underline"
                    to={`${workspaceBase(location.pathname)}/guidelines`}
                  >
                    {copy.source}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {!dateOnly && (
            <>
              <Label htmlFor="decision-reason">{copy.reason}</Label>
              <Textarea
                id="decision-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                aria-invalid={validation && !reason}
              />
            </>
          )}
          {validation && (
            <p role="alert" className="text-destructive text-sm">
              {dateOnly && !confirmSkip
                ? `${!documentDate ? copy.date : copy.dateScope}: ${copy.required}`
                : !reason.trim()
                  ? `${copy.reason}: ${copy.required}`
                  : copy.required}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {issue.canResolve &&
              ["condition", "document", "configuration", "guideline"].includes(
                issue.kind,
              ) &&
              (issue.kind !== "document" || record) && (
                <Button type="submit" className="min-h-11">
                  {dateOnly
                    ? copy.dateReviewTitle
                    : documentAction
                      ? copy.saveReview
                      : actionLabel(issue, copy)}
                </Button>
              )}
            {issue.canRetry && (
              <Button
                type="button"
                className="min-h-11"
                disabled={coolingDown}
                onClick={() => submit("retry")}
              >
                {copy.retry}
              </Button>
            )}
            {["historical", "dependency"].includes(issue.kind) &&
              !issue.prerequisiteIssueId && (
                <>
                  <Button
                    type="button"
                    className="min-h-11"
                    onClick={() =>
                      submit("resolve", { type: "regenerate", reason })
                    }
                  >
                    {copy.regenerate}
                  </Button>
                  {issue.kind === "historical" && (
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11"
                      onClick={() =>
                        submit("resolve", { type: "historical_only", reason })
                      }
                    >
                      {copy.retain}
                    </Button>
                  )}
                </>
              )}
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => submit("draft")}
            >
              {copy.saveLater}
            </Button>
          </div>
          {coolingDown && (
            <p role="status" className="text-sm">
              {copy.retry}:{" "}
              <time dateTime={retryAt ?? undefined}>
                {new Date(retryAt ?? now).toLocaleString()}
              </time>
            </p>
          )}
          {issue.canExclude && (
            <div className="rounded-md border p-3">
              {confirmSkip ? (
                <>
                  {dateOnly && (
                    <>
                      <Label htmlFor="exclude-reason">{copy.reason}</Label>
                      <Textarea
                        id="exclude-reason"
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        aria-invalid={validation && !reason.trim()}
                      />
                    </>
                  )}
                  <p className="mb-2 text-sm">
                    {copy.affected}:{" "}
                    {issue.affectedWork
                      .map((work) => labels[work] ?? copy.review)
                      .join(" · ")}
                  </p>
                  <Button
                    type="button"
                    variant="destructive"
                    ref={skipConfirmRef}
                    className="min-h-11"
                    onClick={() =>
                      submit("resolve", { type: "exclude", reason })
                    }
                  >
                    {copy.confirmSkip}
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11"
                  onClick={() => setConfirmSkip(true)}
                >
                  {issue.id.startsWith("document:")
                    ? copy.excludeDocument
                    : copy.skip}
                </Button>
              )}
            </div>
          )}
        </fieldset>
      </form>
      {submission && (
        <p
          role={submission.success ? "status" : "alert"}
          className={
            submission.success ? "text-sm" : "text-destructive text-sm"
          }
        >
          {submission.success
            ? submission.state === "saved_pending"
              ? copy.pending
              : submission.state === "draft"
                ? copy.saveLater
                : submission.state === "saved"
                  ? copy.savedOnly
                  : copy.saved
            : submission.error === "request_interrupted"
              ? copy.interrupted
              : copy.error}
        </p>
      )}
    </div>
  );
}
function workspaceBase(pathname: string) {
  const match = pathname.match(
    /^\/dashboard\/(?:support\/patients|managed-patients)\/[^/]+/u,
  );
  return match?.[0] ?? "/dashboard";
}
