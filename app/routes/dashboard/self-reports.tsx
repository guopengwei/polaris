import {
  getFormProps,
  getInputProps,
  type SubmissionResult,
  useForm,
} from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import {
  MicIcon,
  NotebookPenIcon,
  PlusIcon,
  SquareIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react";
import {
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Await,
  data,
  href,
  redirect,
  useFetcher,
  useRevalidator,
  useRouteLoaderData,
} from "react-router";
import { toast } from "sonner";
import { ErrorList, LoadingButton } from "~/components/forms";
import { PageHeader } from "~/components/layout/page-header";
import { AssistantSummaryCard } from "~/components/patient/assistant-summary-card";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Markdown } from "~/components/ui/markdown";
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "~/components/ui/responsive-dialog";
import { ScrollToTop } from "~/components/ui/scroll-to-top";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Skeleton } from "~/components/ui/skeleton";
import { useVoiceDictation } from "~/hooks/use-voice-dictation";
import {
  detectSelfReportAcuteRisk,
  getAcuteRiskResponse,
} from "~/lib/clinical/acute-risk";
import { isPatientRole } from "~/lib/constants/roles";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import {
  capitalize,
  composeSelfReportSummary,
  formatSelfReportRecordedDate,
} from "~/lib/patient-insights/self-report-summary";
import { normalizeProviderCredential } from "~/lib/provider-credentials";
import {
  createSelfReportEntry,
  getPatientSelfReports,
  type PatientSelfReport,
} from "~/lib/services/patient-dashboard.server";
import {
  createSelfReportEntrySchema,
  SELF_REPORT_SEVERITY_OPTIONS,
  type SelfReportEntryInput,
  type SelfReportEntrySubmission,
} from "~/lib/validations/patient-insights";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/self-reports";

const logger = /* @__PURE__ */ createLogger("dashboard.self-reports");

function useSelfReportTranslations() {
  const translations = useTranslations().dashboard.selfReports;
  if (!translations) {
    throw new Error("Missing dashboard.selfReports translations");
  }
  return translations;
}

type SelfReportSubmissionResult = SubmissionResult<string[]>;

type SelfReportActionResponse = {
  status: "success" | "error" | "urgent";
  message: string;
  riskCategory?: string;
  submission?: SelfReportSubmissionResult;
};

type SelfReportsEnv = Env & {
  GEMINI_API_KEY?: string;
};

type DashboardLayoutLoaderData = {
  assistant: {
    active: boolean;
    lastSessionAt: string | null;
    promptsThisWeek: number;
    responsesThisWeek: number;
  } | null;
};

function getCloudflareEnv(context: Route.LoaderArgs["context"]) {
  return (context as { cloudflare?: { env?: SelfReportsEnv } }).cloudflare?.env;
}

const SELF_REPORT_CATEGORY_PRESETS = [
  "symptom",
  "mood",
  "medication",
  "treatment",
  "sleep",
  "energy",
] as const;

type SelfReportCategoryPreset = (typeof SELF_REPORT_CATEGORY_PRESETS)[number];

function formatLocalDateInputValue(date: Date): string {
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 10);
}

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.dashboard?.selfReports?.breadcrumb);

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.selfReports.breadcrumb"),
    to: href("/dashboard/self-reports"),
  }),
};

export async function loader({ request, context }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }
  const env = getCloudflareEnv(context);
  return data({
    reportsPromise: getPatientSelfReports(user.id, { limit: 120 }),
    voiceDictationEnabled: Boolean(
      normalizeProviderCredential(env?.GEMINI_API_KEY, env?.ENVIRONMENT),
    ),
  });
}

