import {
  getFormProps,
  getInputProps,
  type SubmissionResult,
  useForm,
} from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { NotebookPenIcon, PlusIcon } from "lucide-react";
import { Suspense, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { Await, data, useFetcher, useLoaderData } from "react-router";
import { toast } from "sonner";
import { ErrorList, LoadingButton } from "~/components/forms";
import { DASHBOARD_COMPACT_FILTER_CLASS_NAME } from "~/components/layout/dashboard-shell";
import { PageHeader } from "~/components/layout/page-header";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { MobileRecord, MobileRecordField } from "~/components/ui/data-table";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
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
import {
  detectSelfReportAcuteRisk,
  getCaregiverAcuteRiskResponse,
} from "~/lib/clinical/acute-risk";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import { formatSelfReportRecordedDate } from "~/lib/patient-insights/self-report-summary";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import {
  createSelfReportEntry,
  getPatientSelfReports,
  type PatientSelfReport,
} from "~/lib/services/patient-dashboard.server";
import {
  ensureFeatureAccess,
  withAuditLog,
} from "~/lib/services/support-workspace-features.server";
import {
  createSelfReportEntrySchema,
  SELF_REPORT_SEVERITY_OPTIONS,
  type SelfReportEntryInput,
  type SelfReportEntrySubmission,
} from "~/lib/validations/patient-insights";

const logger = /* @__PURE__ */ createLogger(
  "dashboard.support.patients.$patientId.self-reports",
);

type SelfReportSubmissionResult = SubmissionResult<string[]>;

type SelfReportActionResponse = {
  patientId: string;
  saved: boolean;
  status: "success" | "error" | "urgent";
  message: string;
  submission?: SelfReportSubmissionResult;
};

const SELF_REPORT_CATEGORY_PRESETS = [
  "symptom",
  "mood",
  "medication",
  "treatment",
  "sleep",
  "energy",
] as const;

type LoaderData = {
  patientId: string;
  reportsPromise: Promise<PatientSelfReport[]>;
  canManage: boolean;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    const { language } = await resolveRequestLanguage(request);
    throw new Response(
      getMergedDictionary(language).supportWorkspace.messages.errors[
        "patient-id-required"
      ],
      { status: 400 },
    );
  }

  const context = await ensureFeatureAccess({
    request,
    patientId,
    feature: "self-reports",
    requireManage: false,
  });

  // Log workspace view
  await logWorkspaceView({
    actorId: context.user.id,
    patientId,
    tab: "self-reports",
  });

  return data<LoaderData>({
    patientId,
    reportsPromise: getPatientSelfReports(patientId, { limit: 120 }),
    canManage: context.canManage,
  });
}

export async function action({ request, params }: ActionFunctionArgs) {
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response(
      uiCopy.supportWorkspace.messages.errors["patient-id-required"],
      { status: 400 },
    );
  }

  const context = await ensureFeatureAccess({
    request,
    patientId,
    feature: "self-reports",
    requireManage: true,
  });

  const formData = await request.formData();
  const submission = parseWithZod(formData, {
    schema: createSelfReportEntrySchema(uiCopy),
  });

  if (submission.status !== "success") {
    return data<SelfReportActionResponse>(
      {
        patientId,
        saved: false,
        status: "error",
        message: "",
        submission: submission.reply(),
      },
      { status: 400 },
    );
  }

  const entry = submission.value;
  const acuteRisk = detectSelfReportAcuteRisk(entry);
  try {
    const savedEntry = await withAuditLog(
      {
        context,
        action: "create_self_report",
        resourceType: "self_report",
        metadata: { category: entry.category, severity: entry.severity },
      },
      () =>
        createSelfReportEntry({
          patientId,
          actorId: context.user.id,
          category: entry.category,
          symptom: entry.symptom,
          notes: entry.notes,
          severity: entry.severity,
          recordedAt: entry.recordedAt,
        }),
    );

    return data<SelfReportActionResponse>(
      {
        patientId,
        saved: true,
        status: savedEntry.acuteRisk ? "urgent" : "success",
        message: savedEntry.acuteRisk
          ? getCaregiverAcuteRiskResponse(language)
          : uiCopy.supportWorkspace.selfReports.toasts.success,
        submission: submission.reply({ resetForm: true }),
      },
      { status: 200 },
    );
  } catch (error) {
    logger.error("Self-report entry error", undefined, error);
    if (acuteRisk) {
      return data<SelfReportActionResponse>(
        {
          patientId,
          saved: false,
          status: "urgent",
          message: getCaregiverAcuteRiskResponse(language),
          submission: submission.reply(),
        },
        { status: 500 },
      );
    }
    return data<SelfReportActionResponse>(
      {
        patientId,
        saved: false,
        status: "error",
        message: uiCopy.supportWorkspace.selfReports.toasts.error,
        submission: submission.reply(),
      },
      { status: 500 },
    );
  }
}

