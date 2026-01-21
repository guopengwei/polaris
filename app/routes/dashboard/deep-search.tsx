import { getRuntimeEnv } from "@workers/shared/bindings";
import {
  AlertCircleIcon,
  HistoryIcon,
  PlusIcon,
  SearchIcon,
  SparklesIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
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
  useLocation,
  useNavigate,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";
import { PurchaseCreditsDialog } from "~/components/billing";
import { PageHeader } from "~/components/layout/page-header";
import { DeepSearchProgressCard } from "~/components/patient/deep-search/ProgressCard";
import { DeepSearchReportCard } from "~/components/patient/deep-search/ReportCard";
import { DeepSearchReportModal } from "~/components/patient/deep-search/ReportModal";
import { DeepSearchSearchForm } from "~/components/patient/deep-search/SearchForm";
import { PageFeedback } from "~/components/patient/page-feedback";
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
import { MobilePageSummary } from "~/components/ui/mobile-page-summary";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "~/components/ui/responsive-dialog";
import { ScrollArea } from "~/components/ui/scroll-area";
import { Separator } from "~/components/ui/separator";
import { useReducedMotion } from "~/hooks/use-reduced-motion";
import {
  CREDITS_PER_ANALYSIS,
  getRunsFromCredits,
} from "~/lib/constants/credits";
import {
  DEEP_SEARCH_NEW_SEARCH_QUERY_PARAM,
  DEEP_SEARCH_NEW_SEARCH_QUERY_VALUE,
} from "~/lib/constants/deep-search";
import { isPatientRole } from "~/lib/constants/roles";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  type DeepSearchReportSummary,
  type DeepSearchReportView,
  DeepSearchTriggerError,
  getDeepSearchReport,
  listDeepSearchReports,
  triggerDeepSearch,
} from "~/lib/services/deep-search-worker.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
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
  startNewSearch: boolean;
  patientName: string | null;
};

type ActionResult =
  | {
      success: boolean;
      reportId?: string;
      error?: string;
    }
  | {
      success: false;
      error: "payment_required";
      creditBalance: number;
      freeTrialRemaining: number;
    };

export const meta: MetaFunction = ({ matches }) => [
  { title: getMetaDictionary(matches).dashboard.deepSearch.pageTitle },
];

export const handle = {
  breadcrumb: (t: (key: string) => string) => [
    { label: t("dashboard.explore.breadcrumb"), to: "/dashboard/explore" },
    { label: t("dashboard.deepSearch.breadcrumb"), to: DEEP_SEARCH_ROUTE },
  ],
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver/overview");
  }
  const { language: uiLanguage } = await resolveRequestLanguage(request);

  const url = new URL(request.url);
  const startNewSearch =
    url.searchParams.get(DEEP_SEARCH_NEW_SEARCH_QUERY_PARAM) ===
    DEEP_SEARCH_NEW_SEARCH_QUERY_VALUE;
  const requestedReportId = startNewSearch
    ? null
    : url.searchParams.get("reportId");

  const reports = await listDeepSearchReports(user.id);
  const pendingReportId =
    reports.find(
      (report) => report.status === "processing" || report.status === "queued",
    )?.id ?? null;
  let fallbackId: string | null = null;

  if (!startNewSearch && requestedReportId) {
    if (reports.some((report) => report.id === requestedReportId)) {
      fallbackId = requestedReportId;
    }
  }

  if (!fallbackId && pendingReportId) {
    fallbackId = pendingReportId;
  }

  if (!fallbackId && !startNewSearch) {
    fallbackId = reports.at(0)?.id ?? null;
  }

  const activeReport = fallbackId
    ? await getDeepSearchReport(user.id, fallbackId, uiLanguage)
    : null;

  return data<LoaderData>({
    reports,
    activeReport,
    startNewSearch,
    patientName: user.name,
  });
}

