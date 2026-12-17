import { parseWithZod } from "@conform-to/zod/v3";
import { ActivityIcon, AlertTriangleIcon } from "lucide-react";
import { Fragment, lazy, Suspense, useMemo, useState } from "react";
import { Await, data, href, redirect, useRouteLoaderData } from "react-router";
import { Sparkline } from "~/components/charts/sparkline";
import { DateConfidenceBadge } from "~/components/documents/inline-document-date";
import { PageHeader } from "~/components/layout/page-header";
import { AssistantSummaryCard } from "~/components/patient/assistant-summary-card";
import {
  type BiomarkerActionResponse,
  BiomarkerEntryDialog,
} from "~/components/patient/biomarker-entry-dialog";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { MobileRecord, MobileRecordField } from "~/components/ui/data-table";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "~/components/ui/hover-card";
import { MobilePageSummary } from "~/components/ui/mobile-page-summary";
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
import {
  getBiomarkerDescription,
  normalizeBiomarkerName,
} from "~/lib/clinical/biomarkers";
import { interpretQualitativeResult } from "~/lib/clinical/lab-results";
import { isPatientRole } from "~/lib/constants/roles";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguage } from "~/lib/i18n/effective-language.server";
import { formatTranslation } from "~/lib/i18n/format";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { createLogger } from "~/lib/observability/logger";
import {
  discordantLabDays,
  formatLabReadingValue,
  groupBiomarkerSeries,
  isAbnormalReading,
  labReadingAssessment,
  latestLabReadings,
  numericTrend,
  seriesLabel,
} from "~/lib/patient-insights/biomarker-series";
import { composeLabResultSummary } from "~/lib/patient-insights/biomarker-summary";
import { formatBiomarkerDate } from "~/lib/patient-insights/date-format";
import { getLabHistoryCopy } from "~/lib/patient-insights/lab-history-copy";
import { isLowConfidenceUploadDate } from "~/lib/services/patient-dashboard/types";
import {
  createBiomarkerReading,
  getPatientLabResults,
  type PatientLabResultReading,
} from "~/lib/services/patient-dashboard.server";
import { createBiomarkerEntrySchema } from "~/lib/validations/patient-insights";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/biomarkers";

const logger = /* @__PURE__ */ createLogger("dashboard.biomarkers");

const BiomarkerHistoryChart = lazy(async () => {
  const mod = await import("~/components/charts/biomarker-history-chart");
  return { default: mod.BiomarkerHistoryChart };
});

function useBiomarkerTranslations() {
  const translations = useTranslations().dashboard.biomarkers;
  if (!translations) {
    throw new Error("Missing dashboard.biomarkers translations");
  }
  return translations;
}

type DashboardLayoutLoaderData = {
  assistant: {
    active: boolean;
    lastSessionAt: string | null;
    promptsThisWeek: number;
    responsesThisWeek: number;
  } | null;
};

export const meta: Route.MetaFunction = ({ data, matches }) => {
  const fallbackTitle =
    getMetaDictionary(matches)?.dashboard?.biomarkers?.metaTitle;
  return pageTitle(data?.metaTitle ?? fallbackTitle);
};

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.biomarkers.breadcrumb"),
    to: href("/dashboard/biomarkers"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }
  const language = await resolveEffectiveAiLanguage({ request, user });
  return data({
    biomarkersPromise: getPatientLabResults(user.id, { limit: 200 }),
    metaTitle: getMergedDictionary(language).dashboard.biomarkers.metaTitle,
  });
}

export async function action({ request, context: _context }: Route.ActionArgs) {
  const { user } = await requireUser(request);

  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }

  const language = await resolveEffectiveAiLanguage({ request, user });
  const dictionary = getMergedDictionary(language);
  const formData = await request.formData();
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
        message: "",
        submission: submission.reply(),
      },
      { status: 400 },
    );
  }

  try {
    const entry = submission.value;

    if (entry.resultType === "numeric") {
      await createBiomarkerReading({
        patientId: user.id,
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
        patientId: user.id,
        biomarker: entry.biomarker,
        resultType: "qualitative",
        stringValue: entry.stringValue,
        unit: entry.unit,
        observedAt: entry.observedAt,
      });
    }

    return data<BiomarkerActionResponse>(
      {
        status: "success",
        message: "",
        submission: submission.reply({ resetForm: true }),
      },
      { status: 200 },
    );
  } catch (error) {
    logger.error("Biomarker entry error", undefined, error);
    return data<BiomarkerActionResponse>(
      {
        status: "error",
        message: "",
        submission: submission.reply(),
      },
      { status: 500 },
    );
  }
}

