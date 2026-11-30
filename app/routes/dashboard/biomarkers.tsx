import {
  getFormProps,
  getInputProps,
  type SubmissionResult,
  useForm,
} from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { ActivityIcon, AlertTriangleIcon, PlusIcon } from "lucide-react";
import { Fragment, lazy, Suspense, useEffect, useMemo, useState } from "react";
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
import { Sparkline } from "~/components/charts/sparkline";
import { DateConfidenceBadge } from "~/components/documents/inline-document-date";
import { ErrorList, LoadingButton } from "~/components/forms";
import { PageHeader } from "~/components/layout/page-header";
import { AssistantSummaryCard } from "~/components/patient/assistant-summary-card";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { MobileRecord, MobileRecordField } from "~/components/ui/data-table";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "~/components/ui/hover-card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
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
  normalizeBiomarkerName,
} from "~/lib/clinical/biomarkers";
import {
  assessLabResult,
  isOutsideRangeAssessment,
} from "~/lib/clinical/lab-results";
import { isPatientRole } from "~/lib/constants/roles";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguage } from "~/lib/i18n/effective-language.server";
import { formatTranslation } from "~/lib/i18n/format";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { createLogger } from "~/lib/observability/logger";
import { composeLabResultSummary } from "~/lib/patient-insights/biomarker-summary";
import {
  selectClinicalBiomarkerTrendReadings,
  selectLatestClinicalBiomarkerReading,
} from "~/lib/services/patient-dashboard/chronology";
import {
  createBiomarkerReading,
  getPatientLabResults,
  type PatientLabResultReading,
} from "~/lib/services/patient-dashboard.server";
import {
  type BiomarkerEntryInput,
  type BiomarkerEntrySubmission,
  createBiomarkerEntrySchema,
} from "~/lib/validations/patient-insights";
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

type BiomarkerSubmissionResult = SubmissionResult<string[]>;

type BiomarkerActionResponse = {
  status: "success" | "error";
  message: string;
  submission?: BiomarkerSubmissionResult;
};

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
    schema: createBiomarkerEntrySchema(dictionary, language),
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
  const localeTag = getIntlLocaleTag(language);
  const td = useTranslations().dashboard;
  const layoutData =
    useRouteLoaderData<DashboardLayoutLoaderData>("routes/dashboard/layout") ??
    null;
  const assistant = layoutData?.assistant ?? null;
  const formatRelativeTime = useRelativeTimeFormatter();
  const dateFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(localeTag, { dateStyle: "medium" });
    } catch {
      return new Intl.DateTimeFormat(getIntlLocaleTag(undefined), {
        dateStyle: "medium",
      });
    }
  }, [localeTag]);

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
      <BiomarkersTable
        readings={normalizedReadings}
        dateFormatter={dateFormatter}
        formatRelativeTime={formatRelativeTime}
      />
    </div>
  );
}

function BiomarkersTable({
  readings,
  dateFormatter,
  formatRelativeTime,
}: {
  readings: PatientLabResultReading[];
  dateFormatter: Intl.DateTimeFormat;
  formatRelativeTime: (isoString: string) => string;
}) {
  const t = useBiomarkerTranslations();
  const [showFlaggedOnly, setShowFlaggedOnly] = useState(false);
  const [selectedBiomarker, setSelectedBiomarker] = useState<string | null>(
    null,
  );
  const grouped = useMemo(() => groupByBiomarker(readings), [readings]);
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
                    if (history.length === 0) {
                      return null;
                    }
                    return (
                      <BiomarkerCardView
                        key={key}
                        biomarker={key}
                        history={history}
                        dateFormatter={dateFormatter}
                        formatRelativeTime={formatRelativeTime}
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
                  {t.table.latestValue}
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
                    if (history.length === 0) {
                      return null;
                    }
                    return (
                      <BiomarkerRow
                        key={key}
                        biomarker={key}
                        history={history}
                        dateFormatter={dateFormatter}
                        formatRelativeTime={formatRelativeTime}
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
            biomarker={selectedBiomarker ?? ""}
            history={
              selectedBiomarker ? (grouped[selectedBiomarker] ?? []) : []
            }
          />
        </>
      )}
    </div>
  );
}

