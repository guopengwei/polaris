import {
  getFormProps,
  getInputProps,
  type SubmissionResult,
  useForm,
} from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { ActivityIcon, AlertTriangleIcon, PlusIcon } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import {
  Await,
  data,
  useFetcher,
  useLoaderData,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";
import { Sparkline } from "~/components/charts/sparkline";
import { ErrorList, LoadingButton } from "~/components/forms";
import { PageHeader } from "~/components/layout/page-header";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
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
import { PullToRefresh } from "~/components/ui/pull-to-refresh";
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
import { Skeleton } from "~/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import {
  getBiomarkerDescription,
  isTrendableBiomarker,
  normalizeBiomarkerName,
} from "~/lib/clinical/biomarkers";
import {
  assessLabResult,
  isOutsideRangeAssessment,
} from "~/lib/clinical/lab-results";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import { composeLabResultSummary } from "~/lib/patient-insights/biomarker-summary";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import { selectClinicalBiomarkerTrendReadings } from "~/lib/services/patient-dashboard/chronology";
import { formatPatientDateDisplayText } from "~/lib/services/patient-dashboard/types";
import {
  createBiomarkerReading,
  getPatientLabResults,
  type PatientLabResultReading,
} from "~/lib/services/patient-dashboard.server";
import {
  ensureFeatureAccess,
  withAuditLog,
} from "~/lib/services/support-workspace-features.server";
import { createBiomarkerEntrySchema } from "~/lib/validations/patient-insights";

const logger = /* @__PURE__ */ createLogger(
  "dashboard.support.patients.$patientId.biomarkers",
);

const BiomarkerHistoryChart = lazy(async () => {
  const mod = await import("~/components/charts/biomarker-history-chart");
  return { default: mod.BiomarkerHistoryChart };
});

type BiomarkerSubmissionResult = SubmissionResult<string[]>;

type BiomarkerActionResponse = {
  status: "success" | "error";
  message: string;
  submission?: BiomarkerSubmissionResult;
};

type LoaderData = {
  biomarkersPromise: Promise<PatientLabResultReading[]>;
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
    feature: "biomarkers",
    requireManage: false,
  });

  // Log workspace view
  await logWorkspaceView({
    actorId: context.user.id,
    patientId,
    tab: "biomarkers",
  });

  return data<LoaderData>({
    biomarkersPromise: getPatientLabResults(patientId, { limit: 200 }),
    canManage: context.canManage,
  });
}

export async function action({ request, params }: ActionFunctionArgs) {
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
    feature: "biomarkers",
    requireManage: true, // Must have manage permission to create biomarkers
  });

  const [formData, { language }] = await Promise.all([
    request.formData(),
    resolveRequestLanguage(request),
  ]);
  const dictionary = getMergedDictionary(language);
  const biomarkerToasts = dictionary.dashboard.biomarkers.toasts;
  const submission = parseWithZod(formData, {
    schema: createBiomarkerEntrySchema(dictionary, language),
  });

  if (submission.status !== "success") {
    return data<BiomarkerActionResponse>(
      {
        status: "error",
        message: biomarkerToasts.invalid,
        submission: submission.reply(),
      },
      { status: 400 },
    );
  }

  try {
    const entry = submission.value;

    await withAuditLog(
      {
        context,
        action: "create_biomarker",
        resourceType: "biomarker",
        metadata: { biomarker: entry.biomarker },
      },
      async () => {
        if (entry.resultType === "numeric") {
          await createBiomarkerReading({
            patientId,
            biomarker: entry.biomarker,
            resultType: "numeric",
            value: entry.value,
            unit: entry.unit,
            referenceMin: entry.referenceMin,
            referenceMax: entry.referenceMax,
            observedAt: entry.observedAt,
          });
        } else {
          await createBiomarkerReading({
            patientId,
            biomarker: entry.biomarker,
            resultType: "qualitative",
            stringValue: entry.stringValue,
            unit: entry.unit,
            observedAt: entry.observedAt,
          });
        }
      },
    );

    return data<BiomarkerActionResponse>(
      {
        status: "success",
        message: biomarkerToasts.saved,
        submission: submission.reply({ resetForm: true }),
      },
      { status: 200 },
    );
  } catch (error) {
    logger.error("Biomarker entry error", undefined, error);
    return data<BiomarkerActionResponse>(
      {
        status: "error",
        message: biomarkerToasts.saveError,
        submission: submission.reply(),
      },
      { status: 500 },
    );
  }
}

