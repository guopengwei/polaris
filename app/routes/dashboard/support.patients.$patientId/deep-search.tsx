import { getRuntimeEnv } from "@workers/shared/bindings";
import { SearchIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, useFetcher, useLoaderData, useRevalidator } from "react-router";
import { toast } from "sonner";
import { PageHeader } from "~/components/layout/page-header";
import { DeepSearchProgressCard } from "~/components/patient/deep-search/ProgressCard";
import { DeepSearchReportCard } from "~/components/patient/deep-search/ReportCard";
import { DeepSearchReportModal } from "~/components/patient/deep-search/ReportModal";
import { DeepSearchSearchForm } from "~/components/patient/deep-search/SearchForm";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { ScrollArea } from "~/components/ui/scroll-area";
import { Separator } from "~/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { consumeFetcherDataOnce } from "~/lib/fetcher/consume-fetcher-data-once";
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import { createLogger } from "~/lib/observability/logger";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import { deepSearchPermitted } from "~/lib/services/deep-search-scope.server";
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

const logger = /* @__PURE__ */ createLogger(
  "dashboard.support.patients.$patientId.deep-search",
);

type LoaderData = {
  patientId: string;
  reports: DeepSearchReportSummary[];
  canManage: boolean;
  searchAvailable: boolean;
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
    searchAvailable: deepSearchPermitted(getRuntimeEnv()),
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
        {
          success: false,
          error:
            error.code === "insufficient_data"
              ? "insufficient-data"
              : "start-failed",
          message: error.message,
        },
        { status: error.statusCode },
      );
    }
    logger.error("Deep search action error", undefined, error);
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
  const data = useLoaderData<typeof loader>();
  return <ScopedDeepSearch key={data.patientId} {...data} />;
}

