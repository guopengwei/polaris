import {
  AlertCircleIcon,
  HistoryIcon,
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
import { Input } from "~/components/ui/input";
import { ScrollArea } from "~/components/ui/scroll-area";
import { Separator } from "~/components/ui/separator";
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
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import {
  type DeepSearchReportSummary,
  type DeepSearchReportView,
  getDeepSearchReport,
  listDeepSearchReports,
  triggerDeepSearch,
} from "~/lib/services/deep-search-worker.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { requireUser } from "~/middlewares/auth-guard";

const DEEP_SEARCH_ROUTE = "/dashboard/deep-search" as const;
const ROUTE_LOG_SCOPE = "dashboard:deep-search" as const;
const ROUND_SUMMARY_FALLBACK = "Unable to generate summary for this round.";
const DEFAULT_DEEP_SEARCH_COPY = {
  paymentRequiredToast: "Add credits to start a deep search.",
  newSearch: {
    suggestionsLabel: "Need inspiration?",
    suggestions: [
      "What are the latest treatment options for my cancer type and stage?",
      "Compare side effects and effectiveness of my current treatment " +
        "alternatives.",
      "What do my biomarker results mean for my treatment options?",
      "Explore immunotherapy options available for my condition.",
    ],
    placeholderTitle: "Kick off your first Deep Search",
    placeholderDescription:
      "Tell us what to research and we will run a 3-round Gemini + " +
      "Google Search workflow for you.",
  },
  previousSearches: {
    filterPlaceholder: "Filter by diagnosis, biomarker, or treatment",
    clearFilter: "Clear",
    empty: "No searches yet. Start your first Deep Search above.",
    noMatches: "No searches match your filter.",
    placeholderTitle: "Select a report to view results",
    placeholderDescription:
      "Use the panel on the left to reopen a report or create a fresh query.",
    viewLatest: "View latest report",
  },
} as const;

type RouteLogLevel = "debug" | "info" | "warn" | "error";

function logRouteEvent(
  level: RouteLogLevel,
  message: string,
  meta?: Record<string, unknown>,
) {
  const payload = meta
    ? { scope: ROUTE_LOG_SCOPE, ...meta }
    : { scope: ROUTE_LOG_SCOPE };
  switch (level) {
    case "debug":
      console.debug(message, payload);
      break;
    case "info":
      console.info(message, payload);
      break;
    case "warn":
      console.warn(message, payload);
      break;
    case "error":
      console.error(message, payload);
      break;
    default:
      console.log(message, payload);
  }
}

function previewForLog(value: string | null | undefined, length = 160) {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length <= length) {
    return trimmed;
  }
  return `${trimmed.slice(0, length)}...`;
}

function isFallbackRoundSummary(summary: string | null | undefined) {
  if (!summary) {
    return true;
  }
  return summary.trim() === ROUND_SUMMARY_FALLBACK;
}

type RouteContext = {
  cloudflare: {
    env: Env;
  };
};

