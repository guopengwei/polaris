import { getRuntimeEnv } from "@workers/shared/bindings";
import { CopyIcon, HistoryIcon, PlusIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  useParams,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";
import { PaymentRequiredPrompt } from "~/components/billing";
import { PageHeader } from "~/components/layout/page-header";
import { DeepSearchProgressCard } from "~/components/patient/deep-search/ProgressCard";
import { DeepSearchReportCard } from "~/components/patient/deep-search/ReportCard";
import { DeepSearchReportViewer } from "~/components/patient/deep-search/ReportViewer";
import { DeepSearchSearchForm } from "~/components/patient/deep-search/SearchForm";
import { PageFeedback } from "~/components/patient/page-feedback";
import { VersionedAnalysisReportWorkspace } from "~/components/reports/analysis-report-workspace";
import { PrintMedicalDisclaimer } from "~/components/reports/PrintMedicalDisclaimer";
import { PrintReportHeader } from "~/components/reports/PrintReportHeader";
import { ReportMedicalNotice } from "~/components/reports/ReportMedicalNotice";
import { ReportActionMenu } from "~/components/reports/report-action-menu";
import { ReportEmailDialog } from "~/components/reports/report-email-dialog";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Markdown } from "~/components/ui/markdown";
import type { MarkdownComponents } from "~/components/ui/markdown-types";
import { MobilePageSummary } from "~/components/ui/mobile-page-summary";
import { ScrollArea } from "~/components/ui/scroll-area";
import { Separator } from "~/components/ui/separator";
import {
  StatusBadge,
  type StatusBadgeProps,
} from "~/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { useAuthUser } from "~/hooks/use-auth-user";
import { useReducedMotion } from "~/hooks/use-reduced-motion";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { buildAnalysisReportMarkdown } from "~/lib/analysis-report/distribution";
import { analysisReportManifestV2Schema } from "~/lib/analysis-report/manifest";
import { isAnalysisReportV2Enabled } from "~/lib/analysis-report/versioning";
import {
  DEEP_SEARCH_NEW_SEARCH_QUERY_PARAM,
  DEEP_SEARCH_NEW_SEARCH_QUERY_VALUE,
  DEFAULT_DEEP_SEARCH_ROUNDS,
} from "~/lib/constants/deep-search";
import {
  buildReportPdfDownloadPath,
  buildReportPdfEmailPath,
} from "~/lib/constants/report-pdf";
import { isPatientRole } from "~/lib/constants/roles";
import { usePollingSignatureRevalidation } from "~/lib/hooks/use-polling-signature-revalidation";
import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
import {
  type DeepSearchReportSummary,
  type DeepSearchReportView,
  DeepSearchTriggerError,
  getDeepSearchReport,
  listDeepSearchReports,
  triggerDeepSearch,
} from "~/lib/services/deep-search-worker.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { cn, formatDate } from "~/lib/utils";
import { requireUser } from "~/middlewares/auth-guard";

const DEEP_SEARCH_ROUTE = "/dashboard/deep-search" as const;
const KNOWN_REPORT_STATUSES = [
  "queued",
  "processing",
  "completed",
  "failed",
] as const;

const parseCitationIndex = (citationKey: string) => {
  const match = citationKey.match(/\d+/);
  return match ? Number.parseInt(match[0], 10) : null;
};

const printMarkdownClassName =
  "report-rich-text text-sm [&_*]:overflow-wrap-anywhere [&_a]:break-all";

const printMarkdownComponents = {
  table: ({ className, ...props }) => (
    <Table className={cn("my-4 border border-border", className)} {...props} />
  ),
  thead: TableHeader,
  tbody: TableBody,
  tr: TableRow,
  th: ({ className, ...props }) => (
    <TableHead
      className={cn(
        "!whitespace-normal break-words px-4 py-2 align-top",
        className,
      )}
      {...props}
    />
  ),
  td: ({ className, ...props }) => (
    <TableCell
      className={cn(
        "!whitespace-normal break-words px-4 py-2 align-top",
        className,
      )}
      {...props}
    />
  ),
} satisfies MarkdownComponents;

type RouteContext = {
  cloudflare: {
    env: Env;
  };
};

