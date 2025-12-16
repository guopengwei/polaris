import {
  getFormProps,
  getInputProps,
  type SubmissionResult,
  useForm,
} from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod";
import {
  format,
  formatDistanceToNowStrict,
  type Locale,
  parseISO,
} from "date-fns";
import { ActivityIcon, AlertTriangleIcon, PlusIcon } from "lucide-react";
import { Fragment, Suspense, useEffect, useMemo, useState } from "react";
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
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getDateFnsLocale } from "~/lib/i18n/date-fns";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { resolveEffectiveAiLanguage } from "~/lib/i18n/effective-language.server";

function useBiomarkerTranslations() {
  const translations = useTranslations().dashboard.biomarkers;
  if (!translations) {
    throw new Error("Missing dashboard.biomarkers translations");
  }
  return translations;
}

import { BiomarkerHistoryChart } from "~/components/charts/biomarker-history-chart";
import { Sparkline } from "~/components/charts/sparkline";
import { ErrorList, LoadingButton } from "~/components/forms";
import { AssistantSummaryCard } from "~/components/patient/assistant-summary-card";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { CardField, ResponsiveCard } from "~/components/ui/data-table";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "~/components/ui/hover-card";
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
import {
  getBiomarkerDescription,
  getBiomarkerReferenceRange,
  isTrendableBiomarker,
  normalizeBiomarkerName,
} from "~/lib/clinical/biomarkers";
import { isPatientRole } from "~/lib/constants/roles";
import { composeBiomarkerSummary } from "~/lib/patient-insights/summaries";
import {
  createBiomarkerReading,
  getPatientBiomarkers,
  type PatientBiomarkerReading,
} from "~/lib/services/patient-dashboard.server";
import {
  type BiomarkerEntryInput,
  type BiomarkerEntrySubmission,
  biomarkerEntrySchema,
} from "~/lib/validations/patient-insights";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/biomarkers";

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

export const meta: Route.MetaFunction = ({ data }) => [
  { title: data?.metaTitle ?? "Biomarker Tracking" },
];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.biomarkers.breadcrumb"),
    to: href("/dashboard/biomarkers"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const language = await resolveEffectiveAiLanguage({ request, user });
  const t = getMergedDictionary(language).dashboard.biomarkers;
  const metaTitle = t.metaTitle ?? "Biomarker Tracking";

  return data({
    biomarkersPromise: getPatientBiomarkers(user.id, { limit: 200 }),
    metaTitle,
  });
}

export async function action({ request, context: _context }: Route.ActionArgs) {
  const { user } = await requireUser(request.headers);

  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const formData = await request.formData();
  const submission = parseWithZod(formData, { schema: biomarkerEntrySchema });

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
    await createBiomarkerReading({
      patientId: user.id,
      biomarker: entry.biomarker,
      value: entry.value,
      unit: entry.unit,
      referenceMin: entry.referenceMin,
      referenceMax: entry.referenceMax,
      observedAt: entry.observedAt,
    });

    return data<BiomarkerActionResponse>(
      {
        status: "success",
        message: "",
        submission: submission.reply({ resetForm: true }),
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Biomarker entry error", error);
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
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
            <div className="space-y-2">
              <CardTitle className="flex items-center gap-2 text-xl">
                <ActivityIcon className="size-5" /> {t.pageTitle}
              </CardTitle>
              <CardDescription>{t.pageDescription}</CardDescription>
            </div>
            <BiomarkerEntryDialog />
          </div>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<BiomarkerSkeleton />}>
            <Await resolve={biomarkersPromise}>
              {(readings: PatientBiomarkerReading[]) => (
                <BiomarkersView readings={readings} />
              )}
            </Await>
          </Suspense>
        </CardContent>
      </Card>
      <ScrollToTop />
    </PullToRefresh>
  );
}

function BiomarkersView({ readings }: { readings: PatientBiomarkerReading[] }) {
  const { language } = useI18n();
  const td = useTranslations().dashboard;
  const layoutData =
    useRouteLoaderData<DashboardLayoutLoaderData>("routes/dashboard/layout") ??
    null;
  const assistant = layoutData?.assistant ?? null;
  const dateFnsLocale = useMemo(() => getDateFnsLocale(language), [language]);

  const normalizedReadings = useMemo(
    () =>
      readings.map((reading) => ({
        ...reading,
        biomarker: normalizeBiomarkerName(reading.biomarker),
      })),
    [readings],
  );

  const summary = useMemo(
    () =>
      composeBiomarkerSummary(normalizedReadings, {
        copy: td.biomarkers.assistantSummary,
        locale: dateFnsLocale,
      }),
    [dateFnsLocale, normalizedReadings, td.biomarkers.assistantSummary],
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
        label: `${td.assistant?.stats.responses ?? "Responses"} ${td.assistant?.stats.thisWeek ?? "this week"}`,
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
        dateFnsLocale={dateFnsLocale}
      />
    </div>
  );
}