export default function SupportPatientBiomarkersRoute() {
  const { biomarkersPromise, canManage } = useLoaderData<typeof loader>();
  const { supportWorkspace } = useTranslations();
  const t = supportWorkspace.biomarkers;

  return (
    <PullToRefresh>
      <div className="space-y-6">
        <PageHeader
          as="h2"
          size="md"
          title={
            <span className="inline-flex items-center gap-2">
              <ActivityIcon className="size-5" aria-hidden />
              {t.cardTitle}
            </span>
          }
          description={t.cardDescription}
          actions={canManage ? <BiomarkerEntryDialog /> : null}
        />
        <Card>
          <CardContent className="space-y-4">
            {!canManage && (
              <Alert>
                <AlertTitle>{t.viewOnlyTitle}</AlertTitle>
                <AlertDescription>{t.viewOnlyDescription}</AlertDescription>
              </Alert>
            )}
            <Suspense fallback={<BiomarkerSkeleton />}>
              <Await resolve={biomarkersPromise}>
                {(readings: PatientLabResultReading[]) => (
                  <BiomarkersView readings={readings} />
                )}
              </Await>
            </Suspense>
          </CardContent>
        </Card>
        <ScrollToTop />
      </div>
    </PullToRefresh>
  );
}

function BiomarkersView({ readings }: { readings: PatientLabResultReading[] }) {
  const { language } = useI18n();
  const { dashboard, supportWorkspace } = useTranslations();
  const t = supportWorkspace.biomarkers;
  const normalizedReadings = useMemo(
    () =>
      readings.map((reading) => ({
        ...reading,
        biomarker: normalizeBiomarkerName(reading.biomarker),
      })),
    [readings],
  );

  const assistantSummaryCopy = useMemo(
    () => ({
      ...dashboard.biomarkers.assistantSummary,
      dateUnknown: dashboard.biomarkers.dateUnknown,
      uploadedDateDetailTemplate:
        dashboard.biomarkers.uploadedDateDetailTemplate,
    }),
    [
      dashboard.biomarkers.assistantSummary,
      dashboard.biomarkers.dateUnknown,
      dashboard.biomarkers.uploadedDateDetailTemplate,
    ],
  );

  const summary = useMemo(
    () =>
      composeLabResultSummary(normalizedReadings, {
        copy: assistantSummaryCopy,
        language,
      }),
    [assistantSummaryCopy, language, normalizedReadings],
  );

  const meta = useMemo(() => {
    const metrics = t.metrics;
    return [
      {
        label:
          summary.trackedCount === 1
            ? metrics.trackedSingular
            : metrics.trackedPlural,
        value: String(summary.trackedCount),
      },
      {
        label:
          summary.flaggedCount === 1
            ? metrics.flaggedSingular
            : metrics.flaggedPlural,
        value: String(summary.flaggedCount),
      },
    ];
  }, [summary.flaggedCount, summary.trackedCount, t.metrics]);

  if (normalizedReadings.length === 0) {
    return <div className="text-center text-muted-foreground">{t.empty}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {meta.map((item) => (
          <MobileRecord key={item.label}>
            <MobileRecordField label={item.label} value={item.value} />
          </MobileRecord>
        ))}
      </div>

      <div className="space-y-3">
        <h3 className="font-semibold text-lg">{t.recentReadings}</h3>
        <BiomarkerReadingsTable readings={normalizedReadings.slice(0, 20)} />
      </div>

      <div className="space-y-3">
        <h3 className="font-semibold text-lg">{t.trends}</h3>
        <BiomarkerTrendsGrid readings={normalizedReadings} />
      </div>
    </div>
  );
}