type LoaderData = {
  patientId: string;
  reports: DeepSearchReportSummary[];
  activeReport: DeepSearchReportView | null;
  startNewSearch: boolean;
  patientName: string | null;
  analysisReportV2Enabled: boolean;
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
    { label: t("dashboard.deepSearch.breadcrumb"), to: DEEP_SEARCH_ROUTE },
  ],
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const isDirectPatientToolRequest =
    new URL(request.url).pathname.replace(/\/$/, "") === DEEP_SEARCH_ROUTE;
  if (isPatientRole(user.role) && isDirectPatientToolRequest) {
    throw new Response("forbidden", { status: 403 });
  }
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }

  const { language: uiLanguage } = await resolveRequestLanguage(request);
  let runtimeEnv: Env | undefined;
  try {
    runtimeEnv = getRuntimeEnv();
  } catch {
    runtimeEnv = undefined;
  }

  const url = new URL(request.url);
  const startNewSearch =
    url.searchParams.get(DEEP_SEARCH_NEW_SEARCH_QUERY_PARAM) ===
    DEEP_SEARCH_NEW_SEARCH_QUERY_VALUE;
  const requestedReportId = startNewSearch
    ? null
    : url.searchParams.get("reportId");

  const reports = await listDeepSearchReports(user.id);
  const pendingReportId =
    reports.find((report) => isActiveOrPendingLlmJobStatus(report.status))
      ?.id ?? null;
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
    patientId: user.id,
    reports,
    activeReport,
    startNewSearch,
    patientName: user.name,
    analysisReportV2Enabled: isAnalysisReportV2Enabled(
      runtimeEnv ?? {},
      "deep_search",
    ),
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
    const isDirectPatientToolRequest =
      new URL(request.url).pathname.replace(/\/$/, "") === DEEP_SEARCH_ROUTE;
    if (isPatientRole(user.role) && isDirectPatientToolRequest) {
      throw new Response("forbidden", { status: 403 });
    }
    if (!isPatientRole(user.role)) {
      throw redirect("/dashboard/support");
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
  const { proxyPatientId } = useParams();
  const deepSearchBasePath = proxyPatientId
    ? `/dashboard/managed-patients/${proxyPatientId}/deep-search`
    : DEEP_SEARCH_ROUTE;
  const {
    patientId,
    reports,
    activeReport,
    startNewSearch,
    patientName,
    analysisReportV2Enabled,
  } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const { language } = useI18n();
  const translations = useTranslations();
  const { user } = useAuthUser();
  const t = translations.dashboard.deepSearch;
  const reportCopy = translations.common.reports;
  const reportPdfActions = translations.common.reportPdfActions;
  const prefersReducedMotion = useReducedMotion();
  const formatRelativeTime = useRelativeTimeFormatter();
  const wasSubmitting = useRef(false);
  const searchPanelRef = useRef<HTMLDivElement | null>(null);
  const reportPanelRef = useRef<HTMLDivElement | null>(null);
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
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

  // Derive view states
  const emptyState = reports.length === 0;
  const isProgressView = isActiveOrPendingLlmJobStatus(
    activeReport?.report.status,
  );
  const showHistoryEmptyState = filteredReports.length === 0;
  const paymentRequiredToastMessage = t.newSearch.paymentRequiredToast;
  const suggestionsLabel = t.newSearch.suggestionsLabel;
  const suggestions = t.newSearch.suggestions;
  const previousSearchesCopy = t.previousSearches;

  // Payment required state
  const paymentData =
    fetcher.data?.success === false &&
    fetcher.data.error === "payment_required" &&
    fetcher.data &&
    "creditBalance" in fetcher.data
      ? (fetcher.data as {
          success: false;
          error: "payment_required";
          creditBalance: number;
          freeTrialRemaining: number;
        })
      : null;
  const paymentRequired = Boolean(paymentData);

  const scrollToSearchPanel = useCallback(
    ({ focus = false }: { focus?: boolean } = {}) => {
      if (!searchPanelRef.current) return;
      searchPanelRef.current.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
      if (!focus || typeof window === "undefined") return;
      window.setTimeout(() => {
        const textarea = searchPanelRef.current?.querySelector(
          "textarea[name='userQuery']",
        ) as HTMLTextAreaElement | null;
        textarea?.focus();
      }, 0);
    },
    [prefersReducedMotion],
  );

  const scrollToReportPanel = useCallback(() => {
    if (!reportPanelRef.current) return;
    reportPanelRef.current.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!startNewSearch) return;
    scrollToSearchPanel({ focus: true });
  }, [scrollToSearchPanel, startNewSearch]);

  useEffect(() => {
    if (!paymentRequired) return;
    toast.error(paymentRequiredToastMessage);
  }, [paymentRequired, paymentRequiredToastMessage]);

  const pendingReports = useMemo(() => {
    if (!activeReport) return [];
    if (
      activeReport.report.status !== "processing" &&
      activeReport.report.status !== "queued"
    ) {
      return [];
    }
    return [activeReport.report];
  }, [activeReport]);

  const handlePollingSignature = usePollingSignatureRevalidation({
    isActive: pendingReports.length > 0,
    revalidate: revalidator.revalidate,
  });

  useTargetedPolling<DeepSearchReportView, (typeof pendingReports)[number]>({
    url:
      pendingReports.length > 0
        ? `/api/deep-search/reports/${pendingReports[0]?.id}?patientId=${patientId}`
        : null,
    isEnabled: pendingReports.length > 0,
    pendingItems: pendingReports,
    getQueuedAt: (report) => report.startedAt ?? report.createdAt,
    intervals: { shortMs: 5000, mediumMs: 7000, longMs: 10_000 },
    onData: (payload) => {
      const signature = payload?.report
        ? [
            payload.report.id,
            payload.report.status,
            payload.report.currentRound,
            payload.report.citationCount,
            payload.report.updatedAt,
          ].join("|")
        : null;

      handlePollingSignature(signature);
    },
  });

  useEffect(() => {
    const isSubmitting = fetcher.state !== "idle";
    if (wasSubmitting.current && !isSubmitting && fetcher.data) {
      if (fetcher.data.success) {
        toast.success(t.newSearch.toastSuccess);
        revalidator.revalidate();
        if (fetcher.data.reportId) {
          navigate(`${deepSearchBasePath}?reportId=${fetcher.data.reportId}`, {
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
  }, [
    deepSearchBasePath,
    fetcher.state,
    fetcher.data,
    navigate,
    revalidator,
    t,
  ]);

  const handleSelectReport = (reportId: string) => {
    navigate(`${deepSearchBasePath}?reportId=${reportId}`);
    if (typeof window === "undefined") return;
    window.setTimeout(() => scrollToReportPanel(), 0);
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

  const reportSummary = viewerProps.report;
  const citations = viewerProps.citations;
  const reportActionsAllowed = Boolean(
    reportSummary &&
      reportSummary.compatibility !== "unsupported" &&
      (!analysisReportV2Enabled ||
        (reportSummary.compatibility === "current" &&
          analysisReportManifestV2Schema.safeParse(reportSummary.reportManifest)
            .success)),
  );
  const reportStatus = reportSummary?.status ?? null;
  const pdfState = resolveReportPdfState({
    reportStatus,
    pdfKey: reportSummary?.pdfKey ?? null,
  });
  const isPdfReady = pdfState === "ready";
  const isPdfFailed = pdfState === "failed";
  const isPdfGenerating = pdfState === "generating";
  const reportDownloadHref = reportSummary
    ? buildReportPdfDownloadPath("deep-search", reportSummary.id)
    : null;
  const reportEmailEndpoint = reportSummary
    ? buildReportPdfEmailPath("deep-search", reportSummary.id)
    : null;
  useReportPdfPolling({
    reportType: "deep-search",
    reportId: reportSummary?.id ?? null,
    reportStatus,
    pdfKey: reportSummary?.pdfKey ?? null,
  });
  const reportStatusLabel = reportStatus
    ? (t.reportCard.status[reportStatus as keyof typeof t.reportCard.status] ??
      reportStatus)
    : "";
  const reportBadgeStatus: StatusBadgeProps["status"] =
    reportStatus &&
    KNOWN_REPORT_STATUSES.includes(
      reportStatus as (typeof KNOWN_REPORT_STATUSES)[number],
    )
      ? (reportStatus as StatusBadgeProps["status"])
      : "pending";
  const reportPulse =
    reportStatus === "processing" || reportStatus === "queued";
  const reportStatusHelper =
    reportStatus === "queued"
      ? t.reportViewer.helpers.queued
      : reportStatus === "processing"
        ? t.reportViewer.helpers.processing
        : reportStatus === "failed"
          ? t.reportViewer.helpers.failed
          : "";
  const reportDate =
    reportSummary?.completedAt ??
    reportSummary?.updatedAt ??
    reportSummary?.createdAt ??
    null;
  const reportDateRelative = reportDate ? formatRelativeTime(reportDate) : "";
  const reportDateAbsolute = reportDate
    ? formatDate(reportDate, "MMM d, yyyy hh:mm a", language)
    : "";
  const reportDateLabel = reportDate
    ? formatDate(reportDate, "yyyy-MM-dd", language)
    : "";
  const reportGeneratedLabel =
    reportDateLabel || formatDate(new Date(), "yyyy-MM-dd", language);
  const citationCount = reportSummary
    ? Math.max(reportSummary.citationCount, citations.length)
    : 0;
  const totalRoundTarget =
    reportSummary && reportSummary.totalRounds > 0
      ? reportSummary.totalRounds
      : DEFAULT_DEEP_SEARCH_ROUNDS;
  const currentRound = Math.max(reportSummary?.currentRound ?? 0, 0);
  const completedRounds = Math.min(
    reportStatus === "completed"
      ? totalRoundTarget
      : reportStatus === "processing"
        ? reportSummary?.phase === "finalizing"
          ? totalRoundTarget
          : Math.max(currentRound - 1, 0)
        : currentRound,
    totalRoundTarget,
  );
  const roundProgressLabel = reportSummary
    ? reportStatus === "completed"
      ? t.reportCard.readyLabel
      : t.reportCard.roundProgressTemplate
          .replace("{done}", String(completedRounds))
          .replace("{total}", String(totalRoundTarget))
    : "";

  const citationsMarkdown = useMemo(() => {
    if (citations.length === 0) return "";

    const sortedCitations = [...citations].sort((left, right) => {
      const leftIndex = parseCitationIndex(left.citationKey);
      const rightIndex = parseCitationIndex(right.citationKey);
      if (leftIndex !== null && rightIndex !== null) {
        return leftIndex - rightIndex;
      }
      if (leftIndex !== null) {
        return -1;
      }
      if (rightIndex !== null) {
        return 1;
      }
      return left.citationKey.localeCompare(right.citationKey);
    });

    const lines: string[] = [];
    for (const [index, citation] of sortedCitations.entries()) {
      lines.push(`${index + 1}. ${citation.title}`);
      if (citation.authors.length > 0) {
        lines.push(`   - Authors: ${citation.authors.join(", ")}`);
      }
      if (citation.publicationDate) {
        lines.push(`   - Published: ${citation.publicationDate}`);
      }
      if (citation.accessedAt) {
        lines.push(
          `   - Accessed: ${formatDate(
            citation.accessedAt,
            "yyyy-MM-dd",
            language,
          )}`,
        );
      }
      if (citation.url) {
        lines.push(`   - URL: ${citation.url}`);
      }
      lines.push("");
    }

    return lines.join("\n").trim();
  }, [citations, language]);

  const handleCopyReport = async () => {
    if (!reportSummary?.fullReport) return;

    const parsedManifest = analysisReportManifestV2Schema.safeParse(
      reportSummary.reportManifest,
    );
    if (
      parsedManifest.success &&
      parsedManifest.data.engine === "deep_search"
    ) {
      const clinicalDetail = citationsMarkdown
        ? [
            reportSummary.fullReport.trim(),
            `## ${t.reportViewer.references.title}`,
            citationsMarkdown,
          ].join("\n\n")
        : reportSummary.fullReport.trim();
      try {
        await navigator.clipboard.writeText(
          buildAnalysisReportMarkdown({
            manifest: parsedManifest.data,
            labels: translations.common.analysisReportWorkspace,
            clinicalDetail,
          }),
        );
        toast.success(t.reportViewer.toasts.copied);
      } catch {
        toast.error(t.reportViewer.toasts.copyFailed);
      }
      return;
    }

    const generatedAt = reportGeneratedLabel;
    const clinicalQuestion = reportSummary.userQuery?.trim();
    const contentLines = [
      `# ${t.reportModal.reportTitle}`,
      "",
      reportCopy.tagline,
      "",
      `- ${reportCopy.fields.patient}: ${
        patientName || reportCopy.anonymousPatient
      }`,
      `- ${reportCopy.fields.generated}: ${generatedAt}`,
      `- ${reportCopy.fields.citations}: ${citations.length}`,
      "",
    ];

    if (clinicalQuestion) {
      contentLines.push(
        `## ${t.reportModal.clinicalQuestionTitle}`,
        clinicalQuestion,
        "",
      );
    }

    contentLines.push(
      `## ${t.reportViewer.mainReport.title}`,
      reportSummary.fullReport.trim(),
    );

    if (citationsMarkdown) {
      contentLines.push(
        "",
        `## ${t.reportViewer.references.title}`,
        citationsMarkdown,
      );
    }

    contentLines.push(
      "",
      "---",
      "",
      reportCopy.markdown.disclaimer,
      "",
      reportCopy.url,
    );

    const content = contentLines.join("\n").trim();

    try {
      await navigator.clipboard.writeText(content);
      toast.success(t.reportViewer.toasts.copied);
    } catch {
      toast.error(t.reportViewer.toasts.copyFailed);
    }
  };

  const handlePrintReport = () => {
    if (typeof window === "undefined") return;
    window.setTimeout(() => window.print(), 0);
  };

  return (
    <div className="flex flex-col gap-4 md:gap-8">
      <div className="flex flex-col gap-4 md:gap-8 print:hidden">
        <MobilePageSummary
          summary={t.mobileSummary.text}
          nextStepLabel={t.mobileSummary.nextStep}
          nextStepOnClick={() => scrollToSearchPanel({ focus: true })}
        />
        <PageHeader
          size="lg"
          title={t.pageTitle}
          description={t.pageDescription}
          actions={
            <Button
              size="sm"
              onClick={() => scrollToSearchPanel({ focus: true })}
            >
              <PlusIcon className="mr-2 h-4 w-4" />
              {t.newSearch.button}
            </Button>
          }
        />

        {isProgressView && activeReport && (
          <DeepSearchProgressCard
            report={activeReport.report}
            rounds={activeReport.rounds}
          />
        )}

        <div className="grid gap-4 md:gap-6 lg:grid-cols-[360px,1fr]">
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
                    <PaymentRequiredPrompt
                      reason={
                        paymentData.freeTrialRemaining > 0
                          ? "insufficient_credits"
                          : "free_trial_expired"
                      }
                      freeTrialRemaining={paymentData.freeTrialRemaining}
                      creditBalance={paymentData.creditBalance}
                      serviceName={t.pageTitle}
                    />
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

          <div className="space-y-4" ref={reportPanelRef}>
            {reportSummary ? (
              <Card className="report-surface">
                <CardHeader className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2">
                      <p className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">
                        {t.reportViewer.headerTitle}
                      </p>
                      <CardTitle className="break-words text-xl leading-snug md:text-2xl">
                        {reportSummary.userQuery}
                      </CardTitle>
                      {reportStatusHelper ? (
                        <CardDescription className="text-sm">
                          {reportStatusHelper}
                        </CardDescription>
                      ) : null}
                    </div>
                    {reportSummary.fullReport && reportActionsAllowed ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleCopyReport}
                        >
                          <CopyIcon className="mr-2 size-3.5" aria-hidden />
                          {t.reportViewer.actions.copy}
                        </Button>
                        <ReportActionMenu
                          downloadHref={reportDownloadHref}
                          onEmail={() => setIsEmailDialogOpen(true)}
                          onPrint={handlePrintReport}
                          isPdfReady={isPdfReady}
                          isPdfGenerating={isPdfGenerating}
                          isPdfFailed={isPdfFailed}
                          labels={{
                            downloadPdf: reportPdfActions.downloadPdf,
                            emailReport: reportPdfActions.emailReport,
                            printFallback: reportPdfActions.printFallback,
                            generatingPdf: reportPdfActions.generatingPdf,
                            pdfUnavailable: reportPdfActions.pdfUnavailable,
                            menuAriaLabel: reportPdfActions.menuAriaLabel,
                          }}
                        />
                      </div>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-muted-foreground text-xs">
                    <StatusBadge status={reportBadgeStatus} pulse={reportPulse}>
                      {reportStatusLabel}
                    </StatusBadge>
                    {reportDateRelative ? (
                      <span
                        className="rounded-full bg-muted px-2.5 py-1"
                        title={reportDateAbsolute}
                      >
                        {reportDateRelative}
                      </span>
                    ) : null}
                    <span className="rounded-full bg-muted px-2.5 py-1">
                      {citationCount} {t.reportCard.citationsLabel}
                    </span>
                    <span className="rounded-full bg-muted px-2.5 py-1">
                      {roundProgressLabel}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <VersionedAnalysisReportWorkspace
                    enabled={analysisReportV2Enabled}
                    artifact={{
                      id: reportSummary.id,
                      engine: "deep_search",
                      promptVersion: reportSummary.promptVersion,
                      schemaVersion: reportSummary.schemaVersion,
                      reportManifest: reportSummary.reportManifest,
                    }}
                    legacyViewer={
                      <DeepSearchReportViewer
                        report={viewerProps.report}
                        citations={viewerProps.citations}
                      />
                    }
                    title={t.reportViewer.headerTitle}
                    contextLabel={reportSummary.userQuery}
                    generationStatus={reportSummary.status}
                    defaultView="clinical"
                    hasNewerPatientData={
                      activeReport?.report.hasNewerPatientSnapshot ?? false
                    }
                    productSections={[
                      {
                        id: "research-report",
                        title: t.reportViewer.mainReport.title,
                        content: (
                          <DeepSearchReportViewer
                            report={viewerProps.report}
                            citations={viewerProps.citations}
                          />
                        ),
                        clinicalOnly: true,
                      },
                    ]}
                  />
                </CardContent>
              </Card>
            ) : (
              <Card className="border-dashed bg-muted/20">
                <CardHeader>
                  <CardTitle>{t.reportViewer.emptyTitle}</CardTitle>
                  <CardDescription>
                    {t.reportViewer.emptyDescription}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-muted-foreground text-sm">
                  <p>{t.reportViewer.emptyHelper}</p>
                  {!emptyState && (
                    <Button
                      type="button"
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
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        <Separator />
        <ReportMedicalNotice />

        <PageFeedback page="dashboard_deep_search" />
      </div>

      <ReportEmailDialog
        open={isEmailDialogOpen}
        onOpenChange={setIsEmailDialogOpen}
        endpoint={reportEmailEndpoint}
        defaultEmail={user.email}
        labels={{
          title: reportPdfActions.emailDialog.title,
          description: reportPdfActions.emailDialog.description,
          emailLabel: reportPdfActions.emailDialog.emailLabel,
          emailPlaceholder: reportPdfActions.emailDialog.emailPlaceholder,
          cancel: reportPdfActions.emailDialog.cancel,
          send: reportPdfActions.emailDialog.send,
          sending: reportPdfActions.emailDialog.sending,
          success: reportPdfActions.emailDialog.success,
          errors: {
            invalidEmail: reportPdfActions.emailDialog.errors.invalidEmail,
            rateLimited: reportPdfActions.emailDialog.errors.rateLimited,
            reportNotFound: reportPdfActions.emailDialog.errors.reportNotFound,
            pdfGenerating: reportPdfActions.emailDialog.errors.pdfGenerating,
            pdfUnavailable: reportPdfActions.emailDialog.errors.pdfUnavailable,
            queueUnavailable:
              reportPdfActions.emailDialog.errors.queueUnavailable,
            generic: reportPdfActions.emailDialog.errors.generic,
          },
        }}
      />

      {reportSummary ? (
        <div className="print-report-root hidden print:block print:p-8 print:pt-0">
          <PrintReportHeader
            title={t.reportModal.reportTitle}
            subtitle={t.reportModal.reportSubtitle}
            tagline={reportCopy.tagline}
            rows={[
              {
                label: reportCopy.fields.patient,
                value: patientName ?? reportCopy.anonymousPatient,
              },
              {
                label: reportCopy.fields.generated,
                value: reportGeneratedLabel,
              },
              {
                label: reportCopy.fields.citations,
                value: String(citations.length),
              },
            ]}
          />
          {reportSummary.userQuery ? (
            <div className="mt-4 space-y-1 rounded-lg border p-4">
              <p className="font-semibold text-foreground text-sm">
                {t.reportModal.clinicalQuestionTitle}
              </p>
              <p className="text-muted-foreground text-sm">
                {reportSummary.userQuery}
              </p>
            </div>
          ) : null}

          <section className="mt-6 space-y-3">
            <h2 className="font-semibold text-foreground text-lg">
              {t.reportViewer.mainReport.title}
            </h2>
            {reportSummary.fullReport ? (
              <Markdown
                className={printMarkdownClassName}
                components={printMarkdownComponents}
                forceMarkdown
              >
                {reportSummary.fullReport}
              </Markdown>
            ) : (
              <p className="text-muted-foreground text-sm">
                {t.reportViewer.mainReport.pending}
              </p>
            )}
          </section>

          <section className="print-break-before-page space-y-3">
            <h2 className="font-semibold text-foreground text-lg">
              {t.reportViewer.references.title}
            </h2>
            <p className="text-muted-foreground text-sm">
              {t.reportViewer.references.description}
            </p>
            {citationsMarkdown ? (
              <Markdown
                className={printMarkdownClassName}
                components={printMarkdownComponents}
                forceMarkdown
              >
                {citationsMarkdown}
              </Markdown>
            ) : (
              <p className="text-muted-foreground text-sm">
                {t.citations.empty}
              </p>
            )}
          </section>

          <PrintMedicalDisclaimer className="print:mt-12" />
        </div>
      ) : null}
    </div>
  );
}
