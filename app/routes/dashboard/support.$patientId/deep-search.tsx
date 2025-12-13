import { getRuntimeEnv } from "@workers/shared/bindings";
import { SearchIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, useFetcher, useLoaderData, useRevalidator } from "react-router";
import { toast } from "sonner";
import { DeepSearchProgressCard } from "~/components/patient/deep-search/ProgressCard";
import { DeepSearchReportCard } from "~/components/patient/deep-search/ReportCard";
import { DeepSearchReportModal } from "~/components/patient/deep-search/ReportModal";
import { DeepSearchSearchForm } from "~/components/patient/deep-search/SearchForm";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { ScrollArea } from "~/components/ui/scroll-area";
import { Separator } from "~/components/ui/separator";
import { useI18n } from "~/lib/i18n/context";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import {
  type DeepSearchReportSummary,
  type DeepSearchReportView,
  listDeepSearchReports,
  triggerDeepSearch,
} from "~/lib/services/deep-search-worker.server";
import {
  ensureFeatureAccess,
  withAuditLog,
} from "~/lib/services/support-workspace-features.server";

const _DEEP_SEARCH_SUGGESTIONS = [
  "What are the latest treatment options for this cancer type and stage?",
  "Compare side effects and effectiveness of current treatment alternatives.",
  "What do the biomarker results mean for treatment options?",
  "Explore immunotherapy options available for this condition.",
] as const;

type LoaderData = {
  patientId: string;
  reports: DeepSearchReportSummary[];
  canManage: boolean;
};

type ActionResult = {
  success: boolean;
  reportId?: string;
  error?: string;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response("Patient ID is required", { status: 400 });
  }

  const context = await ensureFeatureAccess({
    request,
    patientId,
    feature: "deep-search",
    requireManage: false,
  });

  // Log workspace view
  await logWorkspaceView({
    actorId: context.user.id,
    patientId,
    tab: "deep-search",
  });

  const reports = await listDeepSearchReports(patientId);

  return data<LoaderData>({
    patientId,
    reports,
    canManage: context.canManage,
  });
}

export async function action({ request, params }: ActionFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response("Patient ID is required", { status: 400 });
  }

  // Require manage permission to trigger searches
  const context = await ensureFeatureAccess({
    request,
    patientId,
    feature: "deep-search",
    requireManage: true,
  });

  try {
    const env = getRuntimeEnv();
    const formData = await request.formData();
    const query = formData.get("userQuery") ?? formData.get("query");
    if (typeof query !== "string" || query.trim().length === 0) {
      return data<ActionResult>(
        { success: false, error: "Query is required" },
        { status: 400 },
      );
    }

    const languageResolution = await resolveEffectiveAiLanguageResolution({
      request,
      user: context.user,
    });
    recordAiLanguageResolution({
      env,
      feature: "deep-search.support",
      userRole: context.user.role,
      resolution: languageResolution,
    });
    const language = languageResolution.language;

    const { reportId } = await withAuditLog(
      {
        context,
        action: "trigger_deep_search",
        resourceType: "deep_search",
        metadata: { query: query.trim(), language },
      },
      async () => {
        return await triggerDeepSearch(env, {
          patientId,
          requestedBy: context.user.id,
          userRole: context.user.role,
          userQuery: query.trim(),
          language,
        });
      },
    );

    return data<ActionResult>({ success: true, reportId });
  } catch (error) {
    console.error("Deep search action error:", error);
    return data<ActionResult>(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to start search",
      },
      { status: 500 },
    );
  }
}

