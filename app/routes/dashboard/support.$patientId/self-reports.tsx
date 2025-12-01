import {
  getFormProps,
  getInputProps,
  type SubmissionResult,
  useForm,
} from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod";
import { NotebookPenIcon, PlusIcon } from "lucide-react";
import { Suspense, useEffect, useId, useMemo, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import {
  Await,
  data,
  useFetcher,
  useLoaderData,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";

import { ErrorList, LoadingButton } from "~/components/forms";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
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
  capitalize,
  composeSelfReportSummary,
  formatSelfReportRecordedDate,
} from "~/lib/patient-insights/summaries";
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
  SELF_REPORT_SEVERITY_OPTIONS,
  selfReportEntrySchema,
} from "~/lib/validations/patient-insights";

type SelfReportSubmissionResult = SubmissionResult<string[]>;

type SelfReportActionResponse = {
  status: "success" | "error";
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
  reportsPromise: Promise<PatientSelfReport[]>;
  canManage: boolean;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response("Patient ID is required", { status: 400 });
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
    reportsPromise: getPatientSelfReports(patientId, { limit: 120 }),
    canManage: context.canManage,
  });
}

export async function action({ request, params }: ActionFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response("Patient ID is required", { status: 400 });
  }

  const context = await ensureFeatureAccess({
    request,
    patientId,
    feature: "self-reports",
    requireManage: true,
  });

  const formData = await request.formData();
  const submission = parseWithZod(formData, { schema: selfReportEntrySchema });

  if (submission.status !== "success") {
    return data<SelfReportActionResponse>(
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

    await withAuditLog(
      {
        context,
        action: "create_self_report",
        resourceType: "self_report",
        metadata: { category: entry.category, severity: entry.severity },
      },
      async () => {
        await createSelfReportEntry({
          patientId,
          category: entry.category,
          symptom: entry.symptom,
          notes: entry.notes,
          severity: entry.severity,
          recordedAt: entry.recordedAt,
        });
      },
    );

    return data<SelfReportActionResponse>(
      {
        status: "success",
        message: "Self-report entry added successfully",
        submission: submission.reply({ resetForm: true }),
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Self-report entry error", error);
    return data<SelfReportActionResponse>(
      {
        status: "error",
        message:
          error instanceof Error ? error.message : "Failed to add self-report",
        submission: submission.reply(),
      },
      { status: 500 },
    );
  }
}

export default function SupportPatientSelfReportsRoute() {
  const { reportsPromise, canManage } = useLoaderData<typeof loader>();

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
            <div className="space-y-2">
              <CardTitle className="flex items-center gap-2 text-xl">
                <NotebookPenIcon className="size-5" /> Patient Self-Reports
              </CardTitle>
              <CardDescription>
                View patient-reported symptoms, mood, and experiences.
              </CardDescription>
            </div>
            {canManage && <SelfReportEntryDialog />}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {!canManage && (
            <Alert>
              <AlertTitle>View Only Access</AlertTitle>
              <AlertDescription>
                You have read-only access to this patient's self-reports. You
                cannot add new entries.
              </AlertDescription>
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
    </>
  );
}

function SelfReportsView({ reports }: { reports: PatientSelfReport[] }) {
  const filterSelectId = useId();
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const categories = useMemo(() => {
    const set = new Set(reports.map((r) => r.category));
    return Array.from(set).sort();
  }, [reports]);

  const filteredReports = useMemo(() => {
    if (categoryFilter === "all") return reports;
    return reports.filter((r) => r.category === categoryFilter);
  }, [categoryFilter, reports]);

  const _summary = useMemo(
    () => composeSelfReportSummary(filteredReports),
    [filteredReports],
  );

  if (reports.length === 0) {
    return (
      <div className="text-center text-muted-foreground">
        No self-reports found for this patient.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Label htmlFor={filterSelectId}>Category:</Label>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger id={filterSelectId} className="w-[200px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {capitalize(cat)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        <p className="text-muted-foreground text-sm">
          {filteredReports.length} report
          {filteredReports.length !== 1 ? "s" : ""} found
        </p>

        <div className="space-y-3">
          {filteredReports.map((report) => (
            <Card key={report.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <CardTitle className="text-base">
                      {report.symptom || "Self Report"}
                    </CardTitle>
                    <CardDescription className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                      <span className="capitalize">{report.category}</span>
                      {report.severity && (
                        <>
                          <span>•</span>
                          <span className="capitalize">
                            {report.severity} severity
                          </span>
                        </>
                      )}
                      <span>•</span>
                      <span>
                        {formatSelfReportRecordedDate(report.recordedAt)}
                      </span>
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              {report.notes && (
                <CardContent>
                  <p className="text-muted-foreground text-sm">
                    {report.notes}
                  </p>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

function SelfReportEntryDialog() {
  const [open, setOpen] = useState(false);
  const fetcher = useFetcher<SelfReportActionResponse>();
  const revalidator = useRevalidator();

  const [form, fields] = useForm({
    constraint: getZodConstraint(selfReportEntrySchema),
    lastResult: fetcher.data?.submission as SubmissionResult,
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: selfReportEntrySchema });
    },
    shouldValidate: "onBlur",
    shouldRevalidate: "onInput",
  });

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.status === "success") {
      toast.success("Self-report entry added successfully");
      setOpen(false);
      revalidator.revalidate();
    }
    if (fetcher.state === "idle" && fetcher.data?.status === "error") {
      toast.error(fetcher.data.message || "Failed to add self-report");
    }
  }, [fetcher.state, fetcher.data, revalidator]);

  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger asChild>
        <Button>
          <PlusIcon className="mr-2 size-4" />
          Add Report
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Add Self-Report Entry</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Record a new self-report entry for this patient.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <fetcher.Form method="post" {...getFormProps(form)}>
          <input type="hidden" name="intent" value="self-report:create" />
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={fields.category.id}>Category</Label>
              <Select
                name={fields.category.name}
                defaultValue={fields.category.initialValue}
              >
                <SelectTrigger id={fields.category.id}>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {SELF_REPORT_CATEGORY_PRESETS.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {capitalize(cat)}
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
              <Label htmlFor={fields.symptom.id}>Symptom</Label>
              <Input
                {...getInputProps(fields.symptom, { type: "text" })}
                placeholder="e.g., Mild headache"
              />
              <ErrorList
                id={fields.symptom.errorId}
                errors={fields.symptom.errors}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.notes.id}>Notes (optional)</Label>
              <Input
                {...getInputProps(fields.notes, { type: "text" })}
                placeholder="Additional details"
              />
              <ErrorList
                id={fields.notes.errorId}
                errors={fields.notes.errors}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.severity.id}>Severity</Label>
              <Select
                name={fields.severity.name}
                defaultValue={fields.severity.initialValue}
              >
                <SelectTrigger id={fields.severity.id}>
                  <SelectValue placeholder="Select severity" />
                </SelectTrigger>
                <SelectContent>
                  {SELF_REPORT_SEVERITY_OPTIONS.map((severity) => (
                    <SelectItem key={severity} value={severity}>
                      {capitalize(severity)}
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
              <Label htmlFor={fields.recordedAt.id}>Recorded Date</Label>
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
                Cancel
              </Button>
            </ResponsiveDialogClose>
            <LoadingButton
              type="submit"
              buttonText="Add Report"
              loadingText="Adding..."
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
        <Skeleton key={i} className="h-32" />
      ))}
    </div>
  );
}
