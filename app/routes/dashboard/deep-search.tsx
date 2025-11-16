import { useEffect, useMemo, useRef } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import {
  data,
  redirect,
  useFetcher,
  useLoaderData,
  useNavigate,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";
import { DeepSearchReportCard } from "~/components/patient/deep-search/ReportCard";
import { DeepSearchReportViewer } from "~/components/patient/deep-search/ReportViewer";
import { DeepSearchSearchForm } from "~/components/patient/deep-search/SearchForm";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { ScrollArea } from "~/components/ui/scroll-area";
import { Separator } from "~/components/ui/separator";
import { isPatientRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import {
  type DeepSearchReportSummary,
  type DeepSearchReportView,
  getDeepSearchReport,
  listDeepSearchReports,
  triggerDeepSearch,
} from "~/lib/services/deep-search-worker.server";
import { requireUser } from "~/middlewares/auth-guard";

const DEEP_SEARCH_ROUTE = "/dashboard/deep-search" as const;

type RouteContext = {
  cloudflare: {
    env: Env;
  };
};

type LoaderData = {
  reports: DeepSearchReportSummary[];
  activeReport: DeepSearchReportView | null;
};

type ActionResult = {
  success: boolean;
  reportId?: string;
  error?: string;
};

export const meta: MetaFunction = () => [{ title: "Deep Search · Polaris" }];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.deepSearch.breadcrumb"),
    to: DEEP_SEARCH_ROUTE,
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }

  const url = new URL(request.url);
  const requestedReportId = url.searchParams.get("reportId");

  const reports = await listDeepSearchReports(user.id);
  const fallbackId =
    requestedReportId &&
    reports.some((report) => report.id === requestedReportId)
      ? requestedReportId
      : (reports.at(0)?.id ?? null);
  const activeReport = fallbackId
    ? await getDeepSearchReport(user.id, fallbackId)
    : null;

  return data<LoaderData>({
    reports,
    activeReport,
  });
}

export async function action({
  request,
  context,
}: ActionFunctionArgs & { context: RouteContext }) {
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const env = context.cloudflare.env;
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "start-deep-search") {
    const userQuery = formData.get("userQuery");
    if (typeof userQuery !== "string" || userQuery.trim().length < 8) {
      return data<ActionResult>(
        {
          success: false,
          error: "Tell us what to research (at least 8 characters).",
        },
        { status: 400 },
      );
    }
    const { reportId } = await triggerDeepSearch(env, {
      patientId: user.id,
      requestedBy: user.id,
      userQuery: userQuery.trim(),
    });
    return data<ActionResult>({ success: true, reportId });
  }

  return data<ActionResult>(
    { success: false, error: "Unknown action" },
    { status: 400 },
  );
}