export default function BiomarkersRoute({
  loaderData: { biomarkersPromise },
}: Route.ComponentProps) {
  const t = useBiomarkerTranslations();
  return (
    <PullToRefresh>
      <div className="space-y-6">
        <MobilePageSummary
          summary={t.mobileSummary.text}
          nextStepLabel={t.mobileSummary.nextStep}
          nextStepOnClick={() => {
            // Trigger the dialog
            const trigger = document.querySelector(
              "[data-biomarker-trigger]",
            ) as HTMLButtonElement;
            trigger?.click();
          }}
        />
        <PageHeader
          size="lg"
          title={
            <span className="inline-flex items-center gap-2">
              <ActivityIcon className="size-5" aria-hidden />
              {t.pageTitle}
            </span>
          }
          description={t.pageDescription}
          actions={<BiomarkerEntryDialog />}
        />
        <Card>
          <CardContent>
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
  const td = useTranslations().dashboard;
  const layoutData =
    useRouteLoaderData<DashboardLayoutLoaderData>("routes/dashboard/layout") ??
    null;
  const assistant = layoutData?.assistant ?? null;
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
      ...td.biomarkers.assistantSummary,
      dateUnknown: td.biomarkers.dateUnknown,
      uploadedDateDetailTemplate: td.biomarkers.uploadedDateDetailTemplate,
    }),
    [
      td.biomarkers.assistantSummary,
      td.biomarkers.dateUnknown,
      td.biomarkers.uploadedDateDetailTemplate,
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
    const items: Array<{ label: string; value: string }> = [
      {
        label:
          summary.trackedCount === 1
            ? td.overview.trackedBiomarker
            : td.overview.trackedBiomarkers,
        value: String(summary.trackedCount),
      },
      {
        label:
          summary.flaggedCount === 1
            ? td.overview.flaggedValue
            : td.overview.flaggedValues,
        value: String(summary.flaggedCount),
      },
    ];
    if (assistant) {
      items.push({
        label: `${td.assistant.stats.responses} ${td.assistant.stats.thisWeek}`,
        value: String(assistant.responsesThisWeek ?? 0),
      });
    }
    return items;
  }, [
    assistant,
    summary.flaggedCount,
    summary.trackedCount,
    td.assistant?.stats?.responses,
    td.assistant?.stats?.thisWeek,
    td.overview.flaggedValue,
    td.overview.flaggedValues,
    td.overview.trackedBiomarker,
    td.overview.trackedBiomarkers,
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
      <BiomarkersTable readings={normalizedReadings} />
    </div>
  );
}