export async function action({
  request,
  context,
}: ActionFunctionArgs & { context: RouteContext }) {
  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(uiLanguage);

  try {
    const { user } = await requireUser(request);
    if (!isPatientRole(user.role)) {
      throw redirect("/dashboard/caregiver/overview");
    }

    let env = context.cloudflare?.env as Env | undefined;
    if (!env) {
      try {
        env = getRuntimeEnv();
      } catch (runtimeError) {
        console.error("Deep search action missing env context", {
          hasContext: !!context,
          hasCloudflare: !!context?.cloudflare,
          url: request.url,
          method: request.method,
          error: runtimeError instanceof Error ? runtimeError.message : null,
        });
        return data<ActionResult>(
          { success: false, error: uiCopy.errors.serverConfiguration },
          { status: 500 },
        );
      }
    }

    const formData = await request.formData();
    const intent = formData.get("intent");
    const languageResolution = await resolveEffectiveAiLanguageResolution({
      request,
      user,
    });
    recordAiLanguageResolution({
      env,
      feature: "deep-search",
      userRole: user.role,
      resolution: languageResolution,
    });
    const resolvedLanguage = languageResolution.language;

    if (intent === "start-deep-search") {
      const userQuery = formData.get("userQuery");
      if (typeof userQuery !== "string" || userQuery.trim().length < 8) {
        return data<ActionResult>(
          {
            success: false,
            error: "query_too_short",
          },
          { status: 400 },
        );
      }
      const trimmedQuery = userQuery.trim();
      try {
        const { reportId } = await triggerDeepSearch(env, {
          patientId: user.id,
          requestedBy: user.id,
          userRole: user.role,
          userQuery: trimmedQuery,
          language: resolvedLanguage,
        });
        return data<ActionResult>({ success: true, reportId });
      } catch (error) {
        if (error instanceof PaymentRequiredError) {
          return data<ActionResult>({
            success: false,
            error: "payment_required",
            creditBalance: error.creditBalance,
            freeTrialRemaining: error.freeTrialRemaining,
          });
        }
        if (error instanceof DeepSearchTriggerError) {
          return data<ActionResult>(
            {
              success: false,
              error: error.code,
            },
            { status: error.statusCode },
          );
        }
        console.error("Failed to queue deep search job", error);
        return data<ActionResult>(
          {
            success: false,
            error: "start_failed",
          },
          { status: 500 },
        );
      }
    }

    return data<ActionResult>(
      { success: false, error: "unknown_action" },
      { status: 400 },
    );
  } catch (error) {
    // Re-throw redirect responses
    if (error instanceof Response) {
      throw error;
    }

    console.error("Deep search action error:", error);
    return data<ActionResult>(
      { success: false, error: uiCopy.errors.unexpected },
      { status: 500 },
    );
  }
}

