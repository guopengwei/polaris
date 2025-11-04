import {
  getFormProps,
  getInputProps,
  type SubmissionResult,
  useForm,
} from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod";
import { format, formatDistanceToNowStrict, parseISO } from "date-fns";
import { ActivityIcon, AlertTriangleIcon, PlusIcon } from "lucide-react";
import { Suspense, useEffect, useMemo, useState } from "react";
import {
  Await,
  data,
  href,
  useFetcher,
  useRevalidator,
  useRouteLoaderData,
} from "react-router";
import { toast } from "sonner";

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
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Skeleton } from "~/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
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

export const meta: Route.MetaFunction = () => [{ title: "Biomarkers" }];

export const handle = {
  breadcrumb: () => ({
    label: "Biomarkers",
    to: href("/dashboard/biomarkers"),
  }),
};

export async function loader(_: Route.LoaderArgs) {
  const { user } = requireUser();
  return data({
    biomarkersPromise: getPatientBiomarkers(user.id, { limit: 200 }),
  });
}

export async function action({ request }: Route.ActionArgs) {
  const { user } = requireUser();
  const formData = await request.formData();
  const submission = parseWithZod(formData, { schema: biomarkerEntrySchema });

  if (submission.status !== "success") {
    return data<BiomarkerActionResponse>(
      {
        status: "error",
        message: "Please review the highlighted fields.",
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
        message: `${entry.biomarker} reading saved.`,
        submission: submission.reply({ resetForm: true }),
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Biomarker entry error", error);
    return data<BiomarkerActionResponse>(
      {
        status: "error",
        message: "We couldn't save that biomarker reading. Try again.",
        submission: submission.reply(),
      },
      { status: 500 },
    );
  }
}

export default function BiomarkersRoute({
  loaderData: { biomarkersPromise },
}: Route.ComponentProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="space-y-2">
            <CardTitle className="flex items-center gap-2 text-xl">
              <ActivityIcon className="size-5" /> Biomarkers
            </CardTitle>
            <CardDescription>
              Track trends, reference ranges, and receive alerts when values
              drift outside thresholds.
            </CardDescription>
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
  );
}

function BiomarkersView({ readings }: { readings: PatientBiomarkerReading[] }) {
  const layoutData =
    useRouteLoaderData<DashboardLayoutLoaderData>("routes/dashboard/layout") ??
    null;
  const assistant = layoutData?.assistant ?? null;

  const summary = useMemo(() => composeBiomarkerSummary(readings), [readings]);

  const meta = useMemo(() => {
    const items: Array<{ label: string; value: string }> = [
      {
        label:
          summary.trackedCount === 1
            ? "tracked biomarker"
            : "tracked biomarkers",
        value: String(summary.trackedCount),
      },
      {
        label: summary.flaggedCount === 1 ? "flagged value" : "flagged values",
        value: String(summary.flaggedCount),
      },
    ];
    if (assistant) {
      items.push({
        label: "assistant responses this week",
        value: String(assistant.responsesThisWeek ?? 0),
      });
    }
    return items;
  }, [assistant, summary.flaggedCount, summary.trackedCount]);

  return (
    <div className="space-y-5">
      <AssistantSummaryCard
        summary={summary.summary}
        tone={summary.tone}
        updatedAt={summary.updatedAt}
        assistantActive={assistant?.active ?? false}
        meta={meta}
      />
      <BiomarkersTable readings={readings} />
    </div>
  );
}

function BiomarkersTable({
  readings,
}: {
  readings: PatientBiomarkerReading[];
}) {
  const [showFlaggedOnly, setShowFlaggedOnly] = useState(false);
  const grouped = useMemo(() => groupByBiomarker(readings), [readings]);

  const biomarkerKeys = Object.keys(grouped).sort();
  const filteredKeys = (
    showFlaggedOnly
      ? biomarkerKeys.filter((key) =>
          grouped[key]?.some((reading) => reading.isFlagged),
        )
      : biomarkerKeys
  ).filter((key) => (grouped[key]?.length ?? 0) > 0);

  const flaggedCount = useMemo(
    () => readings.filter((reading) => reading.isFlagged).length,
    [readings],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-muted-foreground text-sm">
          Showing {filteredKeys.length} biomarker
          {filteredKeys.length === 1 ? "" : "s"} · {readings.length} total
          readings · {flaggedCount} flagged
        </div>
        <Button
          variant={showFlaggedOnly ? "default" : "outline"}
          size="sm"
          onClick={() => setShowFlaggedOnly((current) => !current)}
        >
          <AlertTriangleIcon className="mr-2 size-4" aria-hidden />
          {showFlaggedOnly ? "Show all" : "Flagged only"}
        </Button>
      </div>

      {filteredKeys.length === 0 ? (
        <p className="rounded-lg border border-border/70 border-dashed bg-muted/30 p-6 text-center text-muted-foreground text-sm">
          No biomarker readings match this filter yet. Add a reading to begin
          charting.
        </p>
      ) : (
        <>
          {/* Mobile: Card layout */}
          <div className="space-y-3 sm:hidden">
            {filteredKeys.map((key) => {
              const history = (grouped[key] ?? []).slice();
              if (history.length === 0) {
                return null;
              }
              return (
                <BiomarkerCardView
                  key={key}
                  biomarker={key}
                  history={history}
                />
              );
            })}
          </div>
          {/* Desktop: Table layout */}
          <Table className="hidden sm:table">
            <TableHeader>
              <TableRow>
                <TableHead className="whitespace-nowrap">Biomarker</TableHead>
                <TableHead className="w-[12rem]">Trend</TableHead>
                <TableHead className="whitespace-nowrap text-right">
                  Latest value
                </TableHead>
                <TableHead className="whitespace-nowrap text-right">
                  Reference range
                </TableHead>
                <TableHead className="whitespace-nowrap">
                  Last observed
                </TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredKeys.map((key) => {
                const history = (grouped[key] ?? []).slice();
                if (history.length === 0) {
                  return null;
                }
                return (
                  <BiomarkerRow key={key} biomarker={key} history={history} />
                );
              })}
            </TableBody>
          </Table>
        </>
      )}
    </div>
  );
}