function ScopedDeepSearch({
  patientId,
  reports,
  canManage,
  searchAvailable,
}: LoaderData) {
  const canSearch = canManage && searchAvailable;
  const fetcher = useFetcher<ActionResult>({
    key: `support-deep-search-${patientId}`,
  });
  const revalidator = useRevalidator();
  const { language } = useI18n();
  const translations = useTranslations();
  const { supportWorkspace, dashboard } = translations;
  const t = supportWorkspace.deepSearch;
  const researchTabs = dashboard.deepSearch;
  const statusLabels = dashboard.deepSearch.reportViewer.status;
  const [selectedReportId, setSelectedReportId] = useState<string | null>(
    reports[0]?.id ?? null,
  );
  const [showNewSearch, setShowNewSearch] = useState(
    canSearch && reports.length === 0,
  );

  const lastDataRef = useRef({ current: fetcher.data, scope: patientId });
  useEffect(() => {
    const completed = consumeFetcherDataOnce(
      fetcher.state,
      fetcher.data,
      lastDataRef.current,
      patientId,
    );
    if (!completed) return;
    if (completed.success) {
      toast.success(t.toasts.started);
      setShowNewSearch(false);
      revalidator.revalidate();
      if (completed.reportId) {
        setSelectedReportId(completed.reportId);
      }
    } else {
      const errorMessage =
        (completed.error &&
          t.errors[completed.error as keyof typeof t.errors]) ||
        completed.message ||
        t.toasts.failed;
      toast.error(errorMessage);
    }
  }, [patientId, fetcher.state, fetcher.data, revalidator, t]);

  const handleNewSearch = () => {
    if (!canSearch) {
      toast.error(t.toasts.permission);
      return;
    }
    setShowNewSearch(true);
    setSelectedReportId(null);
  };

  const handleResearchTabChange = (value: string) => {
    if (value === "new-search") {
      handleNewSearch();
      return;
    }
    setShowNewSearch(false);
    setSelectedReportId((current) => current ?? reports[0]?.id ?? null);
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
      />

      <Tabs
        value={canSearch && showNewSearch ? "new-search" : "previous-searches"}
        onValueChange={handleResearchTabChange}
        className="space-y-6"
      >
        <TabsList className="grid h-auto w-full grid-cols-2">
          <TabsTrigger
            value="new-search"
            className="min-h-11"
            disabled={!canSearch}
          >
            {researchTabs.newSearch.title}
          </TabsTrigger>
          <TabsTrigger value="previous-searches" className="min-h-11">
            {researchTabs.previousSearches.title}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="new-search" className="mt-0">
          <Card>
            <CardContent className="pt-6">
              {canSearch && (
                <DeepSearchSearchForm fetcher={fetcher} language={language} />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="previous-searches" className="mt-0">
          <Card>
            <CardContent>
              <div className="flex flex-col gap-6 lg:flex-row">
                {reports.length > 0 ? (
                  <>
                    <div className="w-full shrink-0 lg:w-64">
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
                              onClick={() => setSelectedReportId(report.id)}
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
                    <Separator orientation="vertical" className="h-auto" />
                  </>
                ) : null}

                <div className="min-w-0 flex-1">
                  {selectedReportId ? (
                    <SelectedReport
                      key={JSON.stringify([patientId, selectedReportId])}
                      reportId={selectedReportId}
                      report={selectedReport}
                      patientId={patientId}
                    />
                  ) : reports.length === 0 ? (
                    <div className="text-center text-muted-foreground">
                      {t.messages.empty}
                    </div>
                  ) : (
                    <div className="text-center text-muted-foreground">
                      {t.messages.selectFromHistory}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function reportUrl(patientId: string, reportId: string) {
  return `/api/deep-search/reports/${encodeURIComponent(reportId)}?patientId=${encodeURIComponent(patientId)}`;
}

function reportRevision(report: DeepSearchReportSummary) {
  return JSON.stringify([
    report.id,
    report.status,
    report.createdAt,
    report.updatedAt,
    report.completedAt,
    report.promptVersion,
    report.schemaVersion,
    report.pdfKey,
  ]);
}

function SelectedReport({
  report,
  patientId,
  reportId,
}: {
  report: DeepSearchReportSummary | null;
  patientId: string;
  reportId: string;
}) {
  const [observed, setObserved] = useState<DeepSearchReportSummary | null>(
    null,
  );
  const revalidator = useRevalidator();
  const { common } = useTranslations();
  const current =
    observed &&
    (!report ||
      (observed.createdAt === report.createdAt &&
        isActiveOrPendingLlmJobStatus(report.status) &&
        observed.updatedAt >= report.updatedAt))
      ? observed
      : report;
  // An admission receipt can precede (or fall outside) the latest list.
  const active = !current || isActiveOrPendingLlmJobStatus(current.status);
  useTargetedPolling<
    { patientId: string; report: DeepSearchReportSummary },
    DeepSearchReportSummary
  >({
    url: active ? `${reportUrl(patientId, reportId)}&view=summary` : null,
    isEnabled: active,
    pendingItems: current ? [current] : [],
    getQueuedAt: (item) => item.startedAt ?? item.createdAt,
    intervals: { shortMs: 5000, mediumMs: 7000, longMs: 10000 },
    onData(payload) {
      const next = payload?.report;
      if (
        !active ||
        !next ||
        payload.patientId !== patientId ||
        next.id !== reportId ||
        (current &&
          (current.createdAt !== next.createdAt ||
            next.updatedAt < current.updatedAt))
      )
        return;
      setObserved(next);
      if (!isActiveOrPendingLlmJobStatus(next.status))
        void revalidator.revalidate();
    },
  });
  return current ? (
    <DeepSearchReportViewComponent
      key={reportRevision(current)}
      report={current}
      patientId={patientId}
    />
  ) : (
    <output>{common.status.processing}</output>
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
  const request = useRef<AbortController | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const revalidator = useRevalidator();
  useEffect(() => () => request.current?.abort(), []);

  const loadFullReport = async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setFullReport(null);
    setFailed(false);
    setIsLoading(true);
    try {
      const response = await fetch(reportUrl(patientId, report.id), {
        signal: controller.signal,
        cache: "no-store",
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error("Report unavailable");
      const payload = (await response.json()) as DeepSearchReportView & {
        patientId: string;
      };
      if (controller.signal.aborted) return;
      if (
        payload?.patientId !== patientId ||
        !payload.report ||
        reportRevision(payload.report) !== reportRevision(report) ||
        !Array.isArray(payload.citations)
      ) {
        void revalidator.revalidate();
        setFailed(true);
        return;
      }
      setFullReport(payload);
    } catch {
      if (!controller.signal.aborted) setFailed(true);
    } finally {
      if (!controller.signal.aborted) setIsLoading(false);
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
          metadata: report.phase ? { phase: report.phase } : null,
        }}
        rounds={[]}
      />
    );
  }

  if (report.status !== "completed") {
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
      {isLoading && <output>{translations.common.status.processing}</output>}
      {failed && (
        <p role="alert" className="text-destructive">
          {translations.errors.boundary.unexpectedDetail}
        </p>
      )}
      {fullReport && (
        <DeepSearchReportModal
          report={fullReport.report}
          citations={fullReport.citations}
          open
          onOpenChange={(open) => {
            if (!open) setFullReport(null);
          }}
        />
      )}
    </>
  );
}
