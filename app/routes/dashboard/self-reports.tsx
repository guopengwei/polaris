import {
  getFormProps,
  getInputProps,
  type SubmissionResult,
  useForm,
} from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod";
import { NotebookPenIcon, PlusIcon } from "lucide-react";
import { Suspense, useEffect, useId, useMemo, useState } from "react";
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
import { AssistantSummaryCard } from "~/components/patient/assistant-summary-card";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Skeleton } from "~/components/ui/skeleton";
import { isPatientRole } from "~/lib/constants/roles";
import {
  capitalize,
  composeSelfReportSummary,
  formatSelfReportRecordedDate,
} from "~/lib/patient-insights/summaries";
import {
  createSelfReportEntry,
  getPatientSelfReports,
  type PatientSelfReport,
} from "~/lib/services/patient-dashboard.server";
import {
  SELF_REPORT_SEVERITY_OPTIONS,
  type SelfReportEntryInput,
  type SelfReportEntrySubmission,
  selfReportEntrySchema,
} from "~/lib/validations/patient-insights";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/self-reports";

type SelfReportSubmissionResult = SubmissionResult<string[]>;

type SelfReportActionResponse = {
  status: "success" | "error";
  message: string;
  submission?: SelfReportSubmissionResult;
};

type DashboardLayoutLoaderData = {
  assistant: {
    active: boolean;
    lastSessionAt: string | null;
    promptsThisWeek: number;
    responsesThisWeek: number;
  } | null;
};

export const meta: Route.MetaFunction = () => [{ title: "Self reports" }];

