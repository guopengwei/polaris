import { parseWithZod } from "@conform-to/zod/v3";
import { ActivityIcon, AlertTriangleIcon } from "lucide-react";
import { lazy, Suspense, useMemo, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { Await, data, useLoaderData } from "react-router";
import { Sparkline } from "~/components/charts/sparkline";
import { PageHeader } from "~/components/layout/page-header";
import {
  type BiomarkerActionResponse,
  BiomarkerEntryDialog,
} from "~/components/patient/biomarker-entry-dialog";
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
import { PullToRefresh } from "~/components/ui/pull-to-refresh";
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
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
import {
  groupBiomarkerSeries,
  isNumericReading,
  numericTrend,
  seriesLabel,
} from "~/lib/patient-insights/biomarker-series";
import { composeLabResultSummary } from "~/lib/patient-insights/biomarker-summary";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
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
    schema: createBiomarkerEntrySchema(
      dictionary,
      language,
      formData.get("inputLanguage"),
    ),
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
                  {isNumericReading(reading)
                    ? reading.value
                    : (reading.stringValue ?? "–")}{" "}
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
  const [selectedKey, setSelectedTrend] = useState<string | null>(null);
  const trendable = useMemo(() => {
    return Object.entries(groupBiomarkerSeries(readings)).flatMap(
      ([key, history]) => {
        const series = numericTrend(history);
        const first = series[0];
        if (
          !first ||
          series.length < 2 ||
          !isTrendableBiomarker(first.biomarker)
        )
          return [];
        return [
          {
            key,
            biomarker: seriesLabel(first),
            name: first.biomarker,
            readings: series,
          },
        ];
      },
    );
  }, [readings]);
  const selectedTrend = trendable.find((item) => item.key === selectedKey);
  if (trendable.length === 0) {
    return <div className="text-muted-foreground">{trendsCopy.empty}</div>;
  }

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        {trendable.map(
          ({ key, biomarker, name, readings: biomarkerReadings }) => {
            const numericValues = biomarkerReadings.map(
              (reading) => reading.value,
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
              <Card key={key}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{biomarker}</CardTitle>
                  <CardDescription className="text-xs">
                    {getBiomarkerDescription(name) ||
                      trendsCopy.descriptionFallback}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="h-12">
                    {numericValues.length > 1 ? (
                      <button
                        type="button"
                        className="h-full w-full cursor-pointer transition-opacity hover:opacity-80"
                        onClick={() => setSelectedTrend(key)}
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
                      onClick={() => setSelectedTrend(key)}
                      aria-label={historyAriaLabel}
                    >
                      {viewLabel}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          },
        )}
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