function BiomarkerCardView({
  biomarker,
  history,
  dateFormatter,
  formatRelativeTime,
  onSelect,
}: {
  biomarker: string;
  history: PatientLabResultReading[];
  dateFormatter: Intl.DateTimeFormat;
  formatRelativeTime: (isoString: string) => string;
  onSelect: () => void;
}) {
  const t = useBiomarkerTranslations();
  const sorted = selectClinicalBiomarkerTrendReadings(history);
  const latest = sorted.at(-1) ?? null;
  if (!latest) {
    return null;
  }

  const observedAtIso = `${latest.observedAt}T00:00:00Z`;
  const observedDate = parseObservedAt(latest.observedAt);
  const relativeObserved = observedDate
    ? formatRelativeTime(observedAtIso)
    : null;
  const isLowConfidenceUploadDate =
    latest.dateConfidence === "low" && latest.dateSource === "upload_date";
  const lowConfidenceDateDetail = formatTranslation(
    t.uploadedDateDetailTemplate,
    { date: latest.observedAt },
  );
  const status = resolveThresholdStatus(
    latest.value,
    latest.referenceMin,
    latest.referenceMax,
    t.status,
    latest.resultType,
    latest.isFlagged,
  );
  const isNumeric = latest.resultType === "numeric";
  const description = getBiomarkerDescription(biomarker);

  return (
    <MobileRecord>
      <div className="mb-3 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-foreground">{biomarker}</h3>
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
          <p className="text-muted-foreground text-xs">
            {t.card.readingsCount.replace("{count}", String(history.length))}
          </p>
        </div>
        <Badge variant={status.variant}>{status.label}</Badge>
      </div>

      <div className="mb-3 flex flex-wrap gap-1">
        <Badge variant="secondary">
          {formatLabResultCategory(latest.category)}
        </Badge>
        {latest.relevanceReasons.map((reason) => (
          <Badge key={reason} variant="outline">
            {formatLabResultReason(reason)}
          </Badge>
        ))}
      </div>

      {isNumeric && sorted.length > 1 && (
        <div className="mb-3 h-12">
          <button
            type="button"
            className="h-full w-full cursor-pointer transition-opacity hover:opacity-80"
            onClick={onSelect}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect();
              }
            }}
          >
            <Sparkline
              values={sorted.map((reading) => reading.value ?? 0)}
              ariaLabel={t.card.trendAria.replace("{biomarker}", biomarker)}
            />
          </button>
        </div>
      )}

      <MobileRecordField
        label={t.card.latestValue}
        value={
          <div className="text-right">
            <div className="font-semibold">
              {isNumeric
                ? `${latest.value} ${latest.unit}`
                : latest.stringValue}
            </div>
          </div>
        }
      />
      <MobileRecordField
        label={t.card.referenceRange}
        value={renderRange(
          latest.referenceMin,
          latest.referenceMax,
          t.status.noRange,
        )}
      />
      <MobileRecordField
        label={t.card.date}
        value={
          <div className="text-right">
            {isLowConfidenceUploadDate || !observedDate ? (
              <DateConfidenceBadge
                label={t.dateUnknown}
                detail={
                  isLowConfidenceUploadDate
                    ? lowConfidenceDateDetail
                    : t.dateUnknown
                }
                className="items-end"
              />
            ) : (
              <>
                <div>{dateFormatter.format(observedDate)}</div>
                <div className="text-muted-foreground text-xs">
                  {relativeObserved}
                </div>
              </>
            )}
          </div>
        }
      />
      {status.helper && (
        <p className="mt-2 text-muted-foreground text-xs italic">
          {status.helper}
        </p>
      )}
    </MobileRecord>
  );
}