function BiomarkerCardView({
  biomarker,
  history,
}: {
  biomarker: string;
  history: PatientBiomarkerReading[];
}) {
  const sortedDesc = history
    .slice()
    .sort((a, b) => (a.observedAt < b.observedAt ? 1 : -1));
  const sortedAsc = history
    .slice()
    .sort((a, b) => (a.observedAt > b.observedAt ? 1 : -1));

  const latest = sortedDesc[0];
  if (!latest) {
    return null;
  }

  const observedDate = parseObservedAt(latest.observedAt);
  const relativeObserved = formatDistanceToNowStrict(observedDate, {
    addSuffix: true,
  });
  const status = resolveThresholdStatus(
    latest.value,
    latest.referenceMin,
    latest.referenceMax,
  );

  const sparkPoints = sortedAsc.map((reading) => ({
    value: reading.value,
    label: format(parseObservedAt(reading.observedAt), "MMM d"),
    isFlagged: reading.isFlagged,
  }));

  const sparklineLabel = `${biomarker} trend with ${sortedAsc.length} reading${
    sortedAsc.length === 1 ? "" : "s"
  }; latest value ${latest.value} ${latest.unit}`.trim();

  return (
    <ResponsiveCard>
      <div className="mb-3 flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-foreground">{biomarker}</h3>
          <p className="text-muted-foreground text-xs">
            {history.length} reading{history.length === 1 ? "" : "s"}
          </p>
        </div>
        <Badge variant={status.variant}>{status.label}</Badge>
      </div>

      <div className="mb-3">
        <Sparkline
          points={sparkPoints}
          thresholdMin={latest.referenceMin}
          thresholdMax={latest.referenceMax}
          aria-label={sparklineLabel}
          className="text-primary"
        />
      </div>

      <CardField
        label="Latest value"
        value={
          <div className="text-right">
            <div className="font-semibold">
              {latest.value} {latest.unit}
            </div>
            {latest.isFlagged && (
              <div className="text-destructive text-xs">Flagged sample</div>
            )}
          </div>
        }
      />
      <CardField
        label="Reference range"
        value={renderRange(latest.referenceMin, latest.referenceMax)}
      />
      <CardField
        label="Last observed"
        value={
          <div className="text-right">
            <div>{format(observedDate, "PPP")}</div>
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
}: {
  biomarker: string;
  history: PatientBiomarkerReading[];
}) {
  const sortedDesc = history
    .slice()
    .sort((a, b) => (a.observedAt < b.observedAt ? 1 : -1));
  const sortedAsc = history
    .slice()
    .sort((a, b) => (a.observedAt > b.observedAt ? 1 : -1));

  const latest = sortedDesc[0];
  if (!latest) {
    return null;
  }

  const observedDate = parseObservedAt(latest.observedAt);
  const relativeObserved = formatDistanceToNowStrict(observedDate, {
    addSuffix: true,
  });
  const status = resolveThresholdStatus(
    latest.value,
    latest.referenceMin,
    latest.referenceMax,
  );

  const sparkPoints = sortedAsc.map((reading) => ({
    value: reading.value,
    label: format(parseObservedAt(reading.observedAt), "MMM d"),
    isFlagged: reading.isFlagged,
  }));

  const sparklineLabel = `${biomarker} trend with ${sortedAsc.length} reading${
    sortedAsc.length === 1 ? "" : "s"
  }; latest value ${latest.value} ${latest.unit}`.trim();

  return (
    <TableRow>
      <TableCell>
        <div className="flex flex-col">
          <span className="font-medium text-sm">{biomarker}</span>
          <span className="text-muted-foreground text-xs">
            {history.length} reading{history.length === 1 ? "" : "s"}
          </span>
        </div>
      </TableCell>
      <TableCell>
        <Sparkline
          points={sparkPoints}
          thresholdMin={latest.referenceMin}
          thresholdMax={latest.referenceMax}
          aria-label={sparklineLabel}
          className="text-primary"
        />
      </TableCell>
      <TableCell className="text-right text-sm">
        <div className="flex flex-col items-end gap-0.5">
          <span>
            {latest.value} {latest.unit}
          </span>
          {latest.isFlagged ? (
            <span className="text-destructive text-xs">Flagged sample</span>
          ) : null}
        </div>
      </TableCell>
      <TableCell className="text-right text-muted-foreground text-xs">
        {renderRange(latest.referenceMin, latest.referenceMax)}
      </TableCell>
      <TableCell className="text-muted-foreground text-xs">
        <div className="flex flex-col gap-0.5">
          <span>{format(observedDate, "PPP")}</span>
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

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) {
      return;
    }

    if (fetcher.data.status === "success") {
      toast.success(fetcher.data.message || "Biomarker reading saved.");
      setLiveMessage(fetcher.data.message || "Biomarker reading saved.");
      setOpen(false);
      revalidator.revalidate();
    } else if (fetcher.data.status === "error") {
      toast.error(
        fetcher.data.message ||
          "We couldn't save that biomarker reading. Try again.",
      );
      setLiveMessage(
        fetcher.data.message ||
          "We couldn't save that biomarker reading. Try again.",
      );
    }
  }, [fetcher.state, fetcher.data, revalidator]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isSubmitting) {
          setOpen(next);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm">
          <PlusIcon className="mr-2 size-4" aria-hidden />
          Add reading
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <div aria-live="assertive" className="sr-only">
          {liveMessage}
        </div>
        <DialogHeader>
          <DialogTitle>Add biomarker reading</DialogTitle>
          <DialogDescription>
            Capture a new lab value to keep trends current and highlight
            threshold changes instantly.
          </DialogDescription>
        </DialogHeader>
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
            <Label htmlFor={fields.biomarker.id}>Biomarker</Label>
            <Input
              placeholder="e.g. CA-125"
              autoComplete="off"
              {...getInputProps(fields.biomarker, { type: "text" })}
            />
            <ErrorList errors={fields.biomarker.errors} />
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.6fr)]">
            <div className="space-y-2">
              <Label htmlFor={fields.value.id}>Value</Label>
              <Input
                inputMode="decimal"
                autoComplete="off"
                {...getInputProps(fields.value, { type: "text" })}
              />
              <ErrorList errors={fields.value.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.unit.id}>Unit</Label>
              <Input
                placeholder="mg/dL"
                autoComplete="off"
                {...getInputProps(fields.unit, { type: "text" })}
              />
              <ErrorList errors={fields.unit.errors} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.referenceMin.id}>Reference min</Label>
              <Input
                inputMode="decimal"
                placeholder="Optional"
                {...getInputProps(fields.referenceMin, { type: "text" })}
              />
              <ErrorList errors={fields.referenceMin.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.referenceMax.id}>Reference max</Label>
              <Input
                inputMode="decimal"
                placeholder="Optional"
                {...getInputProps(fields.referenceMax, { type: "text" })}
              />
              <ErrorList errors={fields.referenceMax.errors} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={fields.observedAt.id}>Observed on</Label>
            <Input {...getInputProps(fields.observedAt, { type: "date" })} />
            <ErrorList errors={fields.observedAt.errors} />
          </div>

          <DialogFooter className="flex items-center gap-2">
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isSubmitting}>
                Cancel
              </Button>
            </DialogClose>
            <LoadingButton
              buttonText="Save reading"
              loadingText="Saving..."
              isPending={isSubmitting}
            />
          </DialogFooter>
        </fetcher.Form>
      </DialogContent>
    </Dialog>
  );
}

function groupByBiomarker(readings: PatientBiomarkerReading[]) {
  return readings.reduce<Record<string, PatientBiomarkerReading[]>>(
    (acc, reading) => {
      let list = acc[reading.biomarker];
      if (!list) {
        list = [];
        acc[reading.biomarker] = list;
      }
      list.push(reading);
      return acc;
    },
    {},
  );
}

function renderRange(min: number | null, max: number | null) {
  if (min == null && max == null) return "No range";
  if (min != null && max != null) return `${min} – ${max}`;
  if (min != null) return `≥ ${min}`;
  return `≤ ${max}`;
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

function resolveThresholdStatus(
  value: number,
  min: number | null,
  max: number | null,
): ThresholdStatus {
  if (min == null && max == null) {
    return {
      label: "Baseline only",
      variant: "outline",
      helper: "No thresholds configured",
    };
  }
  if (max != null && value > max) {
    return {
      label: "Above range",
      variant: "destructive",
      helper: `Target ≤ ${max}`,
    };
  }
  if (min != null && value < min) {
    return {
      label: "Below range",
      variant: "secondary",
      helper: `Target ≥ ${min}`,
    };
  }
  return {
    label: "Within range",
    variant: "default",
    helper: "On target",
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

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