function BiomarkerReadingsTable({
  readings,
}: {
  readings: PatientLabResultReading[];
}) {
  const translations = useTranslations();
  const t = translations.supportWorkspace.biomarkers.table;
  const biomarkerDateCopy = translations.dashboard.biomarkers;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  if (readings.length === 0) {
    return <div className="text-muted-foreground">{t.empty}</div>;
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t.headers.biomarker}</TableHead>
            <TableHead>{t.headers.value}</TableHead>
            <TableHead>{t.headers.referenceRange}</TableHead>
            <TableHead>{t.headers.date}</TableHead>
            <TableHead>{t.headers.status}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {readings.map((reading) => {
            const assessment = assessLabResult({
              resultType: reading.resultType,
              value: reading.value,
              referenceMin: reading.referenceMin,
              referenceMax: reading.referenceMax,
              isFlagged: reading.isFlagged,
            });
            const isAbnormal = isOutsideRangeAssessment(assessment);

            return (
              <TableRow key={reading.id}>
                <TableCell className="font-medium">
                  {reading.biomarker}
                </TableCell>
                <TableCell>
                  {reading.value !== null ? reading.value : reading.stringValue}{" "}
                  {reading.unit}
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {reading.referenceMin !== null &&
                  reading.referenceMax !== null
                    ? `${reading.referenceMin}-${reading.referenceMax} ${reading.unit}`
                    : reading.referenceMin !== null
                      ? `≥ ${reading.referenceMin} ${reading.unit}`
                      : reading.referenceMax !== null
                        ? `≤ ${reading.referenceMax} ${reading.unit}`
                        : t.referenceRangeNa}
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {formatPatientDateDisplayText(reading, {
                    storedDate: reading.observedAt,
                    formattedDate: formatRelativeTime(reading.observedAt),
                    unknownLabel: biomarkerDateCopy.dateUnknown,
                    unknownDetail: formatTranslation(
                      biomarkerDateCopy.uploadedDateDetailTemplate,
                      { date: reading.observedAt },
                    ),
                  })}
                </TableCell>
                <TableCell>
                  {isAbnormal ? (
                    <Badge variant="destructive">
                      <AlertTriangleIcon className="me-1 size-3" />
                      {t.status.outOfRange}
                    </Badge>
                  ) : assessment === "within_range" ? (
                    <Badge variant="outline">{t.status.normal}</Badge>
                  ) : assessment === "qualitative" ? (
                    <Badge variant="outline">{t.status.qualitative}</Badge>
                  ) : (
                    <Badge variant="outline">{t.status.notAssessed}</Badge>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

function BiomarkerTrendsGrid({
  readings,
}: {
  readings: PatientLabResultReading[];
}) {
  const { dictionary } = useI18n();
  const trendsCopy = dictionary.supportWorkspace.biomarkers.trendsPanel;
  const historyCopy = dictionary.dashboard.biomarkers.historyDialog;
  const viewLabel = dictionary.common.actions.view;
  const [selectedTrend, setSelectedTrend] = useState<{
    biomarker: string;
    readings: PatientLabResultReading[];
  } | null>(null);

  // Group readings by biomarker
  const grouped = useMemo(() => {
    const map = new Map<string, PatientLabResultReading[]>();
    for (const reading of readings) {
      const key = normalizeBiomarkerName(reading.biomarker);
      const existing = map.get(key) || [];
      existing.push(reading);
      map.set(key, existing);
    }
    return map;
  }, [readings]);

  // Filter to only trendable biomarkers with multiple readings
  const trendable = useMemo(() => {
    const result: Array<{
      biomarker: string;
      readings: PatientLabResultReading[];
    }> = [];
    for (const [biomarker, biomarkerReadings] of grouped.entries()) {
      const trendReadings =
        selectClinicalBiomarkerTrendReadings(biomarkerReadings);
      if (isTrendableBiomarker(biomarker) && trendReadings.length > 1) {
        result.push({
          biomarker,
          readings: trendReadings,
        });
      }
    }
    return result;
  }, [grouped]);

  if (trendable.length === 0) {
    return <div className="text-muted-foreground">{trendsCopy.empty}</div>;
  }

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        {trendable.map(({ biomarker, readings: biomarkerReadings }) => {
          const numericValues = biomarkerReadings
            .map((reading) => reading.value)
            .filter(
              (value): value is number =>
                typeof value === "number" && Number.isFinite(value),
            );
          const trendAriaLabel =
            dictionary.dashboard.biomarkers.card.trendAria.replace(
              "{biomarker}",
              biomarker,
            );
          const historyAriaLabel = historyCopy.titleTemplate.replace(
            "{biomarker}",
            biomarker,
          );

          return (
            <Card key={biomarker}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{biomarker}</CardTitle>
                <CardDescription className="text-xs">
                  {getBiomarkerDescription(biomarker) ||
                    trendsCopy.descriptionFallback}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="h-12">
                  {numericValues.length > 1 ? (
                    <button
                      type="button"
                      className="h-full w-full cursor-pointer transition-opacity hover:opacity-80"
                      onClick={() =>
                        setSelectedTrend({
                          biomarker,
                          readings: biomarkerReadings,
                        })
                      }
                      aria-label={historyAriaLabel}
                    >
                      <Sparkline
                        values={numericValues}
                        ariaLabel={trendAriaLabel}
                      />
                    </button>
                  ) : (
                    <div className="flex h-full items-center justify-center rounded-md bg-muted/20 text-muted-foreground text-xs">
                      {historyCopy.empty}
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setSelectedTrend({
                        biomarker,
                        readings: biomarkerReadings,
                      })
                    }
                    aria-label={historyAriaLabel}
                  >
                    {viewLabel}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <ResponsiveDialog
        open={Boolean(selectedTrend)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTrend(null);
          }
        }}
      >
        <ResponsiveDialogContent className="sm:max-w-3xl">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>
              {selectedTrend
                ? historyCopy.titleTemplate.replace(
                    "{biomarker}",
                    selectedTrend.biomarker,
                  )
                : null}
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              {selectedTrend
                ? historyCopy.descriptionTemplate.replace(
                    "{count}",
                    String(selectedTrend.readings.length),
                  )
                : null}
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <div className="py-6">
            {selectedTrend ? (
              <Suspense fallback={<Skeleton className="h-[300px] w-full" />}>
                <BiomarkerHistoryChart data={selectedTrend.readings} />
              </Suspense>
            ) : (
              <div className="flex h-[300px] items-center justify-center text-muted-foreground text-sm">
                {historyCopy.empty}
              </div>
            )}
          </div>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild>
              <Button type="button" variant="outline">
                {historyCopy.close}
              </Button>
            </ResponsiveDialogClose>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </>
  );
}

function BiomarkerEntryDialog() {
  const [open, setOpen] = useState(false);
  const fetcher = useFetcher<BiomarkerActionResponse>();
  const revalidator = useRevalidator();
  const { dictionary, language } = useI18n();
  const { dashboard } = dictionary;
  const dialogCopy = dashboard.biomarkers.dialog;
  const toasts = dashboard.biomarkers.toasts;
  const biomarkerEntrySchema = useMemo(
    () => createBiomarkerEntrySchema(dictionary, language),
    [dictionary, language],
  );

  const [form, fields] = useForm({
    constraint: getZodConstraint(biomarkerEntrySchema),
    lastResult: fetcher.data?.submission as SubmissionResult,
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: biomarkerEntrySchema });
    },
    shouldValidate: "onBlur",
    shouldRevalidate: "onInput",
  });

  const lastDataRef = useRef(fetcher.data);

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) {
      return;
    }

    if (fetcher.data === lastDataRef.current) {
      return;
    }
    lastDataRef.current = fetcher.data;

    if (fetcher.data.status === "success") {
      toast.success(fetcher.data.message || toasts.saved);
      setOpen(false);
      revalidator.revalidate();
    } else if (fetcher.data.status === "error") {
      toast.error(fetcher.data.message || toasts.saveError);
    }
  }, [
    fetcher.state,
    fetcher.data,
    revalidator,
    toasts.saved,
    toasts.saveError,
  ]);

  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger asChild>
        <Button>
          <PlusIcon className="me-2 size-4" />
          {dialogCopy.trigger}
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{dialogCopy.title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {dialogCopy.description}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <fetcher.Form method="post" {...getFormProps(form)}>
          <input type="hidden" name="intent" value="biomarker:create" />
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={fields.biomarker.id}>
                {dialogCopy.form.biomarkerLabel}
              </Label>
              <Input
                {...getInputProps(fields.biomarker, { type: "text" })}
                placeholder={dialogCopy.form.biomarkerPlaceholder}
              />
              <ErrorList
                id={fields.biomarker.errorId}
                errors={fields.biomarker.errors}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor={fields.value.id}>
                  {dialogCopy.form.valueLabel}
                </Label>
                <Input
                  {...getInputProps(fields.value, { type: "text" })}
                  inputMode="decimal"
                  placeholder={dialogCopy.form.optionalPlaceholder}
                />
                <ErrorList
                  id={fields.value.errorId}
                  errors={fields.value.errors}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={fields.unit.id}>
                  {dialogCopy.form.unitLabel}
                </Label>
                <Input
                  {...getInputProps(fields.unit, { type: "text" })}
                  placeholder={dialogCopy.form.unitPlaceholder}
                />
                <ErrorList
                  id={fields.unit.errorId}
                  errors={fields.unit.errors}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor={fields.referenceMin.id}>
                  {dialogCopy.form.refMinLabel}
                </Label>
                <Input
                  {...getInputProps(fields.referenceMin, { type: "text" })}
                  inputMode="decimal"
                  placeholder={dialogCopy.form.optionalPlaceholder}
                />
                <ErrorList
                  id={fields.referenceMin.errorId}
                  errors={fields.referenceMin.errors}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={fields.referenceMax.id}>
                  {dialogCopy.form.refMaxLabel}
                </Label>
                <Input
                  {...getInputProps(fields.referenceMax, { type: "text" })}
                  inputMode="decimal"
                  placeholder={dialogCopy.form.optionalPlaceholder}
                />
                <ErrorList
                  id={fields.referenceMax.errorId}
                  errors={fields.referenceMax.errors}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.observedAt.id}>
                {dialogCopy.form.observedLabel}
              </Label>
              <Input {...getInputProps(fields.observedAt, { type: "date" })} />
              <ErrorList
                id={fields.observedAt.errorId}
                errors={fields.observedAt.errors}
              />
            </div>
          </div>
          <ResponsiveDialogFooter className="mt-6">
            <ResponsiveDialogClose asChild>
              <Button type="button" variant="outline">
                {dialogCopy.form.cancel}
              </Button>
            </ResponsiveDialogClose>
            <LoadingButton
              type="submit"
              buttonText={dialogCopy.form.saveButton}
              loadingText={dialogCopy.form.saving}
              isPending={fetcher.state !== "idle"}
            />
          </ResponsiveDialogFooter>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function BiomarkerSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={`skeleton-${i}`} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-64" />
    </div>
  );
}