function BiomarkersTable({
  readings,
  dateFnsLocale,
}: {
  readings: PatientBiomarkerReading[];
  dateFnsLocale: Locale;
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
          grouped[key]?.some((reading) => reading.isFlagged),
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

  const flaggedCount = useMemo(
    () => readings.filter((reading) => reading.isFlagged).length,
    [readings],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-muted-foreground text-sm">
          <div>
            {t.header.showingTemplate
              .replace("{biomarkers}", String(visibleBiomarkerCount))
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
          <AlertTriangleIcon className="mr-2 size-4" aria-hidden />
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
          <div className="space-y-6 sm:hidden">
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
                        dateFnsLocale={dateFnsLocale}
                        onSelect={() => setSelectedBiomarker(key)}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          {/* Desktop: Table layout */}
          <Table className="hidden sm:table [&_td]:whitespace-normal [&_td]:break-words [&_th]:whitespace-normal [&_th]:break-words">
            <TableHeader>
              <TableRow>
                <TableHead>{t.table.biomarker}</TableHead>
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
                        dateFnsLocale={dateFnsLocale}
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
  dateFnsLocale,
  onSelect,
}: {
  biomarker: string;
  history: PatientBiomarkerReading[];
  dateFnsLocale: Locale;
  onSelect: () => void;
}) {
  const t = useBiomarkerTranslations();
  const sorted = history
    .slice()
    .sort((a, b) => (a.observedAt < b.observedAt ? -1 : 1));
  const latest = sorted[sorted.length - 1];
  if (!latest) {
    return null;
  }

  const observedDate = parseObservedAt(latest.observedAt);
  const relativeObserved = formatDistanceToNowStrict(observedDate, {
    addSuffix: true,
    locale: dateFnsLocale,
  });
  const status = resolveThresholdStatus(
    biomarker,
    latest.value,
    latest.referenceMin,
    latest.referenceMax,
    t.status,
    latest.resultType,
  );
  const isNumeric = latest.resultType === "numeric";
  const description = getBiomarkerDescription(biomarker);

  return (
    <ResponsiveCard>
      <div className="mb-3 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-foreground">{biomarker}</h3>
            {description && (
              <HoverCard>
                <HoverCardTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-muted-foreground/30 text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    ?
                  </button>
                </HoverCardTrigger>
                <HoverCardContent className="w-80 text-sm">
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

      {isNumeric && history.length > 1 && (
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

      <CardField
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
      <CardField
        label={t.card.referenceRange}
        value={renderRange(
          biomarker,
          latest.referenceMin,
          latest.referenceMax,
          t.status.noRange,
        )}
      />
      <CardField
        label={t.card.date}
        value={
          <div className="text-right">
            <div>{format(observedDate, "PPP", { locale: dateFnsLocale })}</div>
            <div className="text-muted-foreground text-xs">
              {relativeObserved}
            </div>
          </div>
        }
      />
      {status.helper && (
        <p className="mt-2 text-muted-foreground text-xs italic">
          {status.helper}
        </p>
      )}
    </ResponsiveCard>
  );
}

function BiomarkerRow({
  biomarker,
  history,
  dateFnsLocale,
  onSelect,
}: {
  biomarker: string;
  history: PatientBiomarkerReading[];
  dateFnsLocale: Locale;
  onSelect: () => void;
}) {
  const t = useBiomarkerTranslations();
  const sorted = history
    .slice()
    .sort((a, b) => (a.observedAt < b.observedAt ? -1 : 1));
  const latest = sorted[sorted.length - 1];
  if (!latest) {
    return null;
  }

  const observedDate = parseObservedAt(latest.observedAt);
  const relativeObserved = formatDistanceToNowStrict(observedDate, {
    addSuffix: true,
    locale: dateFnsLocale,
  });
  const status = resolveThresholdStatus(
    biomarker,
    latest.value,
    latest.referenceMin,
    latest.referenceMax,
    t.status,
    latest.resultType,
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
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-muted-foreground/30 text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    ?
                  </button>
                </HoverCardTrigger>
                <HoverCardContent className="w-80 text-sm">
                  <p>{description}</p>
                </HoverCardContent>
              </HoverCard>
            )}
          </div>
          <span className="text-muted-foreground text-xs">
            {t.card.readingsCount.replace("{count}", String(history.length))}
          </span>
        </div>
      </TableCell>
      <TableCell>
        <div className="h-10 min-w-[96px]">
          {isNumeric && history.length > 1 && (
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
          biomarker,
          latest.referenceMin,
          latest.referenceMax,
          t.status.noRange,
        )}
      </TableCell>
      <TableCell className="text-muted-foreground text-xs">
        <div className="flex flex-col gap-0.5">
          <span>{format(observedDate, "PPP", { locale: dateFnsLocale })}</span>
          <span className="text-muted-foreground/80">{relativeObserved}</span>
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
      const message =
        t?.toasts?.saved ?? fetcher.data.message ?? "Biomarker reading saved.";
      toast.success(message);
      setLiveMessage(message);
      setOpen(false);
      revalidator.revalidate();
    } else if (fetcher.data.status === "error") {
      const message =
        fetcher.data.message ??
        t?.toasts?.saveError ??
        "We couldn't save that biomarker reading. Try again.";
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
        <Button size="sm" className="min-h-9">
          <PlusIcon className="mr-2 size-4" aria-hidden />
          <span className="hidden sm:inline">
            {t?.dialog?.trigger ?? "Add reading"}
          </span>
          <span className="sm:hidden">
            {t?.dialog?.trigger?.split(" ")?.[0] ?? "Add"}
          </span>
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent className="sm:max-w-md">
        <div aria-live="assertive" className="sr-only">
          {liveMessage}
        </div>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {t?.dialog?.title ?? "Add biomarker reading"}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {t?.dialog?.description}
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
              {t?.dialog?.form.biomarkerLabel ?? "Biomarker"}
            </Label>
            <Input
              placeholder={
                t?.dialog?.form?.optionalPlaceholder ?? "e.g. CA-125"
              }
              autoComplete="off"
              {...getInputProps(fields.biomarker, { type: "text" })}
            />
            <ErrorList errors={fields.biomarker.errors} />
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.6fr)]">
            <div className="space-y-2">
              <Label htmlFor={fields.value.id}>
                {t?.dialog?.form.valueLabel ?? "Value"}
              </Label>
              <Input
                inputMode="decimal"
                autoComplete="off"
                {...getInputProps(fields.value, { type: "text" })}
              />
              <ErrorList errors={fields.value.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.unit.id}>
                {t?.dialog?.form.unitLabel ?? "Unit"}
              </Label>
              <Input
                placeholder={t?.dialog?.form?.optionalPlaceholder ?? "mg/dL"}
                autoComplete="off"
                {...getInputProps(fields.unit, { type: "text" })}
              />
              <ErrorList errors={fields.unit.errors} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.referenceMin.id}>
                {t?.dialog?.form.refMinLabel ?? "Reference Range (Min)"}
              </Label>
              <Input
                inputMode="decimal"
                placeholder={t?.dialog?.form?.optionalPlaceholder ?? "Optional"}
                {...getInputProps(fields.referenceMin, { type: "text" })}
              />
              <ErrorList errors={fields.referenceMin.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.referenceMax.id}>
                {t?.dialog?.form.refMaxLabel ?? "Reference Range (Max)"}
              </Label>
              <Input
                inputMode="decimal"
                placeholder={t?.dialog?.form?.optionalPlaceholder ?? "Optional"}
                {...getInputProps(fields.referenceMax, { type: "text" })}
              />
              <ErrorList errors={fields.referenceMax.errors} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={fields.observedAt.id}>
              {t?.dialog?.form.observedLabel ?? "Observed on"}
            </Label>
            <Input {...getInputProps(fields.observedAt, { type: "date" })} />
            <ErrorList errors={fields.observedAt.errors} />
          </div>

          <ResponsiveDialogFooter className="flex items-center gap-2">
            <ResponsiveDialogClose asChild>
              <Button type="button" variant="outline" disabled={isSubmitting}>
                {t?.dialog?.form.cancel ?? "Cancel"}
              </Button>
            </ResponsiveDialogClose>
            <LoadingButton
              buttonText={t?.dialog?.form.saveButton ?? "Save reading"}
              loadingText={t?.dialog?.form.saving ?? "Saving..."}
              isPending={isSubmitting}
            />
          </ResponsiveDialogFooter>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function groupByBiomarker(readings: PatientBiomarkerReading[]) {
  return readings.reduce<Record<string, PatientBiomarkerReading[]>>(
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

type BiomarkerCategoryKey = "trendable" | "molecular" | "other";

type BiomarkerCategoryGroup = {
  key: BiomarkerCategoryKey;
  title: string;
  description: string;
  biomarkers: string[];
};

const CATEGORY_METADATA: Record<
  BiomarkerCategoryKey,
  { title: string; description: string }
> = {
  trendable: {
    title: "Tumor markers & labs",
    description:
      "Numeric values we can trend over time against a reference range.",
  },
  molecular: {
    title: "Molecular & genomic findings",
    description:
      "Qualitative findings such as mutations, fusions, or IHC markers.",
  },
  other: {
    title: "Other biomarkers",
    description: "Readings that don’t fit the categories above.",
  },
};

function buildBiomarkerCategories(
  grouped: Record<string, PatientBiomarkerReading[]>,
  categories?: {
    trendable: { title: string; description: string };
    molecular: { title: string; description: string };
    other: { title: string; description: string };
  },
): BiomarkerCategoryGroup[] {
  const buckets: Record<BiomarkerCategoryKey, string[]> = {
    trendable: [],
    molecular: [],
    other: [],
  };

  for (const [name, history] of Object.entries(grouped)) {
    if (!history || history.length === 0) continue;
    const category = categorizeBiomarker(name, history);
    buckets[category].push(name);
  }

  const meta = categories ?? CATEGORY_METADATA;

  return (Object.keys(buckets) as BiomarkerCategoryKey[])
    .map((key) => ({
      key,
      title: meta[key].title,
      description: meta[key].description,
      biomarkers: buckets[key].sort((a, b) => a.localeCompare(b)),
    }))
    .filter((category) => category.biomarkers.length > 0);
}

function categorizeBiomarker(
  name: string,
  history: PatientBiomarkerReading[],
): BiomarkerCategoryKey {
  if (history.some((reading) => reading.resultType === "qualitative")) {
    return "molecular";
  }
  if (isTrendableBiomarker(name)) {
    return "trendable";
  }
  return "other";
}

function resolveReferenceBounds(
  biomarker: string,
  min: number | null,
  max: number | null,
): { min: number | null; max: number | null } {
  const fallback = getBiomarkerReferenceRange(biomarker);
  return {
    min: min ?? fallback?.min ?? null,
    max: max ?? fallback?.max ?? null,
  };
}

function renderRange(
  biomarker: string,
  min: number | null,
  max: number | null,
  noRangeLabel?: string,
) {
  const bounds = resolveReferenceBounds(biomarker, min, max);
  if (bounds.min == null && bounds.max == null)
    return noRangeLabel ?? "No Range Set";
  if (bounds.min != null && bounds.max != null)
    return `${bounds.min} – ${bounds.max}`;
  if (bounds.min != null) return `≥ ${bounds.min}`;
  return `≤ ${bounds.max}`;
}

function parseObservedAt(value: string) {
  const parsed = parseISO(`${value}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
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
};

function resolveThresholdStatus(
  biomarker: string,
  value: number | null,
  min: number | null,
  max: number | null,
  copy: BiomarkerStatusText,
  resultType: "numeric" | "qualitative" | string,
): ThresholdStatus {
  if (resultType !== "numeric") {
    return {
      label: copy.qualitative ?? "Qualitative",
      variant: "outline",
      helper: copy.qualitativeHelper,
    };
  }
  const bounds = resolveReferenceBounds(biomarker, min, max);
  const resolvedMin = bounds.min;
  const resolvedMax = bounds.max;
  if (value === null) {
    return {
      label: copy.within,
      variant: "outline",
      helper: copy.withinHelper,
    };
  }
  if (resolvedMin == null && resolvedMax == null) {
    return {
      label: copy.noRange,
      variant: "outline",
      helper: copy.noRangeHelper,
    };
  }
  if (resolvedMax != null && value > resolvedMax) {
    return {
      label: copy.above,
      variant: "destructive",
      helper: copy.aboveHelper.replace("{max}", String(resolvedMax)),
    };
  }
  if (resolvedMin != null && value < resolvedMin) {
    return {
      label: copy.below,
      variant: "destructive",
      helper: copy.belowHelper.replace("{min}", String(resolvedMin)),
    };
  }
  return {
    label: copy.within,
    variant: "default",
    helper: copy.withinHelper,
  };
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
  history: PatientBiomarkerReading[];
}) {
  const t = useBiomarkerTranslations();
  const historyCopy = t.historyDialog;
  const sorted = history
    .slice()
    .sort((a, b) => (a.observedAt < b.observedAt ? -1 : 1));
  const latest = sorted[sorted.length - 1];
  const count = history.length;

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="sm:max-w-3xl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {(historyCopy?.titleTemplate ?? "{biomarker} History").replace(
              "{biomarker}",
              biomarker,
            )}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {(
              historyCopy?.descriptionTemplate ??
              "Viewing {count} readings over time"
            ).replace("{count}", String(count))}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <div className="py-6">
          {latest ? (
            <BiomarkerHistoryChart
              data={history}
              unit={latest.unit}
              referenceMin={latest.referenceMin}
              referenceMax={latest.referenceMax}
            />
          ) : (
            <div className="flex h-[300px] items-center justify-center text-muted-foreground">
              {historyCopy?.empty ?? "No data available"}
            </div>
          )}
        </div>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{historyCopy?.close ?? "Close"}</Button>
          </ResponsiveDialogClose>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