export default function DeepSearchDashboardPage() {
  const { reports, activeReport } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const t = useTranslations().dashboard.deepSearch;
  const wasSubmitting = useRef(false);

  // Auto-revalidate when viewing a report that's in progress
  useEffect(() => {
    if (
      activeReport?.report.status === "processing" ||
      activeReport?.report.status === "queued"
    ) {
      const interval = setInterval(() => {
        revalidator.revalidate();
      }, 5000); // Poll every 5 seconds
      return () => clearInterval(interval);
    }
  }, [activeReport?.report.status, revalidator]);

  useEffect(() => {
    const isSubmitting = fetcher.state !== "idle";
    if (wasSubmitting.current && !isSubmitting && fetcher.data) {
      if (fetcher.data.success) {
        toast.success(
          t?.newSearch.toastSuccess ??
            "Deep Search queued. We'll notify you when it completes.",
        );
        revalidator.revalidate();
        if (fetcher.data.reportId) {
          navigate(`${DEEP_SEARCH_ROUTE}?reportId=${fetcher.data.reportId}`, {
            replace: true,
          });
        }
      } else if (fetcher.data.error) {
        toast.error(t?.newSearch.toastError ?? fetcher.data.error);
      }
    }
    wasSubmitting.current = isSubmitting;
  }, [fetcher.state, fetcher.data, navigate, revalidator, t]);

  const handleSelectReport = (reportId: string) => {
    navigate(`${DEEP_SEARCH_ROUTE}?reportId=${reportId}`);
  };

  const selectedReportId = activeReport?.report.id ?? null;

  const emptyState = reports.length === 0;

  const viewerProps = useMemo(() => {
    if (!activeReport) {
      return {
        report: null,
        rounds: [],
        citations: [],
      };
    }
    return {
      report: activeReport.report,
      rounds: activeReport.rounds,
      citations: activeReport.citations,
    };
  }, [activeReport]);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-semibold text-3xl tracking-tight">
          {t?.pageTitle ?? "Deep Search Research"}
        </h1>
        <p className="text-muted-foreground">
          {t?.pageDescription ??
            "Run an iterative Gemini + Google Search workflow to surface fresh treatment options, clinical evidence, and citations tuned to your profile."}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px,1fr]">
        {/* Mobile: Show form and results inline, previous searches at bottom */}
        <div className="space-y-4 lg:hidden">
          <Card>
            <CardHeader>
              <CardTitle>
                {t?.newSearch.title ?? "Start a new search"}
              </CardTitle>
              <CardDescription>
                {t?.newSearch.description ??
                  "Describe the clinical question or decision you're exploring."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DeepSearchSearchForm fetcher={fetcher} />
            </CardContent>
          </Card>

          <DeepSearchReportViewer
            report={viewerProps.report}
            rounds={viewerProps.rounds}
            citations={viewerProps.citations}
          />

          {!emptyState && (
            <Card>
              <CardHeader>
                <CardTitle>
                  {t?.previousSearches.title ?? "Previous searches"}
                </CardTitle>
                <CardDescription>
                  {t?.previousSearches.description ??
                    "Tap a report to view its full results."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px] pr-2">
                  <div className="space-y-3">
                    {reports.map((report) => (
                      <DeepSearchReportCard
                        key={report.id}
                        report={report}
                        isActive={report.id === selectedReportId}
                        onSelect={handleSelectReport}
                      />
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Desktop: Original sidebar layout */}
        <div className="hidden space-y-4 lg:block">
          <Card>
            <CardHeader>
              <CardTitle>
                {t?.newSearch.title ?? "Start a new search"}
              </CardTitle>
              <CardDescription>
                {t?.newSearch.description ??
                  "Describe the clinical question or decision you're exploring."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DeepSearchSearchForm fetcher={fetcher} />
            </CardContent>
          </Card>

          <Card className="h-full">
            <CardHeader>
              <CardTitle>
                {t?.previousSearches.title ?? "Previous searches"}
              </CardTitle>
              <CardDescription>
                {t?.previousSearches.description ??
                  "Select a report to see full results, round breakdown, and references."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex h-full flex-col">
              {emptyState ? (
                <p className="text-muted-foreground text-sm">
                  {t?.previousSearches.empty ??
                    "No searches yet. Start your first Deep Search above."}
                </p>
              ) : (
                <ScrollArea className="h-[380px] pr-2">
                  <div className="space-y-3">
                    {reports.map((report) => (
                      <DeepSearchReportCard
                        key={report.id}
                        report={report}
                        isActive={report.id === selectedReportId}
                        onSelect={handleSelectReport}
                      />
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="hidden space-y-4 lg:block">
          <DeepSearchReportViewer
            report={viewerProps.report}
            rounds={viewerProps.rounds}
            citations={viewerProps.citations}
          />
        </div>
      </div>

      <Separator />
      <p className="text-muted-foreground text-xs">
        {t?.reportViewer.disclaimer ??
          "Deep Search currently runs three automated research rounds. Results are not a substitute for medical advice."}
      </p>
    </div>
  );
}