export default function SupportPatientDeepSearchRoute() {
  const { patientId, reports, canManage } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<ActionResult>();
  const revalidator = useRevalidator();
  const { language } = useI18n();
  const [selectedReportId, setSelectedReportId] = useState<string | null>(
    reports[0]?.id ?? null,
  );
  const [showNewSearch, setShowNewSearch] = useState(reports.length === 0);

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data) {
      if (fetcher.data.success) {
        toast.success("Deep search started successfully");
        setShowNewSearch(false);
        revalidator.revalidate();
        if (fetcher.data.reportId) {
          setSelectedReportId(fetcher.data.reportId);
        }
      } else {
        toast.error(fetcher.data.error || "Failed to start search");
      }
    }
  }, [fetcher.state, fetcher.data, revalidator]);

  const handleNewSearch = () => {
    if (!canManage) {
      toast.error("You need manage permission to run searches");
      return;
    }
    setShowNewSearch(true);
    setSelectedReportId(null);
  };

  const selectedReport = useMemo(() => {
    return reports.find((r) => r.id === selectedReportId) ?? null;
  }, [reports, selectedReportId]);

  return (
    <div className="space-y-6">
      {!canManage && (
        <Alert>
          <AlertTitle>View Only Access</AlertTitle>
          <AlertDescription>
            You have read-only access to this patient's deep searches. You
            cannot run new searches.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <SearchIcon className="size-5" />
                Deep Literature Search
              </CardTitle>
              <CardDescription>
                Search medical literature for patient-specific insights.
              </CardDescription>
            </div>
            {canManage && (
              <Button onClick={handleNewSearch} disabled={showNewSearch}>
                New Search
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-6">
            {/* Sidebar */}
            {reports.length > 0 && (
              <div className="w-64 shrink-0">
                <div className="space-y-2">
                  <h3 className="font-semibold text-sm">Search History</h3>
                  <ScrollArea className="h-96">
                    <div className="space-y-2">
                      {reports.map((report) => (
                        <Button
                          key={report.id}
                          variant={
                            selectedReportId === report.id
                              ? "secondary"
                              : "ghost"
                          }
                          className="w-full justify-start text-left"
                          onClick={() => {
                            setSelectedReportId(report.id);
                            setShowNewSearch(false);
                          }}
                        >
                          <div className="truncate">
                            <div className="truncate font-medium text-sm">
                              {report.userQuery}
                            </div>
                            <div className="text-muted-foreground text-xs">
                              {report.status}
                            </div>
                          </div>
                        </Button>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              </div>
            )}

            <Separator orientation="vertical" className="h-auto" />

            {/* Main Content */}
            <div className="flex-1">
              {showNewSearch && canManage && (
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg">Start New Search</h3>
                  <DeepSearchSearchForm fetcher={fetcher} language={language} />
                </div>
              )}

              {showNewSearch && !canManage && (
                <div className="text-center text-muted-foreground">
                  You need manage permission to run new searches.
                </div>
              )}

              {!showNewSearch && selectedReport && (
                <DeepSearchReportViewComponent
                  report={selectedReport}
                  patientId={patientId}
                />
              )}

              {!showNewSearch && !selectedReport && reports.length === 0 && (
                <div className="text-center text-muted-foreground">
                  No searches found. Start a new search to begin.
                </div>
              )}

              {!showNewSearch && !selectedReport && reports.length > 0 && (
                <div className="text-center text-muted-foreground">
                  Select a search from history to view results.
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function DeepSearchReportViewComponent({
  report,
  patientId,
}: {
  report: DeepSearchReportSummary;
  patientId: string;
}) {
  const [fullReport, setFullReport] = useState<DeepSearchReportView | null>(
    null,
  );
  const [showModal, setShowModal] = useState(false);
  const [_isLoading, setIsLoading] = useState(false);

  const loadFullReport = async () => {
    if (fullReport) {
      setShowModal(true);
      return;
    }
    setIsLoading(true);
    try {
      const response = await fetch(
        `/api/deep-search/reports/${report.id}?patientId=${patientId}`,
      );
      if (response.ok) {
        const data = (await response.json()) as DeepSearchReportView;
        setFullReport(data);
        setShowModal(true);
      }
    } catch (error) {
      console.error("Failed to load report:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (report.status === "queued" || report.status === "processing") {
    return (
      <DeepSearchProgressCard
        report={{
          ...report,
          biomarkerContext: null,
          patientSnapshotId: null,
          contextSummary: null,
          fullReport: null,
          metadata: null,
        }}
        rounds={[]}
      />
    );
  }

  if (report.status === "failed") {
    return (
      <Alert variant="destructive">
        <AlertTitle>Search Failed</AlertTitle>
        <AlertDescription>
          The search encountered an error. Please try again.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <>
      <DeepSearchReportCard report={report} onSelect={loadFullReport} />
      {showModal && fullReport && (
        <DeepSearchReportModal
          report={fullReport.report}
          citations={fullReport.citations}
          rounds={fullReport.rounds}
          open={showModal}
          onOpenChange={setShowModal}
        />
      )}
    </>
  );
}