export function BiomarkersTable({
  readings,
}: {
  readings: PatientLabResultReading[];
}) {
  const t = useBiomarkerTranslations();
  const [showFlaggedOnly, setShowFlaggedOnly] = useState(false);
  const [selectedBiomarker, setSelectedBiomarker] = useState<string | null>(
    null,
  );
  const grouped = useMemo(() => groupBiomarkerSeries(readings), [readings]);
  const categories = useMemo(
    () => buildBiomarkerCategories(grouped, t.categories),
    [grouped, t.categories],
  );
  const filteredCategories = useMemo(() => {
    return categories
      .map((category) => {
        if (!showFlaggedOnly) {
          return category;
        }
        const biomarkers = category.biomarkers.filter((key) =>
          grouped[key]?.some(isAbnormalReading),
        );
        return { ...category, biomarkers };
      })
      .filter((category) => category.biomarkers.length > 0);
  }, [categories, grouped, showFlaggedOnly]);
  const visibleBiomarkerCount = useMemo(
    () =>
      filteredCategories.reduce(
        (total, category) => total + category.biomarkers.length,
        0,
      ),
    [filteredCategories],
  );

  // Simple filter operation - no need for useMemo
  const flaggedCount = readings.filter(isAbnormalReading).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-muted-foreground text-sm">
          <div>
            {t.header.showingTemplate
              .replace("{results}", String(visibleBiomarkerCount))
              .replace("{readings}", String(readings.length))
              .replace("{flagged}", String(flaggedCount))}
          </div>
          {visibleBiomarkerCount > 0 ? (
            <div className="mt-1 text-muted-foreground/80 text-xs">
              {t.statusLegend}
            </div>
          ) : null}
        </div>
        <Button
          variant={showFlaggedOnly ? "default" : "outline"}
          size="sm"
          onClick={() => setShowFlaggedOnly((current) => !current)}
          className="min-h-9"
        >
          <AlertTriangleIcon className="me-2 size-4" aria-hidden />
          <span className="hidden sm:inline">
            {showFlaggedOnly ? t.header.toggleAll : t.header.toggleFlaggedOnly}
          </span>
          <span className="sm:hidden">
            {showFlaggedOnly ? t.header.toggleAll : t.header.toggleFlaggedOnly}
          </span>
        </Button>
      </div>

      {visibleBiomarkerCount === 0 ? (
        <p className="rounded-lg border border-border/70 border-dashed bg-muted/30 p-6 text-center text-muted-foreground text-sm">
          {t.empty}
        </p>
      ) : (
        <>
          {/* Mobile: Card layout */}
          <div className="space-y-4 md:hidden">
            {filteredCategories.map((category) => (
              <div key={category.key} className="space-y-3">
                <div>
                  <p className="font-semibold text-sm">{category.title}</p>
                  <p className="text-muted-foreground text-xs">
                    {category.description}
                  </p>
                </div>
                <div className="space-y-3">
                  {category.biomarkers.map((key) => {
                    const history = (grouped[key] ?? []).slice();
                    if (!history[0]) {
                      return null;
                    }
                    return (
                      <BiomarkerCardView
                        key={key}
                        biomarker={history[0].biomarker}
                        history={history}
                        onSelect={() => setSelectedBiomarker(key)}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          {/* Desktop: Table layout */}
          <Table className="hidden md:table [&_td]:whitespace-normal [&_td]:break-words [&_th]:whitespace-normal [&_th]:break-words">
            <TableHeader>
              <TableRow>
                <TableHead>{t.table.test}</TableHead>
                <TableHead className="w-[12rem]">{t.table.trend}</TableHead>
                <TableHead className="text-right">
                  {t.dialog.form.valueLabel}
                </TableHead>
                <TableHead className="text-right">
                  {t.table.referenceRange}
                </TableHead>
                <TableHead>{t.table.date}</TableHead>
                <TableHead>{t.table.status}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCategories.map((category) => (
                <Fragment key={category.key}>
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="bg-muted/50 font-semibold text-foreground text-sm"
                    >
                      <div className="flex flex-col gap-1">
                        <span>{category.title}</span>
                        <span className="font-normal text-muted-foreground text-xs">
                          {category.description}
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                  {category.biomarkers.map((key) => {
                    const history = (grouped[key] ?? []).slice();
                    if (!history[0]) {
                      return null;
                    }
                    return (
                      <BiomarkerRow
                        key={key}
                        biomarker={history[0].biomarker}
                        history={history}
                        onSelect={() => setSelectedBiomarker(key)}
                      />
                    );
                  })}
                </Fragment>
              ))}
            </TableBody>
          </Table>

          <BiomarkerHistoryDialog
            open={!!selectedBiomarker}
            onOpenChange={(open) => !open && setSelectedBiomarker(null)}
            history={
              selectedBiomarker ? (grouped[selectedBiomarker] ?? []) : []
            }
          />
        </>
      )}
    </div>
  );
}

type BiomarkerSeriesProps = {
  biomarker: string;
  history: PatientLabResultReading[];
  onSelect: () => void;
};

function LabSeriesHeading({
  biomarker,
  history,
  onSelect,
}: BiomarkerSeriesProps) {
  const t = useBiomarkerTranslations();
  const { language } = useI18n();
  const copy = getLabHistoryCopy(language);
  const description = getBiomarkerDescription(biomarker);
  const latest = latestLabReadings(history);
  const reading = latest[0];
  if (!reading) return null;
  const reasons = [...new Set(latest.flatMap((item) => item.relevanceReasons))];
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <span className="font-semibold">{biomarker}</span>
        {description && (
          <HoverCard>
            <HoverCardTrigger asChild>
              <button
                type="button"
                className="inline-flex size-11 items-center justify-center rounded-full border border-muted-foreground/30 text-muted-foreground text-xs transition-colors hover:border-primary hover:text-link md:size-5"
                aria-label={t.card.viewDescriptionAria.replace(
                  "{biomarker}",
                  biomarker,
                )}
              >
                ?
              </button>
            </HoverCardTrigger>
            <HoverCardContent className="w-80 max-w-[90vw] text-sm">
              <p>{description}</p>
            </HoverCardContent>
          </HoverCard>
        )}
      </div>
      {reading.sourcePanel && (
        <p className="text-muted-foreground text-xs">{reading.sourcePanel}</p>
      )}
      <div className="flex flex-wrap items-center gap-1">
        <Badge variant="secondary">
          {formatLabResultCategory(reading.category)}
        </Badge>
        {reasons
          .filter(
            (reason) =>
              reason !== "source_flagged" &&
              !(
                reason === "outside_range" &&
                reading.resultType === "qualitative"
              ),
          )
          .map((reason) => (
            <Badge key={reason} variant="outline">
              {formatLabResultReason(reason)}
            </Badge>
          ))}
        {history.some(isAbnormalReading) && !latest.some(isAbnormalReading) && (
          <Badge variant="destructive">{copy.flaggedInHistory}</Badge>
        )}
      </div>
      {discordantLabDays(history).size > 0 && (
        <p className="text-muted-foreground text-xs">{copy.discordance}</p>
      )}
      <Button
        type="button"
        variant="link"
        size="sm"
        onClick={onSelect}
        className="w-fit px-0"
      >
        {copy.history}
        <span className="sr-only">: {seriesLabel(reading)}</span>
      </Button>
    </div>
  );
}

function LabReadingDate({ reading }: { reading: PatientLabResultReading }) {
  const { language } = useI18n();
  const t = useBiomarkerTranslations();
  if (
    isLowConfidenceUploadDate(reading) ||
    !/^\d{4}-\d{2}-\d{2}$/u.test(reading.observedAt)
  ) {
    return (
      <DateConfidenceBadge
        label={t.dateUnknown}
        detail={
          isLowConfidenceUploadDate(reading)
            ? formatTranslation(t.uploadedDateDetailTemplate, {
                date: reading.observedAt,
              })
            : t.dateUnknown
        }
      />
    );
  }
  return <>{formatBiomarkerDate(reading.observedAt, { language })}</>;
}

function LabReadingStatus({ reading }: { reading: PatientLabResultReading }) {
  const t = useBiomarkerTranslations();
  const { language } = useI18n();
  const status = resolveThresholdStatus(reading, t.status);
  const inferredPositive =
    reading.resultType === "qualitative" &&
    interpretQualitativeResult(reading.stringValue) === "positive";
  return (
    <div className="flex flex-col items-start gap-1">
      <Badge variant={status.variant}>
        {inferredPositive ? getLabHistoryCopy(language).positive : status.label}
      </Badge>
      {status.helper && !inferredPositive && (
        <span className="text-muted-foreground text-xs">{status.helper}</span>
      )}
    </div>
  );
}

function SeriesSparkline({
  history,
  onSelect,
}: Pick<BiomarkerSeriesProps, "history" | "onSelect">) {
  const t = useBiomarkerTranslations();
  const trend = numericTrend(history);
  const first = trend[0];
  if (!first || trend.length < 2) return null;
  return (
    <button
      type="button"
      className="h-10 w-full cursor-pointer transition-opacity hover:opacity-80"
      onClick={onSelect}
    >
      <Sparkline
        values={trend.map((reading) => reading.value)}
        ariaLabel={t.card.trendAria.replace("{biomarker}", seriesLabel(first))}
      />
    </button>
  );
}

function BiomarkerCardView(props: BiomarkerSeriesProps) {
  const t = useBiomarkerTranslations();
  return (
    <MobileRecord>
      <LabSeriesHeading {...props} />
      <SeriesSparkline {...props} />
      {latestLabReadings(props.history).map((reading) => (
        <div key={reading.id} className="mt-2 space-y-1 border-t pt-2">
          <MobileRecordField
            label={t.dialog.form.valueLabel}
            value={<strong>{formatLabReadingValue(reading)}</strong>}
          />
          <MobileRecordField
            label={t.card.referenceRange}
            value={renderRange(
              reading.referenceMin,
              reading.referenceMax,
              t.status.noRange,
            )}
          />
          <MobileRecordField
            label={t.card.date}
            value={<LabReadingDate reading={reading} />}
          />
          <MobileRecordField
            label={t.card.status}
            value={<LabReadingStatus reading={reading} />}
          />
        </div>
      ))}
    </MobileRecord>
  );
}

function BiomarkerRow(props: BiomarkerSeriesProps) {
  const t = useBiomarkerTranslations();
  const latest = latestLabReadings(props.history);
  return (
    <>
      {latest.map((reading, index) => (
        <TableRow key={reading.id}>
          {index === 0 && (
            <>
              <TableCell rowSpan={latest.length}>
                <LabSeriesHeading {...props} />
              </TableCell>
              <TableCell rowSpan={latest.length}>
                <SeriesSparkline {...props} />
              </TableCell>
            </>
          )}
          <TableCell className="text-right text-sm">
            {formatLabReadingValue(reading)}
          </TableCell>
          <TableCell className="text-right text-muted-foreground text-xs">
            {renderRange(
              reading.referenceMin,
              reading.referenceMax,
              t.status.noRange,
            )}
          </TableCell>
          <TableCell className="text-muted-foreground text-xs">
            <LabReadingDate reading={reading} />
          </TableCell>
          <TableCell className="text-xs">
            <LabReadingStatus reading={reading} />
          </TableCell>
        </TableRow>
      ))}
    </>
  );
}

type LabResultSectionKey =
  | "needsAttention"
  | "cancerBiomarkers"
  | "treatmentMonitoring"
  | "otherRelevant";

type LabResultSectionGroup = {
  key: LabResultSectionKey;
  title: string;
  description: string;
  biomarkers: string[];
};

type LabResultSectionCopy = Record<
  LabResultSectionKey,
  { title: string; description: string }
>;

function buildBiomarkerCategories(
  grouped: Record<string, PatientLabResultReading[]>,
  categories: LabResultSectionCopy,
): LabResultSectionGroup[] {
  const buckets: Record<LabResultSectionKey, string[]> = {
    needsAttention: [],
    cancerBiomarkers: [],
    treatmentMonitoring: [],
    otherRelevant: [],
  };

  for (const [name, history] of Object.entries(grouped)) {
    if (!history || history.length === 0) continue;
    const representative = latestLabReadings(history)[0];
    if (!representative) continue;
    const section = history.some(isAbnormalReading)
      ? "needsAttention"
      : categorizeLabResultSection(representative);
    buckets[section].push(name);
  }

  return (Object.keys(buckets) as LabResultSectionKey[])
    .map((key) => ({
      key,
      title: categories[key].title,
      description: categories[key].description,
      biomarkers: buckets[key].sort((a, b) => a.localeCompare(b)),
    }))
    .filter((category) => category.biomarkers.length > 0);
}

function categorizeLabResultSection(
  reading: PatientLabResultReading,
): LabResultSectionKey {
  if (
    isAbnormalReading(reading) ||
    reading.relevanceReasons.includes("outside_range")
  ) {
    return "needsAttention";
  }
  if (reading.category === "cancer_biomarker") {
    return "cancerBiomarkers";
  }
  if (reading.relevanceReasons.includes("cancer_care_monitoring")) {
    return "treatmentMonitoring";
  }
  return "otherRelevant";
}

function renderRange(
  min: number | null,
  max: number | null,
  noRangeLabel: string,
) {
  if (min == null && max == null) return noRangeLabel;
  if (min != null && max != null) return `${min} – ${max}`;
  if (min != null) return `≥ ${min}`;
  return `≤ ${max}`;
}

function formatLabResultCategory(
  category: PatientLabResultReading["category"],
) {
  switch (category) {
    case "cancer_biomarker":
      return "Cancer biomarker";
    case "blood_counts":
      return "Blood count";
    case "kidney_electrolytes":
      return "Kidney/electrolytes";
    case "liver_nutrition":
      return "Liver/nutrition";
    case "metabolic_endocrine":
      return "Metabolic/endocrine";
    case "inflammation_coagulation":
      return "Inflammation/coagulation";
    case "other_relevant":
      return "Other relevant";
  }
}

function formatLabResultReason(
  reason: PatientLabResultReading["relevanceReasons"][number],
) {
  switch (reason) {
    case "outside_range":
      return "Outside range";
    case "source_flagged":
      return "";
    case "oncology_relevant":
      return "Oncology relevant";
    case "cancer_care_monitoring":
      return "Care monitoring";
  }
}

type ThresholdStatus = {
  label: string;
  variant: "default" | "destructive" | "outline" | "secondary";
  helper?: string;
};

type BiomarkerStatusText = {
  noRange: string;
  noRangeHelper: string;
  above: string;
  aboveHelper: string;
  below: string;
  belowHelper: string;
  within: string;
  withinHelper: string;
  qualitative: string;
  qualitativeHelper: string;
  notAssessed: string;
  notAssessedHelper: string;
  flagged: string;
  flaggedHelper: string;
};

function resolveThresholdStatus(
  reading: PatientLabResultReading,
  copy: BiomarkerStatusText,
): ThresholdStatus {
  const assessment = labReadingAssessment(reading);
  const { referenceMin: min, referenceMax: max } = reading;

  switch (assessment) {
    case "qualitative":
      return {
        label: copy.qualitative,
        variant: "outline",
        helper: copy.qualitativeHelper,
      };
    case "not_assessed":
      return {
        label: copy.notAssessed,
        variant: "outline",
        helper: copy.notAssessedHelper,
      };
    case "flagged":
      return {
        label: copy.flagged,
        variant: "destructive",
        helper: copy.flaggedHelper,
      };
    case "above_range":
      return {
        label: copy.above,
        variant: "destructive",
        helper: copy.aboveHelper.replace("{max}", String(max)),
      };
    case "below_range":
      return {
        label: copy.below,
        variant: "destructive",
        helper: copy.belowHelper.replace("{min}", String(min)),
      };
    case "within_range":
      return {
        label: copy.within,
        variant: "default",
        helper: copy.withinHelper,
      };
  }
}

function BiomarkerSkeleton() {
  const placeholders = Array.from({ length: 4 }, (_, index) => index);
  return (
    <div className="space-y-3">
      {placeholders.map((key) => (
        <div
          key={key}
          className="grid gap-4 rounded-lg border border-border/60 bg-muted/20 p-4 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"
        >
          <div className="space-y-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-full" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-8 w-full sm:col-span-2" />
          </div>
        </div>
      ))}
    </div>
  );
}

function BiomarkerHistoryDialog({
  open,
  onOpenChange,
  history,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  history: PatientLabResultReading[];
}) {
  const t = useBiomarkerTranslations();
  const historyCopy = t.historyDialog;
  const { language } = useI18n();
  const copy = getLabHistoryCopy(language);
  const trend = numericTrend(history);
  const first = history[0];
  const biomarker = first ? seriesLabel(first) : "";
  const listed = [...history].sort(
    (left, right) =>
      Number(isLowConfidenceUploadDate(left)) -
        Number(isLowConfidenceUploadDate(right)) ||
      right.observedAt.localeCompare(left.observedAt),
  );

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {historyCopy.titleTemplate.replace("{biomarker}", biomarker)}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {t.card.readingsCount.replace("{count}", String(listed.length))}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        {discordantLabDays(history).size > 0 && (
          <p className="text-muted-foreground text-sm">{copy.discordance}</p>
        )}
        {trend.length > 1 && (
          <Suspense fallback={<Skeleton className="h-[300px] w-full" />}>
            <BiomarkerHistoryChart data={trend} />
          </Suspense>
        )}
        {listed.length ? (
          <ul className="divide-y">
            {listed.map((reading) => (
              <li
                key={reading.id}
                className="flex flex-wrap items-start justify-between gap-3 py-2"
              >
                <div>
                  <div className="text-muted-foreground text-xs">
                    <LabReadingDate reading={reading} />
                  </div>
                  <strong className="text-sm">
                    {formatLabReadingValue(reading)}
                  </strong>
                  {reading.clinicalNote && (
                    <p className="text-muted-foreground text-xs">
                      {reading.clinicalNote}
                    </p>
                  )}
                </div>
                <div>
                  <LabReadingStatus reading={reading} />
                  {reading.resultType === "numeric" && (
                    <span className="text-muted-foreground text-xs">
                      {t.card.referenceRange}:{" "}
                      {renderRange(
                        reading.referenceMin,
                        reading.referenceMax,
                        t.status.noRange,
                      )}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p>{historyCopy.empty}</p>
        )}
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{historyCopy.close}</Button>
          </ResponsiveDialogClose>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
