import { getRuntimeEnv } from "@workers/shared/bindings";
import { SearchIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, useFetcher, useLoaderData, useRevalidator } from "react-router";
import { toast } from "sonner";
import { PageHeader } from "~/components/layout/page-header";
import { DeepSearchProgressCard } from "~/components/patient/deep-search/ProgressCard";
import { DeepSearchReportCard } from "~/components/patient/deep-search/ReportCard";
import { DeepSearchReportModal } from "~/components/patient/deep-search/ReportModal";
import { DeepSearchSearchForm } from "~/components/patient/deep-search/SearchForm";
import { VersionedAnalysisReportWorkspace } from "~/components/reports/analysis-report-workspace";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { ScrollArea } from "~/components/ui/scroll-area";
import { Separator } from "~/components/ui/separator";
import { isAnalysisReportV2Enabled } from "~/lib/analysis-report/versioning";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import {
  type DeepSearchReportSummary,
  type DeepSearchReportView,
  DeepSearchTriggerError,
  listDeepSearchReports,
  triggerDeepSearch,
} from "~/lib/services/deep-search-worker.server";
import {
  ensureFeatureAccess,
  withAuditLog,
} from "~/lib/services/support-workspace-features.server";

type LoaderData = {
  patientId: string;
  reports: DeepSearchReportSummary[];
  canManage: boolean;
  analysisReportV2Enabled: boolean;
};

type ActionResult = {
  success: boolean;
  reportId?: string;
  error?: string;
  message?: string;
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
    feature: "deep-search",
    requireManage: false,
  });
  let runtimeEnv: Env | undefined;
  try {
    runtimeEnv = getRuntimeEnv();
  } catch {
    runtimeEnv = undefined;
  }

  const [reports] = await Promise.all([
    listDeepSearchReports(patientId),
    logWorkspaceView({
      actorId: context.user.id,
      patientId,
      tab: "deep-search",
    }),
  ]);

  return data<LoaderData>({
    patientId,
    reports,
    canManage: context.canManage,
    analysisReportV2Enabled: isAnalysisReportV2Enabled(
      runtimeEnv ?? {},
      "deep_search",
    ),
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
        { success: false, error: "query-required" },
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
    if (error instanceof DeepSearchTriggerError) {
      return data<ActionResult>(
        { success: false, error: "insufficient-data", message: error.message },
        { status: error.statusCode },
      );
    }
    console.error("Deep search action error:", error);
    return data<ActionResult>(
      {
        success: false,
        error: "start-failed",
        message: error instanceof Error ? error.message : undefined,
      },
      { status: 500 },
    );
  }
}

export default function SupportPatientDeepSearchRoute() {
  const { patientId, reports, canManage, analysisReportV2Enabled } =
    useLoaderData<typeof loader>();
  const fetcher = useFetcher<ActionResult>();
  const revalidator = useRevalidator();
  const { language } = useI18n();
  const translations = useTranslations();
  const { supportWorkspace, dashboard } = translations;
  const t = supportWorkspace.deepSearch;
  const statusLabels = dashboard.deepSearch.reportViewer.status;
  const [selectedReportId, setSelectedReportId] = useState<string | null>(
    reports[0]?.id ?? null,
  );
  const [showNewSearch, setShowNewSearch] = useState(reports.length === 0);

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data) {
      if (fetcher.data.success) {
        toast.success(t.toasts.started);
        setShowNewSearch(false);
        revalidator.revalidate();
        if (fetcher.data.reportId) {
          setSelectedReportId(fetcher.data.reportId);
        }
      } else {
        const errorMessage =
          (fetcher.data.error &&
            t.errors[fetcher.data.error as keyof typeof t.errors]) ||
          fetcher.data.message ||
          t.toasts.failed;
        toast.error(errorMessage);
      }
    }
  }, [fetcher.state, fetcher.data, revalidator, t]);

  const handleNewSearch = () => {
    if (!canManage) {
      toast.error(t.toasts.permission);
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
          <AlertTitle>{t.viewOnly.title}</AlertTitle>
          <AlertDescription>{t.viewOnly.description}</AlertDescription>
        </Alert>
      )}

      <PageHeader
        as="h2"
        size="md"
        title={
          <span className="inline-flex items-center gap-2">
            <SearchIcon className="size-5" aria-hidden />
            {t.cardTitle}
          </span>
        }
        description={t.cardDescription}
        actions={
          canManage ? (
            <Button onClick={handleNewSearch} disabled={showNewSearch}>
              {t.actions.newSearch}
            </Button>
          ) : null
        }
      />

      <Card>
        <CardContent>
          <div className="flex flex-col gap-6 lg:flex-row">
            {/* Sidebar */}
            {reports.length > 0 && (
              <div className="w-full shrink-0 lg:w-64">
                <div className="space-y-2">
                  <h3 className="font-semibold text-sm">{t.history.title}</h3>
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
                              {statusLabels[
                                report.status as keyof typeof statusLabels
                              ] ?? report.status}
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
                  <h3 className="font-semibold text-lg">
                    {t.newSearch.heading}
                  </h3>
                  <DeepSearchSearchForm fetcher={fetcher} language={language} />
                </div>
              )}

              {showNewSearch && !canManage && (
                <div className="text-center text-muted-foreground">
                  {t.messages.manageRequired}
                </div>
              )}

              {!showNewSearch && selectedReport && (
                <VersionedAnalysisReportWorkspace
                  enabled={analysisReportV2Enabled}
                  artifact={{
                    id: selectedReport.id,
                    engine: "deep_search",
                    promptVersion: selectedReport.promptVersion,
                    schemaVersion: selectedReport.schemaVersion,
                    reportManifest: selectedReport.reportManifest,
                  }}
                  legacyViewer={
                    <DeepSearchReportViewComponent
                      report={selectedReport}
                      patientId={patientId}
                    />
                  }
                  title={t.cardTitle}
                  contextLabel={selectedReport.userQuery}
                  generationStatus={selectedReport.status}
                  defaultView="clinical"
                  productSections={[
                    {
                      id: "research-report",
                      title: t.cardTitle,
                      content: (
                        <DeepSearchReportViewComponent
                          report={selectedReport}
                          patientId={patientId}
                        />
                      ),
                      clinicalOnly: true,
                    },
                  ]}
                />
              )}

              {!showNewSearch && !selectedReport && reports.length === 0 && (
                <div className="text-center text-muted-foreground">
                  {t.messages.empty}
                </div>
              )}

              {!showNewSearch && !selectedReport && reports.length > 0 && (
                <div className="text-center text-muted-foreground">
                  {t.messages.selectFromHistory}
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
  const translations = useTranslations();
  const t = translations.supportWorkspace.deepSearch;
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

  if (isActiveOrPendingLlmJobStatus(report.status)) {
    return (
      <DeepSearchProgressCard
        report={{
          ...report,
          biomarkerContext: null,
          patientSnapshotId: null,
          patientSnapshotDocumentCount: null,
          hasNewerPatientSnapshot: false,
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
        <AlertTitle>{t.failed.title}</AlertTitle>
        <AlertDescription>{t.failed.description}</AlertDescription>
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
          open={showModal}
          onOpenChange={setShowModal}
        />
      )}
    </>
  );
}