export const handle = {
  breadcrumb: () => ({
    label: "Self reports",
    to: href("/dashboard/self-reports"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  return data({
    reportsPromise: getPatientSelfReports(user.id, { limit: 120 }),
  });
}

export async function action({ request, context: _context }: Route.ActionArgs) {
  const { user } = await requireUser(request.headers);

  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const formData = await request.formData();
  const submission = parseWithZod(formData, { schema: selfReportEntrySchema });

  if (submission.status !== "success") {
    return data<SelfReportActionResponse>(
      {
        status: "error",
        message: "Check the highlighted fields and try again.",
        submission: submission.reply(),
      },
      { status: 400 },
    );
  }

  try {
    const entry = submission.value;
    await createSelfReportEntry({
      patientId: user.id,
      category: entry.category,
      recordedAt: entry.recordedAt,
      symptom: entry.symptom,
      severity: entry.severity,
      notes: entry.notes,
    });

    return data<SelfReportActionResponse>(
      {
        status: "success",
        message: "Self report added.",
        submission: submission.reply({ resetForm: true }),
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Self report entry error", error);
    return data<SelfReportActionResponse>(
      {
        status: "error",
        message: "We couldn't save that note. Try again.",
        submission: submission.reply(),
      },
      { status: 500 },
    );
  }
}

export default function SelfReportsRoute({
  loaderData: { reportsPromise },
}: Route.ComponentProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="space-y-2">
            <CardTitle className="flex items-center gap-2 text-xl">
              <NotebookPenIcon className="size-5" /> Self-reported notes
            </CardTitle>
            <CardDescription>
              Daily symptoms, wellbeing updates, and patient-entered notes.
            </CardDescription>
          </div>
          <SelfReportEntryDialog />
        </div>
      </CardHeader>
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
  );
}

function SelfReportsView({ reports }: { reports: PatientSelfReport[] }) {
  const layoutData =
    useRouteLoaderData<DashboardLayoutLoaderData>("routes/dashboard/layout") ??
    null;
  const assistant = layoutData?.assistant ?? null;
  const summary = useMemo(() => composeSelfReportSummary(reports), [reports]);

  const meta = useMemo(() => {
    const items: Array<{ label: string; value: string }> = [
      {
        label: summary.entriesCount === 1 ? "entry logged" : "entries logged",
        value: String(summary.entriesCount),
      },
      {
        label:
          summary.categoriesCount === 1
            ? "category tracked"
            : "categories tracked",
        value: String(summary.categoriesCount),
      },
    ];
    if (summary.highSeverityCount > 0) {
      items.push({
        label:
          summary.highSeverityCount === 1
            ? "high severity note"
            : "high severity notes",
        value: String(summary.highSeverityCount),
      });
    }
    if (assistant) {
      items.push({
        label: "assistant prompts this week",
        value: String(assistant.promptsThisWeek ?? 0),
      });
    }
    return items;
  }, [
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
        Filter self reports
      </Label>
      <Select value={category} onValueChange={setCategory}>
        <SelectTrigger id={selectId} className="w-60">
          <SelectValue placeholder="Filter by category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All categories</SelectItem>
          {categories.map((cat) => (
            <SelectItem key={cat} value={cat}>
              {cat}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {filtered.length === 0 ? (
        <p className="rounded-lg border border-border/60 border-dashed bg-muted/30 p-6 text-center text-muted-foreground text-sm">
          No self reports available for this filter. Add a new note to keep the
          assistant in the loop.
        </p>
      ) : (
        <ul className="space-y-3">
          {filtered.map((report) => (
            <li
              key={report.id}
              className="rounded-lg border border-border/60 bg-muted/20 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-sm capitalize">
                    {report.category}
                  </p>
                  {report.symptom && (
                    <p className="text-muted-foreground text-xs">
                      Symptom: {report.symptom}
                    </p>
                  )}
                  {report.severity && (
                    <p className="text-muted-foreground text-xs">
                      Severity: {report.severity}
                    </p>
                  )}
                </div>
                <time className="text-muted-foreground text-xs">
                  {formatSelfReportRecordedDate(report.recordedAt)}
                </time>
              </div>
              {report.notes && (
                <p className="mt-3 text-foreground text-sm leading-relaxed">
                  {report.notes}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SelfReportEntryDialog() {
  const fetcher = useFetcher<SelfReportActionResponse>({
    key: "self-report-entry",
  });
  const revalidator = useRevalidator();
  const [open, setOpen] = useState(false);
  const [liveMessage, setLiveMessage] = useState<string | null>(null);
  const isSubmitting = fetcher.state !== "idle";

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

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) {
      return;
    }
    if (fetcher.data.status === "success") {
      toast.success(fetcher.data.message || "Self report captured.");
      setLiveMessage(fetcher.data.message || "Self report captured.");
      setOpen(false);
      revalidator.revalidate();
    } else if (fetcher.data.status === "error") {
      toast.error(
        fetcher.data.message || "We couldn't save that note. Please try again.",
      );
      setLiveMessage(
        fetcher.data.message || "We couldn't save that note. Please try again.",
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
          Add note
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <div aria-live="assertive" className="sr-only">
          {liveMessage}
        </div>
        <DialogHeader>
          <DialogTitle>Add self report</DialogTitle>
          <DialogDescription>
            Log a quick update so the assistant and your care team can monitor
            trends between visits.
          </DialogDescription>
        </DialogHeader>
        <fetcher.Form
          method="post"
          className="space-y-4"
          {...getFormProps(form)}
        >
          <input
            {...getInputProps(fields.intent, { type: "hidden" })}
            value="self-report:create"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.category.id}>Category</Label>
              <Input
                placeholder="e.g. symptom, mood"
                autoComplete="off"
                {...getInputProps(fields.category, { type: "text" })}
              />
              <ErrorList errors={fields.category.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.recordedAt.id}>Recorded on</Label>
              <Input {...getInputProps(fields.recordedAt, { type: "date" })} />
              <ErrorList errors={fields.recordedAt.errors} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={fields.symptom.id}>Symptom (optional)</Label>
            <Input
              placeholder="What changed?"
              autoComplete="off"
              {...getInputProps(fields.symptom, { type: "text" })}
            />
            <ErrorList errors={fields.symptom.errors} />
          </div>

          <div className="space-y-2">
            <Label htmlFor={fields.severity.id}>Severity</Label>
            <select
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              {...getInputProps(fields.severity, { type: "text" })}
            >
              <option value="">Select severity</option>
              {SELF_REPORT_SEVERITY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {capitalize(option)}
                </option>
              ))}
            </select>
            <ErrorList errors={fields.severity.errors} />
          </div>

          <div className="space-y-2">
            <Label htmlFor={fields.notes.id}>Notes</Label>
            <textarea
              className="min-h-28 w-full rounded-md border border-border/70 bg-background px-3 py-2 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              placeholder="Share what you noticed, how you feel, or anything worth flagging."
              maxLength={2000}
              {...getInputProps(fields.notes, { type: "text" })}
            />
            <ErrorList errors={fields.notes.errors} />
          </div>

          <DialogFooter className="flex items-center gap-2">
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isSubmitting}>
                Cancel
              </Button>
            </DialogClose>
            <LoadingButton
              buttonText="Save note"
              loadingText="Saving..."
              isPending={isSubmitting}
            />
          </DialogFooter>
        </fetcher.Form>
      </DialogContent>
    </Dialog>
  );
}

function ReportsSkeleton() {
  const placeholders = ["report-1", "report-2", "report-3", "report-4"];
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-60" />
      <div className="space-y-3">
        {placeholders.map((key) => (
          <Skeleton key={key} className="h-20 w-full" />
        ))}
      </div>
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