function BiomarkerRow({
  biomarker,
  history,
  dateFormatter,
  formatRelativeTime,
  onSelect,
}: {
  biomarker: string;
  history: PatientLabResultReading[];
  dateFormatter: Intl.DateTimeFormat;
  formatRelativeTime: (isoString: string) => string;
  onSelect: () => void;
}) {
  const t = useBiomarkerTranslations();
  const sorted = selectClinicalBiomarkerTrendReadings(history);
  const latest = sorted.at(-1) ?? null;
  if (!latest) {
    return null;
  }

  const observedAtIso = `${latest.observedAt}T00:00:00Z`;
  const observedDate = parseObservedAt(latest.observedAt);
  const relativeObserved = observedDate
    ? formatRelativeTime(observedAtIso)
    : null;
  const isLowConfidenceUploadDate =
    latest.dateConfidence === "low" && latest.dateSource === "upload_date";
  const lowConfidenceDateDetail = formatTranslation(
    t.uploadedDateDetailTemplate,
    { date: latest.observedAt },
  );
  const status = resolveThresholdStatus(
    latest.value,
    latest.referenceMin,
    latest.referenceMax,
    t.status,
    latest.resultType,
    latest.isFlagged,
  );
  const isNumeric = latest.resultType === "numeric";
  const description = getBiomarkerDescription(biomarker);

  return (
    <TableRow>
      <TableCell>
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm">{biomarker}</span>
            {description && (
              <HoverCard>
                <HoverCardTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-muted-foreground/30 text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-link"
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
          <span className="text-muted-foreground text-xs">
            {t.card.readingsCount.replace("{count}", String(history.length))}
          </span>
          <div className="mt-1 flex flex-wrap gap-1">
            <Badge variant="secondary">
              {formatLabResultCategory(latest.category)}
            </Badge>
            {latest.relevanceReasons.map((reason) => (
              <Badge key={reason} variant="outline">
                {formatLabResultReason(reason)}
              </Badge>
            ))}
          </div>
        </div>
      </TableCell>
      <TableCell>
        <div className="h-10 min-w-[96px]">
          {isNumeric && sorted.length > 1 && (
            <button
              type="button"
              className="h-full w-full cursor-pointer transition-opacity hover:opacity-80"
              onClick={onSelect}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect();
                }
              }}
            >
              <Sparkline
                values={sorted.map((reading) => reading.value ?? 0)}
                ariaLabel={t.card.trendAria.replace("{biomarker}", biomarker)}
              />
            </button>
          )}
        </div>
      </TableCell>
      <TableCell className="text-right text-sm">
        <div className="flex flex-col items-end gap-0.5">
          <span>
            {isNumeric ? `${latest.value} ${latest.unit}` : latest.stringValue}
          </span>
        </div>
      </TableCell>
      <TableCell className="text-right text-muted-foreground text-xs">
        {renderRange(
          latest.referenceMin,
          latest.referenceMax,
          t.status.noRange,
        )}
      </TableCell>
      <TableCell className="text-muted-foreground text-xs">
        <div className="flex flex-col gap-0.5">
          {isLowConfidenceUploadDate || !observedDate ? (
            <DateConfidenceBadge
              label={t.dateUnknown}
              detail={
                isLowConfidenceUploadDate
                  ? lowConfidenceDateDetail
                  : t.dateUnknown
              }
            />
          ) : (
            <>
              <span>{dateFormatter.format(observedDate)}</span>
              <span className="text-muted-foreground/80">
                {relativeObserved}
              </span>
            </>
          )}
        </div>
      </TableCell>
      <TableCell className="text-xs">
        <div className="flex flex-col gap-1">
          <Badge variant={status.variant}>{status.label}</Badge>
          {status.helper ? (
            <span className="text-[11px] text-muted-foreground">
              {status.helper}
            </span>
          ) : null}
        </div>
      </TableCell>
    </TableRow>
  );
}