type LoaderData = {
  reports: DeepSearchReportSummary[];
  activeReport: DeepSearchReportView | null;
  startNewSearch: boolean;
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
  const startNewSearch =
    url.searchParams.get(DEEP_SEARCH_NEW_SEARCH_QUERY_PARAM) ===
    DEEP_SEARCH_NEW_SEARCH_QUERY_VALUE;
  const requestedReportId = startNewSearch
    ? null
    : url.searchParams.get("reportId");
  logRouteEvent("info", "Loading deep search dashboard", {
    patientId: user.id,
    requestedReportId,
    startNewSearch,
  });

  const reports = await listDeepSearchReports(user.id);
  const pendingReportId =
    reports.find(
      (report) => report.status === "processing" || report.status === "queued",
    )?.id ?? null;
  let fallbackId: string | null = null;

  if (!startNewSearch && requestedReportId) {
    if (reports.some((report) => report.id === requestedReportId)) {
      fallbackId = requestedReportId;
    } else {
      logRouteEvent("warn", "Requested deep search report not found", {
        patientId: user.id,
        requestedReportId,
      });
    }
  }

  if (!fallbackId && pendingReportId) {
    fallbackId = pendingReportId;
    logRouteEvent("info", "Auto-selected pending deep search report", {
      patientId: user.id,
      pendingReportId,
      startNewSearch,
    });
  }

  if (!fallbackId && !startNewSearch) {
    fallbackId = reports.at(0)?.id ?? null;
  }

  logRouteEvent("debug", "Resolved deep search report list", {
    patientId: user.id,
    reportCount: reports.length,
    fallbackId,
  });
  const activeReport = fallbackId
    ? await getDeepSearchReport(user.id, fallbackId)
    : null;

  if (activeReport) {
    logRouteEvent("info", "Active deep search report loaded", {
      patientId: user.id,
      reportId: activeReport.report.id,
      status: activeReport.report.status,
      totalRounds: activeReport.report.totalRounds,
      currentRound: activeReport.report.currentRound,
      roundCount: activeReport.rounds.length,
    });
    const fallbackRounds = activeReport.rounds
      .filter((round) => isFallbackRoundSummary(round.summary))
      .map((round) => round.roundNumber);
    if (fallbackRounds.length > 0) {
      logRouteEvent(
        "warn",
        "Active deep search report has fallback summaries",
        {
          patientId: user.id,
          reportId: activeReport.report.id,
          fallbackRounds,
        },
      );
    }
  } else {
    logRouteEvent("debug", "No active deep search report available", {
      patientId: user.id,
      fallbackId,
    });
  }

  return data<LoaderData>({
    reports,
    activeReport,
    startNewSearch,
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
  logRouteEvent("info", "Processing deep search action", {
    patientId: user.id,
    intent: typeof intent === "string" ? intent : null,
    language: resolvedLanguage,
  });

  if (intent === "start-deep-search") {
    const userQuery = formData.get("userQuery");
    if (typeof userQuery !== "string" || userQuery.trim().length < 8) {
      logRouteEvent(
        "warn",
        "Rejected deep search request due to invalid query",
        {
          patientId: user.id,
          queryLength:
            typeof userQuery === "string" ? userQuery.trim().length : null,
        },
      );
      return data<ActionResult>(
        {
          success: false,
          error: "query_too_short",
        },
        { status: 400 },
      );
    }
    const trimmedQuery = userQuery.trim();
    logRouteEvent("info", "Queueing deep search request", {
      patientId: user.id,
      queryPreview: previewForLog(trimmedQuery),
      queryLength: trimmedQuery.length,
    });
    try {
      const { reportId } = await triggerDeepSearch(env, {
        patientId: user.id,
        requestedBy: user.id,
        userRole: user.role,
        userQuery: trimmedQuery,
        language: resolvedLanguage,
      });
      logRouteEvent("info", "Deep search request enqueued", {
        patientId: user.id,
        reportId,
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
      throw error;
    }
  }

  logRouteEvent("warn", "Unknown deep search action intent", {
    patientId: user.id,
    intent: typeof intent === "string" ? intent : null,
  });
  return data<ActionResult>(
    { success: false, error: "unknown_action" },
    { status: 400 },
  );
}

export default function DeepSearchDashboardPage() {
  const { reports, activeReport, startNewSearch } =
    useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const location = useLocation();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const { language } = useI18n();
  const t = useTranslations().dashboard.deepSearch;
  const wasSubmitting = useRef(false);
  const searchPanelRef = useRef<HTMLDivElement | null>(null);
  const [historyFilter, setHistoryFilter] = useState("");
  const [selectedQuery, setSelectedQuery] = useState("");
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
  const paymentRequiredToastMessage =
    t?.newSearch?.paymentRequiredToast ??
    DEFAULT_DEEP_SEARCH_COPY.paymentRequiredToast;
  const suggestionsLabel =
    t?.newSearch?.suggestionsLabel ??
    DEFAULT_DEEP_SEARCH_COPY.newSearch.suggestionsLabel;
  const suggestions =
    t?.newSearch?.suggestions ?? DEFAULT_DEEP_SEARCH_COPY.newSearch.suggestions;
  const previousSearchesCopy = {
    filterPlaceholder:
      t?.previousSearches.filterPlaceholder ??
      DEFAULT_DEEP_SEARCH_COPY.previousSearches.filterPlaceholder,
    clearFilter:
      t?.previousSearches.clearFilter ??
      DEFAULT_DEEP_SEARCH_COPY.previousSearches.clearFilter,
    empty:
      t?.previousSearches.empty ??
      DEFAULT_DEEP_SEARCH_COPY.previousSearches.empty,
    noMatches:
      t?.previousSearches.noMatches ??
      DEFAULT_DEEP_SEARCH_COPY.previousSearches.noMatches,
    placeholderTitle:
      t?.previousSearches.placeholderTitle ??
      DEFAULT_DEEP_SEARCH_COPY.previousSearches.placeholderTitle,
    placeholderDescription:
      t?.previousSearches.placeholderDescription ??
      DEFAULT_DEEP_SEARCH_COPY.previousSearches.placeholderDescription,
    viewLatest:
      t?.previousSearches.viewLatest ??
      DEFAULT_DEEP_SEARCH_COPY.previousSearches.viewLatest,
  };
  const newSearchPlaceholderTitle =
    t?.newSearch.placeholderTitle ??
    DEFAULT_DEEP_SEARCH_COPY.newSearch.placeholderTitle;
  const newSearchPlaceholderDescription =
    t?.newSearch.placeholderDescription ??
    DEFAULT_DEEP_SEARCH_COPY.newSearch.placeholderDescription;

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
        behavior: "smooth",
        block: "start",
      });
    }
  }, [startNewSearch]);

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
      } else if (
        fetcher.data.error &&
        fetcher.data.error !== "payment_required"
      ) {
        let message = fetcher.data.error;
        if (message === "query_too_short") {
          message = t?.errors?.queryTooShort ?? message;
        } else if (message === "unknown_action") {
          message = t?.errors?.unknownAction ?? message;
        } else {
          message = t?.newSearch.toastError ?? message;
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
    <div className="space-y-8">
      <div className="sr-only">
        <h1>{t?.pageTitle ?? "Deep Search Research"}</h1>
        <p>
          {t?.pageDescription ??
            "Run an iterative Gemini + Google Search workflow to surface fresh treatment options, clinical evidence, and citations tuned to your profile."}
        </p>
      </div>

      <DeepSearchHero t={t} />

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
              <CardTitle>
                {t?.newSearch.title ?? "Start a new search"}
              </CardTitle>
              <CardDescription>
                {t?.newSearch.description ??
                  "Describe the clinical question or decision you are exploring."}
              </CardDescription>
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
                      {t?.credits?.title}
                    </AlertTitle>
                    <AlertDescription className="text-amber-700 dark:text-amber-300">
                      <p className="mb-3">
                        {t?.credits?.description.replace(
                          "{credits}",
                          String(CREDITS_PER_ANALYSIS),
                        )}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-sm">
                        {paymentData.creditBalance > 0 && (
                          <span>
                            {t?.credits?.available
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
                            {t?.credits?.freeTrial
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
                          {t?.credits?.purchase}
                        </Button>
                      </div>
                    </AlertDescription>
                  </Alert>
                )}

                <div className="space-y-3 rounded-lg border border-dashed bg-muted/40 p-4">
                  <p className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">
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
              <div className="flex items-center gap-2 font-medium text-muted-foreground text-sm uppercase tracking-wide">
                <HistoryIcon className="size-4" aria-hidden />
                <span>{t?.previousSearches.title ?? "All searches"}</span>
              </div>
              <CardDescription>
                {t?.previousSearches.description ??
                  "Reopen completed reports or monitor in-progress searches."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Input
                  value={historyFilter}
                  onChange={(event) => setHistoryFilter(event.target.value)}
                  placeholder={previousSearchesCopy.filterPlaceholder}
                  aria-label="Filter previous searches"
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
                <ScrollArea className="h-[360px] pr-2">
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
        {t?.reportViewer.disclaimer}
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
      />

      <PurchaseCreditsDialog
        open={showPurchaseDialog}
        onOpenChange={setShowPurchaseDialog}
      />
    </div>
  );
}

function DeepSearchHero({
  t,
}: {
  t: ReturnType<typeof useTranslations>["dashboard"]["deepSearch"];
}) {
  return (
    <Card className="overflow-hidden border-slate-200 bg-gradient-to-br from-violet-50 via-white to-fuchsia-50 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900">
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 font-semibold text-violet-800 text-xs shadow-sm ring-1 ring-violet-100 dark:bg-slate-800/70 dark:text-violet-100 dark:ring-slate-700">
              <SparklesIcon className="h-4 w-4" />
              {t?.pageTitle ?? "Deep Search Research"}
            </div>
            <CardTitle className="text-2xl sm:text-3xl">
              {t?.pageTitle ?? "Deep Search Research"}
            </CardTitle>
            <CardDescription className="max-w-3xl text-base text-slate-800 leading-relaxed dark:text-slate-200">
              {t?.pageDescription ??
                "Run an iterative Gemini + Google Search workflow to surface fresh treatment options, clinical evidence, and citations tuned to your profile."}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
    </Card>
  );
}