export async function action({ request, context: _context }: Route.ActionArgs) {
  const { user } = await requireUser(request);

  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }

  const { language } = await resolveRequestLanguage(request);
  const dictionary = getMergedDictionary(language);
  const formData = await request.formData();
  const submission = parseWithZod(formData, {
    schema: createSelfReportEntrySchema(dictionary),
  });

  if (submission.status !== "success") {
    return data<SelfReportActionResponse>(
      {
        status: "error",
        // client shows localized fallback if not provided
        message: "",
        submission: submission.reply(),
      },
      { status: 400 },
    );
  }

  const entry = submission.value;
  const acuteRisk = detectSelfReportAcuteRisk(entry);
  try {
    const savedEntry = await createSelfReportEntry({
      patientId: user.id,
      actorId: user.id,
      category: entry.category,
      recordedAt: entry.recordedAt,
      symptom: entry.symptom,
      severity: entry.severity,
      notes: entry.notes,
    });

    if (savedEntry.acuteRisk) {
      return data<SelfReportActionResponse>(
        {
          status: "urgent",
          message: getAcuteRiskResponse(language),
          riskCategory: savedEntry.acuteRisk.category,
          submission: submission.reply({ resetForm: true }),
        },
        { status: 200 },
      );
    }

    return data<SelfReportActionResponse>(
      {
        status: "success",
        message: "",
        submission: submission.reply({ resetForm: true }),
      },
      { status: 200 },
    );
  } catch (error) {
    logger.error("Self report entry error", undefined, error);
    if (acuteRisk) {
      return data<SelfReportActionResponse>(
        {
          status: "urgent",
          message: `${getAcuteRiskResponse(language)} ${dictionary.dashboard.selfReports.toasts.saveError}`,
          submission: submission.reply(),
        },
        { status: 500 },
      );
    }
    return data<SelfReportActionResponse>(
      {
        status: "error",
        message: "",
        submission: submission.reply(),
      },
      { status: 500 },
    );
  }
}

export default function SelfReportsRoute({
  loaderData: { reportsPromise, voiceDictationEnabled },
}: Route.ComponentProps) {
  const t = useTranslations().dashboard.selfReports;
  if (!t) throw new Error("Self-reports translations not found");
  return (
    <div className="space-y-6">
      <PageHeader
        size="lg"
        title={
          <span className="inline-flex items-center gap-2">
            <NotebookPenIcon className="size-5" aria-hidden />
            {t.pageTitle}
          </span>
        }
        description={t.pageDescription}
        actions={
          <SelfReportEntryDialog
            voiceDictationEnabled={voiceDictationEnabled}
          />
        }
      />
      <div
        role="note"
        className="flex gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm"
      >
        <TriangleAlertIcon
          className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-300"
          aria-hidden
        />
        <p>{t.safetyNotice}</p>
      </div>
      <Card>
        <CardContent>
          <Suspense fallback={<ReportsSkeleton />}>
            <Await resolve={reportsPromise}>
              {(reports: PatientSelfReport[]) => (
                <SelfReportsView reports={reports} />
              )}
            </Await>
          </Suspense>
        </CardContent>
      </Card>
      <ScrollToTop />
    </div>
  );
}

function SelfReportsView({ reports }: { reports: PatientSelfReport[] }) {
  const { language } = useI18n();
  const td = useTranslations().dashboard;
  const layoutData =
    useRouteLoaderData<DashboardLayoutLoaderData>("routes/dashboard/layout") ??
    null;
  const assistant = layoutData?.assistant ?? null;
  const summary = useMemo(
    () =>
      composeSelfReportSummary(reports, {
        copy: td.selfReports.assistantSummary,
        language,
      }),
    [language, reports, td.selfReports.assistantSummary],
  );

  const meta = useMemo(() => {
    const items: Array<{ label: string; value: string }> = [
      {
        label:
          summary.entriesCount === 1
            ? td.overview.entryLogged
            : td.overview.entriesLogged,
        value: String(summary.entriesCount),
      },
      {
        label:
          summary.categoriesCount === 1
            ? td.overview.categoryTracked
            : td.overview.categoriesTracked,
        value: String(summary.categoriesCount),
      },
    ];
    if (summary.highSeverityCount > 0) {
      items.push({
        label:
          summary.highSeverityCount === 1
            ? td.overview.highSeverityNote
            : td.overview.highSeverityNotes,
        value: String(summary.highSeverityCount),
      });
    }
    if (assistant) {
      items.push({
        label: td.header.assistant.promptsThisWeekLabel,
        value: String(assistant.promptsThisWeek ?? 0),
      });
    }
    return items;
  }, [
    td,
    assistant,
    summary.categoriesCount,
    summary.entriesCount,
    summary.highSeverityCount,
  ]);

  return (
    <div className="space-y-5">
      <AssistantSummaryCard
        summary={summary.summary}
        tone={summary.tone}
        updatedAt={summary.updatedAt}
        assistantActive={assistant?.active ?? false}
        meta={meta}
      />
      <ReportsList reports={reports} />
    </div>
  );
}