function BiomarkerEntryDialog() {
  const fetcher = useFetcher<BiomarkerActionResponse>({
    key: "biomarker-entry",
  });
  const revalidator = useRevalidator();
  const [open, setOpen] = useState(false);
  const [liveMessage, setLiveMessage] = useState<string | null>(null);
  const isSubmitting = fetcher.state !== "idle";
  const { dictionary, language } = useI18n();
  const biomarkerEntrySchema = useMemo(
    () => createBiomarkerEntrySchema(dictionary, language),
    [dictionary, language],
  );

  const [form, fields] = useForm<BiomarkerEntryInput, BiomarkerEntrySubmission>(
    {
      id: "biomarker-entry-form",
      constraint: getZodConstraint(biomarkerEntrySchema),
      onValidate({ formData }) {
        return parseWithZod(formData, { schema: biomarkerEntrySchema });
      },
      shouldRevalidate: "onBlur",
      defaultValue: {
        intent: "biomarker:create",
        observedAt: new Date().toISOString().slice(0, 10),
      },
      lastResult: fetcher.data?.submission,
    },
  );

  const t = useBiomarkerTranslations();

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) {
      return;
    }

    if (fetcher.data.status === "success") {
      const message = fetcher.data.message || t.toasts.saved;
      toast.success(message);
      setLiveMessage(message);
      setOpen(false);
      revalidator.revalidate();
    } else if (fetcher.data.status === "error") {
      const message = fetcher.data.message || t.toasts.saveError;
      toast.error(message);
      setLiveMessage(message);
    }
  }, [fetcher.state, fetcher.data, revalidator, t]);

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (!isSubmitting) {
          setOpen(next);
        }
      }}
    >
      <ResponsiveDialogTrigger asChild>
        <Button
          size="sm"
          className="min-h-11 md:min-h-9"
          data-biomarker-trigger
        >
          <PlusIcon className="me-2 size-4" aria-hidden />
          <span className="hidden sm:inline">{t.dialog.trigger}</span>
          <span className="sm:hidden">
            {t.dialog.trigger.split(" ")?.[0] ?? t.dialog.trigger}
          </span>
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
        <fetcher.Form
          method="post"
          className="space-y-4"
          {...getFormProps(form)}
        >
          <input
            {...getInputProps(fields.intent, { type: "hidden" })}
            value="biomarker:create"
          />

          <div className="space-y-2">
            <Label htmlFor={fields.biomarker.id}>
              {t.dialog.form.biomarkerLabel}
            </Label>
            <Input
              placeholder={t.dialog.form.biomarkerPlaceholder}
              autoComplete="off"
              {...getInputProps(fields.biomarker, { type: "text" })}
            />
            <ErrorList errors={fields.biomarker.errors} />
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.6fr)]">
            <div className="space-y-2">
              <Label htmlFor={fields.value.id}>
                {t.dialog.form.valueLabel}
              </Label>
              <Input
                inputMode="decimal"
                autoComplete="off"
                {...getInputProps(fields.value, { type: "text" })}
              />
              <ErrorList errors={fields.value.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.unit.id}>{t.dialog.form.unitLabel}</Label>
              <Input
                placeholder={t.dialog.form.unitPlaceholder}
                autoComplete="off"
                {...getInputProps(fields.unit, { type: "text" })}
              />
              <ErrorList errors={fields.unit.errors} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.referenceMin.id}>
                {t.dialog.form.refMinLabel}
              </Label>
              <Input
                inputMode="decimal"
                placeholder={t.dialog.form.optionalPlaceholder}
                {...getInputProps(fields.referenceMin, { type: "text" })}
              />
              <ErrorList errors={fields.referenceMin.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.referenceMax.id}>
                {t.dialog.form.refMaxLabel}
              </Label>
              <Input
                inputMode="decimal"
                placeholder={t.dialog.form.optionalPlaceholder}
                {...getInputProps(fields.referenceMax, { type: "text" })}
              />
              <ErrorList errors={fields.referenceMax.errors} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={fields.observedAt.id}>
              {t.dialog.form.observedLabel}
            </Label>
            <Input {...getInputProps(fields.observedAt, { type: "date" })} />
            <ErrorList errors={fields.observedAt.errors} />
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
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function groupByBiomarker(readings: PatientLabResultReading[]) {
  return readings.reduce<Record<string, PatientLabResultReading[]>>(
    (acc, reading) => {
      const key = normalizeBiomarkerName(reading.biomarker);
      let list = acc[key];
      if (!list) {
        list = [];
        acc[key] = list;
      }
      list.push(reading);
      return acc;
    },
    {},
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
    const latest = selectLatestClinicalBiomarkerReading(history);
    if (!latest) continue;
    const section = categorizeLabResultSection(latest);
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

function isAbnormalReading(reading: PatientLabResultReading): boolean {
  return isOutsideRangeAssessment(
    assessLabResult({
      resultType: reading.resultType,
      value: reading.value,
      referenceMin: reading.referenceMin,
      referenceMax: reading.referenceMax,
      isFlagged: reading.isFlagged,
    }),
  );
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
    case "oncology_relevant":
      return "Oncology relevant";
    case "cancer_care_monitoring":
      return "Care monitoring";
  }
}

function parseObservedAt(value: string) {
  const timestamp = Date.parse(`${value}T00:00:00Z`);
  return Number.isNaN(timestamp) ? null : new Date(timestamp);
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
  value: number | null,
  min: number | null,
  max: number | null,
  copy: BiomarkerStatusText,
  resultType: "numeric" | "qualitative" | string,
  isFlagged: boolean,
): ThresholdStatus {
  const assessment = assessLabResult({
    resultType,
    value,
    referenceMin: min,
    referenceMax: max,
    isFlagged,
  });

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
  biomarker,
  history,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  biomarker: string;
  history: PatientLabResultReading[];
}) {
  const t = useBiomarkerTranslations();
  const historyCopy = t.historyDialog;
  const latest = selectLatestClinicalBiomarkerReading(history);
  const count = history.length;

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="sm:max-w-3xl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {historyCopy.titleTemplate.replace("{biomarker}", biomarker)}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {historyCopy.descriptionTemplate.replace("{count}", String(count))}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <div className="py-6">
          {latest ? (
            <Suspense fallback={<Skeleton className="h-[300px] w-full" />}>
              <BiomarkerHistoryChart
                data={history}
                unit={latest.unit}
                referenceMin={latest.referenceMin}
                referenceMax={latest.referenceMax}
              />
            </Suspense>
          ) : (
            <div className="flex h-[300px] items-center justify-center text-muted-foreground">
              {historyCopy.empty}
            </div>
          )}
        </div>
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