export default function DeepSearchDashboardPage() {
  const { reports, activeReport, startNewSearch, patientName } =
    useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const location = useLocation();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const { language } = useI18n();
  const t = useTranslations().dashboard.deepSearch;
  const prefersReducedMotion = useReducedMotion();
  const wasSubmitting = useRef(false);
  const searchPanelRef = useRef<HTMLDivElement | null>(null);
  const [historyFilter, setHistoryFilter] = useState("");
  const [selectedQuery, setSelectedQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const filteredReports = useMemo(() => {
    const trimmed = historyFilter.trim().toLowerCase();
    if (!trimmed) {
      return reports;
    }
    return reports.filter((report) =>
      report.userQuery.toLowerCase().includes(trimmed),
    );
  }, [historyFilter, reports]);

  const selectedReportId = activeReport?.report.id ?? null;
  const requestedReportIdParam = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return params.get("reportId");
  }, [location.search]);

  // Derive view states
  const emptyState = reports.length === 0;
  const isProgressView =
    activeReport?.report.status === "processing" ||
    activeReport?.report.status === "queued";
  const isResultsView = activeReport?.report.status === "completed";
  const canShowResultsModal = Boolean(
    activeReport &&
      (activeReport.report.status === "completed" ||
        (activeReport.report.status === "failed" &&
          activeReport.rounds.length > 0)),
  );
  const showPlaceholder = !activeReport || isResultsView;
  const showHistoryEmptyState = filteredReports.length === 0;
  const shouldModalBeOpen = Boolean(
    canShowResultsModal && requestedReportIdParam,
  );
  const [isReportModalOpen, setIsReportModalOpen] = useState(shouldModalBeOpen);
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);
  const paymentRequiredToastMessage = t.newSearch.paymentRequiredToast;
  const suggestionsLabel = t.newSearch.suggestionsLabel;
  const suggestions = t.newSearch.suggestions;
  const previousSearchesCopy = t.previousSearches;
  const newSearchPlaceholderTitle = t.newSearch.placeholderTitle;
  const newSearchPlaceholderDescription = t.newSearch.placeholderDescription;

  // Payment required state
  const paymentRequired =
    fetcher.data?.success === false &&
    fetcher.data.error === "payment_required";
  const paymentData =
    paymentRequired && fetcher.data && "creditBalance" in fetcher.data
      ? (fetcher.data as {
          success: false;
          error: "payment_required";
          creditBalance: number;
          freeTrialRemaining: number;
        })
      : null;
  const paymentFreeTrialRunsRemaining = paymentData
    ? getRunsFromCredits(paymentData.freeTrialRemaining)
    : 0;

  useEffect(() => {
    setIsReportModalOpen(shouldModalBeOpen);
  }, [shouldModalBeOpen]);

  useEffect(() => {
    if (startNewSearch && searchPanelRef.current) {
      searchPanelRef.current.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    }
  }, [prefersReducedMotion, startNewSearch]);

  useEffect(() => {
    if (!paymentRequired) return;
    setShowPurchaseDialog(true);
    toast.error(paymentRequiredToastMessage);
  }, [paymentRequired, paymentRequiredToastMessage]);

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
        toast.success(t.newSearch.toastSuccess);
        revalidator.revalidate();
        if (fetcher.data.reportId) {
          navigate(`${DEEP_SEARCH_ROUTE}?reportId=${fetcher.data.reportId}`, {
            replace: true,
          });
        }
      } else if (
        fetcher.data.error &&
        fetcher.data.error !== "payment_required"
      ) {
        let message = fetcher.data.error;
        if (message === "query_too_short") {
          message = t.errors.queryTooShort;
        } else if (message === "insufficient_data") {
          message = t.errors.insufficientData;
        } else if (message === "unknown_action") {
          message = t.errors.unknownAction;
        } else if (message === "start_failed") {
          message = t.newSearch.toastError;
        } else {
          // If the server returns a safe UI string, show it directly.
          message = message || t.newSearch.toastError;
        }
        toast.error(message);
      }
    }
    wasSubmitting.current = isSubmitting;
  }, [fetcher.state, fetcher.data, navigate, revalidator, t]);

  const handleSelectReport = (reportId: string) => {
    const nextReport = reports.find((report) => report.id === reportId);
    if (
      nextReport &&
      (nextReport.status === "completed" || nextReport.status === "failed")
    ) {
      setIsReportModalOpen(true);
    }
    navigate(`${DEEP_SEARCH_ROUTE}?reportId=${reportId}`);
  };

  const handleCloseModal = () => {
    setIsReportModalOpen(false);
    navigate(DEEP_SEARCH_ROUTE, { replace: true });
  };

  const viewerProps = useMemo(() => {
    if (!activeReport) {
      return {
        report: null,
        citations: [],
      };
    }
    return {
      report: activeReport.report,
      citations: activeReport.citations,
    };
  }, [activeReport]);

  return (
    <div className="flex flex-col gap-8">
      <MobilePageSummary
        summary={t.mobileSummary.text}
        nextStepLabel={t.mobileSummary.nextStep}
        nextStepOnClick={() => {
          const trigger = document.querySelector(
            "[data-new-search-trigger]",
          ) as HTMLButtonElement;
          trigger?.click();
        }}
      />
      <PageHeader
        size="lg"
        title={t.pageTitle}
        description={t.pageDescription}
        actions={
          <ResponsiveDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <ResponsiveDialogTrigger asChild>
              <Button size="sm" data-new-search-trigger>
                <PlusIcon className="mr-2 h-4 w-4" />
                {t.newSearch.button}
              </Button>
            </ResponsiveDialogTrigger>
            <ResponsiveDialogContent className="sm:max-w-2xl">
              <ResponsiveDialogHeader>
                <ResponsiveDialogTitle>
                  {t.newSearch.title}
                </ResponsiveDialogTitle>
                <ResponsiveDialogDescription>
                  {t.newSearch.description}
                </ResponsiveDialogDescription>
              </ResponsiveDialogHeader>
              <DeepSearchSearchForm
                fetcher={fetcher}
                defaultQuery={selectedQuery}
                language={language}
              />
            </ResponsiveDialogContent>
          </ResponsiveDialog>
        }
      />

      {isProgressView && activeReport && (
        <DeepSearchProgressCard
          report={activeReport.report}
          rounds={activeReport.rounds}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-[360px,1fr]">
        <div className="space-y-4" ref={searchPanelRef}>
          <Card>
            <CardHeader>
              <CardTitle>{t.newSearch.title}</CardTitle>
              <CardDescription>{t.newSearch.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <DeepSearchSearchForm
                  key={selectedQuery}
                  fetcher={fetcher}
                  defaultQuery={selectedQuery}
                  language={language}
                />

                {paymentRequired && paymentData && (
                  <Alert
                    variant="destructive"
                    className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950"
                  >
                    <AlertCircleIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    <AlertTitle className="text-amber-800 dark:text-amber-200">
                      {t.credits.title}
                    </AlertTitle>
                    <AlertDescription className="text-amber-700 dark:text-amber-300">
                      <p className="mb-3">
                        {t.credits.description.replace(
                          "{credits}",
                          String(CREDITS_PER_ANALYSIS),
                        )}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-sm">
                        {paymentData.creditBalance > 0 && (
                          <span>
                            {t.credits.available
                              .replace(
                                "{count}",
                                String(paymentData.creditBalance),
                              )
                              .replace(
                                "{s}",
                                paymentData.creditBalance !== 1 ? "s" : "",
                              )}
                          </span>
                        )}
                        {paymentData.freeTrialRemaining > 0 && (
                          <span>
                            {t.credits.freeTrial
                              .replace(
                                "{runs}",
                                String(paymentFreeTrialRunsRemaining),
                              )
                              .replace(
                                "{s_runs}",
                                paymentFreeTrialRunsRemaining !== 1 ? "s" : "",
                              )
                              .replace(
                                "{credits}",
                                String(paymentData.freeTrialRemaining),
                              )
                              .replace(
                                "{s_credits}",
                                paymentData.freeTrialRemaining !== 1 ? "s" : "",
                              )}
                          </span>
                        )}
                      </div>
                      <div className="mt-4">
                        <Button
                          size="sm"
                          onClick={() => setShowPurchaseDialog(true)}
                          className="bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600"
                        >
                          <SparklesIcon className="mr-2 h-4 w-4" />
                          {t.credits.purchase}
                        </Button>
                      </div>
                    </AlertDescription>
                  </Alert>
                )}

                <div className="space-y-3 rounded-lg border border-dashed bg-muted/40 p-4">
                  <p className="font-medium text-muted-foreground text-sm">
                    {suggestionsLabel}
                  </p>
                  <ul className="space-y-2 text-muted-foreground text-sm">
                    {suggestions.map((suggestion: string) => (
                      <li key={suggestion}>
                        <button
                          type="button"
                          className="w-full cursor-pointer rounded-md bg-background/60 p-3 text-left shadow-sm transition-colors hover:bg-background"
                          onClick={() => setSelectedQuery(suggestion)}
                        >
                          {suggestion}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="space-y-3">
              <div className="flex items-center gap-2 font-semibold text-muted-foreground text-sm">
                <HistoryIcon className="size-4" aria-hidden />
                <span>{t.previousSearches.title}</span>
              </div>
              <CardDescription>
                {t.previousSearches.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Input
                  value={historyFilter}
                  onChange={(event) => setHistoryFilter(event.target.value)}
                  placeholder={previousSearchesCopy.filterPlaceholder}
                  aria-label={previousSearchesCopy.filterPlaceholder}
                />
                {historyFilter.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setHistoryFilter("")}
                  >
                    {previousSearchesCopy.clearFilter}
                  </Button>
                )}
              </div>

              {emptyState ? (
                <p className="text-muted-foreground text-sm">
                  {previousSearchesCopy.empty}
                </p>
              ) : showHistoryEmptyState ? (
                <div className="rounded-lg border border-dashed bg-muted/30 p-4 text-center text-muted-foreground text-sm">
                  {previousSearchesCopy.noMatches}
                </div>
              ) : (
                <ScrollArea className="pr-2 lg:max-h-[min(60svh,28rem)]">
                  <div className="space-y-3">
                    {filteredReports.map((report) => (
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

        <div className="space-y-4">
          {showPlaceholder && (
            <Card className="flex min-h-[320px] flex-col items-center justify-center text-center">
              <SearchIcon
                className="mb-4 size-10 text-muted-foreground"
                aria-hidden
              />
              <CardTitle className="text-xl">
                {emptyState
                  ? newSearchPlaceholderTitle
                  : previousSearchesCopy.placeholderTitle}
              </CardTitle>
              <CardDescription className="mt-2 text-base">
                {emptyState
                  ? newSearchPlaceholderDescription
                  : previousSearchesCopy.placeholderDescription}
              </CardDescription>
              {!emptyState && (
                <Button
                  className="mt-6"
                  variant="outline"
                  onClick={() => {
                    const fallbackReportId =
                      filteredReports[0]?.id ?? reports[0]?.id;
                    if (fallbackReportId) {
                      handleSelectReport(fallbackReportId);
                    }
                  }}
                >
                  {previousSearchesCopy.viewLatest}
                </Button>
              )}
            </Card>
          )}
        </div>
      </div>

      <Separator />
      <p className="text-muted-foreground text-xs">
        {t.reportViewer.disclaimer}
      </p>

      <DeepSearchReportModal
        open={isReportModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            handleCloseModal();
          }
        }}
        report={viewerProps.report}
        citations={viewerProps.citations}
        patientName={patientName}
      />

      <PageFeedback page="dashboard_deep_search" />

      <PurchaseCreditsDialog
        open={showPurchaseDialog}
        onOpenChange={setShowPurchaseDialog}
      />
    </div>
  );
}