function ReportsList({ reports }: { reports: PatientSelfReport[] }) {
  const t = useSelfReportTranslations();
  const { language } = useI18n();
  const selectId = useId();
  const [category, setCategory] = useState<string>("all");
  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const report of reports) {
      set.add(report.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [reports]);

  const filtered =
    category === "all"
      ? reports
      : reports.filter((report) => report.category === category);

  return (
    <div className="space-y-4">
      <Label htmlFor={selectId} className="sr-only">
        {t.filter.label}
      </Label>
      <Select value={category} onValueChange={setCategory}>
        <SelectTrigger id={selectId} className="w-full sm:w-60">
          <SelectValue placeholder={t.filter.placeholder} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t.filter.all}</SelectItem>
          {categories.map((cat) => (
            <SelectItem key={cat} value={cat}>
              {cat}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {filtered.length === 0 ? (
        <p className="rounded-lg border border-border/60 border-dashed bg-muted/30 p-6 text-center text-muted-foreground text-sm">
          {t.empty}
        </p>
      ) : (
        <ul className="divide-y divide-border border-y md:space-y-3 md:divide-y-0 md:border-y-0">
          {filtered.map((report) => (
            <li
              key={report.id}
              className="py-4 md:rounded-lg md:border md:border-border/60 md:bg-muted/20 md:p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-sm capitalize">
                    {report.category}
                  </p>
                  {report.symptom && (
                    <p className="text-muted-foreground text-xs">
                      {t.list.symptom.replace("{value}", report.symptom)}
                    </p>
                  )}
                  {report.severity && (
                    <p className="text-muted-foreground text-xs">
                      {t.list.severity.replace("{value}", report.severity)}
                    </p>
                  )}
                </div>
                <time className="text-muted-foreground text-xs">
                  {formatSelfReportRecordedDate(report.recordedAt, {
                    language,
                  })}
                </time>
              </div>
              {report.notes && (
                <Markdown className="[&>*]:overflow-wrap-anywhere mt-3 text-foreground text-sm leading-relaxed">
                  {report.notes}
                </Markdown>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SelfReportEntryDialog({
  voiceDictationEnabled = false,
}: {
  voiceDictationEnabled?: boolean;
}) {
  const fetcher = useFetcher<SelfReportActionResponse>({
    key: "self-report-entry",
  });
  const dictionary = useTranslations();
  const selfReportEntrySchema = useMemo(
    () => createSelfReportEntrySchema(dictionary),
    [dictionary],
  );
  const t = useSelfReportTranslations();
  const revalidator = useRevalidator();
  const [open, setOpen] = useState(false);
  const [liveMessage, setLiveMessage] = useState<string | null>(null);
  const [urgentResponse, setUrgentResponse] = useState<string | null>(null);
  const isSubmitting = fetcher.state !== "idle";
  const dictation = useVoiceDictation();
  const dictationCopy = t.dialog.dictation;
  const draftRequest = useRef<AbortController | null>(null);
  const edited = useRef(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [isDraftingFromSpeech, setIsDraftingFromSpeech] = useState(false);
  const [dictationNotice, setDictationNotice] = useState<string | null>(null);
  const [showDictationDisclosure, setShowDictationDisclosure] = useState(false);
  const dictationIsActive =
    dictation.status === "requesting-permission" ||
    dictation.status === "connecting" ||
    dictation.status === "listening" ||
    dictation.status === "stopping";
  const categoryPresetLabel = t.dialog.form.categorySuggestionsLabel;
  const categoryPresetOptions = t.dialog.form.categorySuggestions;

  const [form, fields] = useForm<
    SelfReportEntryInput,
    SelfReportEntrySubmission
  >({
    id: "self-report-entry-form",
    constraint: getZodConstraint(selfReportEntrySchema),
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: selfReportEntrySchema });
    },
    shouldRevalidate: "onBlur",
    defaultValue: {
      intent: "self-report:create",
      recordedAt: new Date().toISOString().slice(0, 10),
    },
    lastResult: fetcher.data?.submission,
  });

  const handleCategoryPresetSelect = (preset: SelfReportCategoryPreset) => {
    if (typeof document === "undefined") {
      return;
    }
    const input = document.getElementById(
      fields.category.id,
    ) as HTMLInputElement | null;
    if (!input) {
      return;
    }
    const nextValue = categoryPresetOptions[preset] ?? capitalize(preset);
    input.value = nextValue;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
  };

  const setFieldValue = useCallback(
    (fieldName: string, value: string) => {
      form.update({ name: fieldName, value });
    },
    [form],
  );

  const formatDraftCategory = useCallback(
    (category: string) => {
      const normalized = category.trim();
      const preset = normalized.toLowerCase() as SelfReportCategoryPreset;
      return categoryPresetOptions[preset] ?? capitalize(normalized);
    },
    [categoryPresetOptions],
  );

  const cancelDictation = useCallback(() => {
    draftRequest.current?.abort();
    draftRequest.current = null;
    dictation.cancel();
    setIsDraftingFromSpeech(false);
    setDictationNotice(null);
    setShowDictationDisclosure(false);
    setSuggestion(null);
  }, [dictation.cancel]);

  useEffect(() => () => draftRequest.current?.abort(), []);
  useEffect(() => {
    if (!voiceDictationEnabled) cancelDictation();
  }, [voiceDictationEnabled, cancelDictation]);

  const applySpeechDraft = useCallback(async () => {
    const transcript = dictation.transcript.trim();
    if (!transcript || isSubmitting || draftRequest.current) return;
    const request = new AbortController();
    draftRequest.current = request;
    setSuggestion(null);
    setIsDraftingFromSpeech(true);
    try {
      const response = await fetch("/api/self-reports/draft-from-transcript", {
        signal: request.signal,
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          transcript,
          recordedAtFallback: formatLocalDateInputValue(new Date()),
        }),
      });
      if (!response.ok) {
        throw new Error("draft-failed");
      }
      const payload = (await response.json()) as {
        status: "success";
        draft: {
          category: string;
          symptom: string | null;
          severity: string | null;
          recordedAt: string;
          notes: string | null;
          safetyReminder: boolean;
        };
      };
      if (payload.status !== "success") {
        throw new Error("draft-failed");
      }
      if (request.signal.aborted) return;
      if (edited.current) {
        // Keep every manually entered value. The transcript is available
        // alongside the form for review, never silently merged.
        setSuggestion(transcript);
      } else {
        setFieldValue(
          fields.category.name,
          formatDraftCategory(payload.draft.category),
        );
        setFieldValue(fields.recordedAt.name, payload.draft.recordedAt);
        setFieldValue(fields.symptom.name, payload.draft.symptom ?? "");
        setFieldValue(fields.severity.name, payload.draft.severity ?? "");
        setFieldValue(fields.notes.name, payload.draft.notes ?? transcript);
      }
      setDictationNotice(
        payload.draft.safetyReminder
          ? dictationCopy.safetyReminder
          : dictationCopy.generated,
      );
    } catch (_error) {
      if (request.signal.aborted) return;
      if (edited.current) {
        setSuggestion(transcript);
        setDictationNotice(dictationCopy.apiErrors.draftUnavailable);
      } else {
        setFieldValue(fields.notes.name, transcript);
        setDictationNotice(dictationCopy.draftError);
      }
    } finally {
      if (draftRequest.current === request) {
        draftRequest.current = null;
        setIsDraftingFromSpeech(false);
      }
    }
  }, [
    isSubmitting,
    dictation.transcript,
    dictationCopy.apiErrors.draftUnavailable,
    dictationCopy.draftError,
    dictationCopy.generated,
    dictationCopy.safetyReminder,
    fields.category.name,
    fields.notes.name,
    fields.recordedAt.name,
    fields.severity.name,
    fields.symptom.name,
    formatDraftCategory,
    setFieldValue,
  ]);

  const lastDataRef = useRef(fetcher.data);

  useEffect(() => {
    if (!open) return;
    if (typeof document === "undefined") return;

    const input = document.getElementById(
      fields.recordedAt.id,
    ) as HTMLInputElement | null;
    if (!input) return;

    const localToday = formatLocalDateInputValue(new Date());
    const initialValue = fields.recordedAt.initialValue;
    const shouldOverwrite =
      input.value === "" ||
      (typeof initialValue === "string" && input.value === initialValue);

    if (shouldOverwrite && input.value !== localToday) {
      input.value = localToday;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }, [open, fields.recordedAt.id, fields.recordedAt.initialValue]);

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) {
      return;
    }

    if (fetcher.data === lastDataRef.current) {
      return;
    }
    lastDataRef.current = fetcher.data;

    if (fetcher.data.status === "success") {
      toast.success(fetcher.data.message || t.toasts.saved);
      setLiveMessage(fetcher.data.message || t.toasts.saved);
      cancelDictation();
      setOpen(false);
      revalidator.revalidate();
    } else if (fetcher.data.status === "urgent") {
      cancelDictation();
      setUrgentResponse(fetcher.data.message);
      setLiveMessage(fetcher.data.message);
      revalidator.revalidate();
    } else if (fetcher.data.status === "error") {
      toast.error(fetcher.data.message || t.toasts.saveError);
      setLiveMessage(fetcher.data.message || t.toasts.saveError);
    }
  }, [
    fetcher.state,
    fetcher.data,
    cancelDictation,
    revalidator,
    t.toasts.saveError,
    t.toasts.saved,
  ]);

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (!isSubmitting) {
          if (!next) {
            cancelDictation();
            setUrgentResponse(null);
          }
          if (next) edited.current = false;
          setOpen(next);
        }
      }}
    >
      <ResponsiveDialogTrigger asChild>
        <Button size="sm">
          <PlusIcon className="me-2 size-4" aria-hidden />
          {t.dialog.trigger}
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent className="sm:max-w-md">
        <div aria-live="assertive" className="sr-only">
          {liveMessage}
        </div>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t.dialog.title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {t.dialog.description}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        {urgentResponse ? (
          <div
            role="alert"
            className="space-y-4 rounded-lg border-2 border-destructive bg-destructive/10 p-4"
          >
            <div className="flex gap-3">
              <TriangleAlertIcon
                className="mt-0.5 size-6 shrink-0 text-destructive"
                aria-hidden
              />
              <div className="space-y-2">
                <p className="font-semibold text-destructive">
                  {t.dialog.urgent.title}
                </p>
                <p className="text-sm leading-relaxed">{urgentResponse}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                cancelDictation();
                setUrgentResponse(null);
                setOpen(false);
              }}
            >
              {t.dialog.urgent.acknowledge}
            </Button>
          </div>
        ) : (
          <fetcher.Form
            method="post"
            className="space-y-4"
            {...getFormProps(form)}
            onSubmitCapture={cancelDictation}
            onChangeCapture={() => {
              edited.current = true;
            }}
          >
            <input {...getInputProps(fields.intent, { type: "hidden" })} />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor={fields.category.id}>
                  {t.dialog.form.categoryLabel}
                </Label>
                <Input
                  placeholder={t.dialog.form.categoryPlaceholder}
                  autoComplete="off"
                  {...getInputProps(fields.category, { type: "text" })}
                />
                <ErrorList errors={fields.category.errors} />
                <div className="space-y-1">
                  <p className="text-muted-foreground text-xs">
                    {categoryPresetLabel}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SELF_REPORT_CATEGORY_PRESETS.map((preset) => {
                      const label =
                        categoryPresetOptions[preset] ?? capitalize(preset);
                      return (
                        <Button
                          key={preset}
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 rounded-full px-3 text-xs"
                          disabled={isSubmitting}
                          onClick={() => {
                            edited.current = true;
                            handleCategoryPresetSelect(preset);
                          }}
                        >
                          {label}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor={fields.recordedAt.id}>
                  {t.dialog.form.recordedLabel}
                </Label>
                <Input
                  {...getInputProps(fields.recordedAt, { type: "date" })}
                />
                <ErrorList errors={fields.recordedAt.errors} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor={fields.symptom.id}>
                {t.dialog.form.symptomLabel}
              </Label>
              <Input
                placeholder={t.dialog.form.symptomPlaceholder}
                autoComplete="off"
                {...getInputProps(fields.symptom, { type: "text" })}
              />
              <ErrorList errors={fields.symptom.errors} />
            </div>

            <div className="space-y-2">
              <Label htmlFor={fields.severity.id}>
                {t.dialog.form.severityLabel}
              </Label>
              <select
                className="h-11 w-full rounded-md border border-input bg-background px-4 text-base shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 md:h-10 md:px-3 md:text-sm"
                {...getInputProps(fields.severity, { type: "text" })}
              >
                <option value="">{t.dialog.form.severityPlaceholder}</option>
                {SELF_REPORT_SEVERITY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {t.dialog.form.severityOptions[
                      option as keyof typeof t.dialog.form.severityOptions
                    ] || capitalize(option)}
                  </option>
                ))}
              </select>
              <ErrorList errors={fields.severity.errors} />
            </div>

            {voiceDictationEnabled ? (
              <div className="rounded-md border border-border/60 bg-muted/20 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowDictationDisclosure(true)}
                    disabled={
                      isSubmitting || dictationIsActive || isDraftingFromSpeech
                    }
                    aria-label={dictationCopy.startAria}
                  >
                    <MicIcon className="me-2 size-4" aria-hidden />
                    {dictationCopy.start}
                  </Button>
                  {dictation.isListening ? (
                    <Button type="button" size="sm" onClick={dictation.stop}>
                      <SquareIcon className="me-2 size-4" aria-hidden />
                      {dictationCopy.stop}
                    </Button>
                  ) : null}
                  {dictationIsActive ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={cancelDictation}
                    >
                      <XIcon className="me-2 size-4" aria-hidden />
                      {dictationCopy.cancel}
                    </Button>
                  ) : null}
                  {dictation.status === "stopped" && dictation.transcript ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isSubmitting || isDraftingFromSpeech}
                      onClick={applySpeechDraft}
                    >
                      {isDraftingFromSpeech
                        ? dictationCopy.drafting
                        : dictationCopy.useTranscript}
                    </Button>
                  ) : null}
                </div>
                {showDictationDisclosure && !dictationIsActive ? (
                  <div
                    role="note"
                    className="mt-3 space-y-2 rounded-md border border-primary/20 bg-background p-3"
                  >
                    <p className="font-medium text-sm">
                      {dictationCopy.disclosureTitle}
                    </p>
                    <p className="text-muted-foreground text-sm">
                      {dictationCopy.disclosureDescription}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          if (isSubmitting) return;
                          setSuggestion(null);
                          setShowDictationDisclosure(false);
                          void dictation.start();
                        }}
                      >
                        {dictationCopy.disclosureContinue}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setShowDictationDisclosure(false)}
                      >
                        {dictationCopy.disclosureCancel}
                      </Button>
                    </div>
                  </div>
                ) : null}
                {dictation.status === "listening" ? (
                  <p className="mt-2 text-muted-foreground text-sm">
                    {dictationCopy.listening}
                  </p>
                ) : null}
                {dictation.error ? (
                  <p className="mt-2 text-destructive text-sm">
                    {dictationCopy.errors[dictation.error]}
                  </p>
                ) : null}
                {suggestion && (
                  <p role="status" className="break-words text-sm">
                    {suggestion}
                  </p>
                )}
                {dictationNotice ? (
                  <p className="mt-2 text-muted-foreground text-sm">
                    {dictationNotice}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor={fields.notes.id}>
                {t.dialog.form.notesLabel}
              </Label>
              <textarea
                className="min-h-[120px] w-full rounded-md border border-border/70 bg-background px-4 py-3 text-base leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 md:min-h-28 md:px-3 md:py-2 md:text-sm"
                placeholder={t.dialog.form.notesPlaceholder}
                maxLength={2000}
                {...getInputProps(fields.notes, { type: "text" })}
              />
              <ErrorList errors={fields.notes.errors} />
            </div>

            <ResponsiveDialogFooter className="flex items-center gap-2">
              <ResponsiveDialogClose asChild>
                <Button type="button" variant="outline" disabled={isSubmitting}>
                  {t.dialog.form.cancel}
                </Button>
              </ResponsiveDialogClose>
              <LoadingButton
                buttonText={t.dialog.form.saveButton}
                loadingText={t.dialog.form.saving}
                isPending={isSubmitting}
              />
            </ResponsiveDialogFooter>
          </fetcher.Form>
        )}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function ReportsSkeleton() {
  const placeholders = ["report-1", "report-2", "report-3", "report-4"];
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-full sm:w-60" />
      <div className="space-y-3">
        {placeholders.map((key) => (
          <Skeleton key={key} className="h-20 w-full" />
        ))}
      </div>
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