export default function SupportPatientSelfReportsRoute() {
  const { reportsPromise, canManage, patientId } =
    useLoaderData<typeof loader>();
  const [urgent, setUrgent] = useState<SelfReportActionResponse | null>(null);
  const copy = useTranslations();
  const tPage = useTranslations().dashboard.selfReports.page;

  return (
    <div className="space-y-6">
      <PageHeader
        as="h2"
        size="md"
        title={
          <span className="inline-flex items-center gap-2">
            <NotebookPenIcon className="size-5" aria-hidden />
            {tPage.cardTitle}
          </span>
        }
        description={tPage.cardDescription}
        actions={
          canManage ? (
            <SelfReportEntryDialog
              key={patientId}
              patientId={patientId}
              onUrgent={setUrgent}
              disabled={urgent?.patientId === patientId}
            />
          ) : null
        }
      />
      {urgent?.patientId === patientId && (
        <Alert variant="destructive" role="alert" aria-live="assertive">
          <AlertTitle>
            {copy.dashboard.selfReports.dialog.urgent.title}
          </AlertTitle>
          <AlertDescription>
            <p>{urgent.message}</p>
            <p>
              {urgent.saved
                ? copy.supportWorkspace.selfReports.toasts.success
                : copy.supportWorkspace.selfReports.toasts.error}
            </p>
            <Button
              type="button"
              variant="destructive"
              onClick={() => setUrgent(null)}
            >
              {copy.dashboard.selfReports.dialog.urgent.acknowledge}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <Card>
        <CardContent className="space-y-4">
          {!canManage && (
            <Alert>
              <AlertTitle>{tPage.viewOnlyTitle}</AlertTitle>
              <AlertDescription>{tPage.viewOnlyDescription}</AlertDescription>
            </Alert>
          )}
          <Suspense fallback={<SelfReportsSkeleton />}>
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
  const filterSelectId = useId();
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const translations = useTranslations();
  const tPage = translations.dashboard.selfReports.page;
  const emptyMessage =
    translations.dashboard.selfReports.assistantSummary.empty;

  const formCopy = translations.dashboard.selfReports.dialog.form;
  const label = (dict: Record<string, string>, value: string) =>
    Object.hasOwn(dict, value.toLowerCase())
      ? dict[value.toLowerCase()]
      : value;
  const categories = useMemo(() => {
    const set = new Set(reports.map((r) => r.category));
    return Array.from(set).sort();
  }, [reports]);

  const filteredReports = useMemo(() => {
    if (categoryFilter === "all") return reports;
    return reports.filter((r) => r.category === categoryFilter);
  }, [categoryFilter, reports]);

  if (reports.length === 0) {
    return (
      <div className="text-center text-muted-foreground">{emptyMessage}</div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Label htmlFor={filterSelectId}>{tPage.filterLabel}</Label>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger
            id={filterSelectId}
            className={DASHBOARD_COMPACT_FILTER_CLASS_NAME}
          >
            <SelectValue placeholder={tPage.filterPlaceholder} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{tPage.filterAll}</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {label(formCopy.categorySuggestions, cat)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        <p className="text-muted-foreground text-sm">
          {tPage.countTemplate
            .replace("{count}", String(filteredReports.length))
            .replace("{s}", filteredReports.length !== 1 ? "s" : "")}
        </p>

        <div className="divide-y divide-border border-y md:space-y-3 md:divide-y-0 md:border-y-0">
          {filteredReports.map((report) => (
            <div key={report.id}>
              <MobileRecord>
                <h3 className="py-3 font-semibold text-base">
                  {report.symptom || tPage.fallbackTitle}
                </h3>
                <MobileRecordField
                  label={tPage.filterLabel}
                  value={
                    <span className="capitalize">
                      {label(formCopy.categorySuggestions, report.category)}
                    </span>
                  }
                />
                {report.severity ? (
                  <MobileRecordField
                    label={
                      translations.dashboard.selfReports.dialog.form
                        .severityLabel
                    }
                    value={label(formCopy.severityOptions, report.severity)}
                  />
                ) : null}
                <MobileRecordField
                  label={
                    translations.dashboard.selfReports.dialog.form.recordedLabel
                  }
                  value={formatSelfReportRecordedDate(report.recordedAt)}
                />
                {report.notes ? (
                  <p className="py-3 text-muted-foreground text-sm">
                    {report.notes}
                  </p>
                ) : null}
              </MobileRecord>
              <Card className="hidden md:flex">
                <CardHeader>
                  <CardTitle className="text-base">
                    {report.symptom || tPage.fallbackTitle}
                  </CardTitle>
                  <CardDescription className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="capitalize">
                      {label(formCopy.categorySuggestions, report.category)}
                    </span>
                    {report.severity ? (
                      <>
                        <span>•</span>
                        <span className="capitalize">
                          {tPage.severityLabel.replace(
                            "{value}",
                            label(formCopy.severityOptions, report.severity) ??
                              report.severity,
                          )}
                        </span>
                      </>
                    ) : null}
                    <span>•</span>
                    <span>
                      {formatSelfReportRecordedDate(report.recordedAt)}
                    </span>
                  </CardDescription>
                </CardHeader>
                {report.notes ? (
                  <CardContent>
                    <p className="text-muted-foreground text-sm">
                      {report.notes}
                    </p>
                  </CardContent>
                ) : null}
              </Card>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SelfReportEntryDialog({
  patientId,
  onUrgent,
  disabled,
}: {
  patientId: string;
  onUrgent: (receipt: SelfReportActionResponse) => void;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);

  const fetcher = useFetcher<SelfReportActionResponse>();
  const receipt =
    fetcher.data?.patientId === patientId ? fetcher.data : undefined;
  const dictionary = useTranslations();
  const { supportWorkspace } = dictionary;
  const formCopy = dictionary.dashboard.selfReports.dialog.form;
  const t = supportWorkspace.selfReports.addReport;
  const toasts = supportWorkspace.selfReports.toasts;
  const selfReportEntrySchema = useMemo(
    () => createSelfReportEntrySchema(dictionary),
    [dictionary],
  );

  const [form, fields] = useForm<
    SelfReportEntryInput,
    SelfReportEntrySubmission
  >({
    constraint: getZodConstraint(selfReportEntrySchema),
    lastResult: receipt?.submission,
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: selfReportEntrySchema });
    },
    shouldValidate: "onBlur",
    shouldRevalidate: "onInput",
  });

  const lastDataRef = useRef(receipt);
  useEffect(() => {
    if (!receipt || lastDataRef.current === receipt) return;
    lastDataRef.current = receipt;
    if (receipt.status === "urgent") {
      setOpen(false);
      onUrgent(receipt);
    } else if (receipt.status === "success") {
      toast.success(toasts.success);
      setOpen(false);
    } else {
      toast.error(receipt.message || toasts.error);
    }
  }, [receipt, toasts, onUrgent]);
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger asChild>
        <Button disabled={disabled || fetcher.state !== "idle"}>
          <PlusIcon className="me-2 size-4" />
          {t.trigger}
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t.title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {t.description}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <fetcher.Form method="post" {...getFormProps(form)}>
          <input type="hidden" name="intent" value="self-report:create" />
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={fields.category.id}>
                {t.fieldLabels.category}
              </Label>
              <Select
                name={fields.category.name}
                defaultValue={fields.category.initialValue}
              >
                <SelectTrigger
                  id={fields.category.id}
                  aria-invalid={!!fields.category.errors}
                  aria-describedby={
                    fields.category.errors ? fields.category.errorId : undefined
                  }
                >
                  <SelectValue
                    placeholder={t.fieldLabels.categoryPlaceholder}
                  />
                </SelectTrigger>
                <SelectContent>
                  {SELF_REPORT_CATEGORY_PRESETS.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {formCopy.categorySuggestions[cat]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <ErrorList
                id={fields.category.errorId}
                errors={fields.category.errors}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.symptom.id}>{t.fieldLabels.symptom}</Label>
              <Input
                {...getInputProps(fields.symptom, { type: "text" })}
                placeholder={t.fieldLabels.symptomPlaceholder}
              />
              <ErrorList
                id={fields.symptom.errorId}
                errors={fields.symptom.errors}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.notes.id}>{t.fieldLabels.notes}</Label>
              <Input
                {...getInputProps(fields.notes, { type: "text" })}
                placeholder={t.fieldLabels.notesPlaceholder}
              />
              <ErrorList
                id={fields.notes.errorId}
                errors={fields.notes.errors}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.severity.id}>
                {t.fieldLabels.severity}
              </Label>
              <Select
                name={fields.severity.name}
                defaultValue={fields.severity.initialValue}
              >
                <SelectTrigger
                  id={fields.severity.id}
                  aria-invalid={!!fields.severity.errors}
                  aria-describedby={
                    fields.severity.errors ? fields.severity.errorId : undefined
                  }
                >
                  <SelectValue
                    placeholder={t.fieldLabels.severityPlaceholder}
                  />
                </SelectTrigger>
                <SelectContent>
                  {SELF_REPORT_SEVERITY_OPTIONS.map((severity) => (
                    <SelectItem key={severity} value={severity}>
                      {formCopy.severityOptions[severity]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <ErrorList
                id={fields.severity.errorId}
                errors={fields.severity.errors}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.recordedAt.id}>
                {t.fieldLabels.recordedAt}
              </Label>
              <Input {...getInputProps(fields.recordedAt, { type: "date" })} />
              <ErrorList
                id={fields.recordedAt.errorId}
                errors={fields.recordedAt.errors}
              />
            </div>
          </div>
          <ResponsiveDialogFooter className="mt-6">
            <ResponsiveDialogClose asChild>
              <Button type="button" variant="outline">
                {t.actions.cancel}
              </Button>
            </ResponsiveDialogClose>
            <LoadingButton
              type="submit"
              buttonText={t.actions.submit}
              loadingText={t.actions.submitting}
              isPending={fetcher.state !== "idle"}
            />
          </ResponsiveDialogFooter>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function SelfReportsSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <Skeleton key={`skeleton-${i}`} className="h-32" />
      ))}
    </div>
  );
}
