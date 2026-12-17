import { and, eq, isNull } from "drizzle-orm";
import {
  ArrowDownToLineIcon,
  CopyIcon,
  DownloadIcon,
  FileCheckIcon,
  InfoIcon,
  ListChecksIcon,
  Loader2Icon,
  LockIcon,
  MicroscopeIcon,
  PiggyBankIcon,
  ScanIcon,
  ShieldCheckIcon,
  ShieldIcon,
  SparklesIcon,
  TimerIcon,
  UsersIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import {
  data,
  redirect,
  useFetcher,
  useNavigate,
  useRevalidator,
  useRouteLoaderData,
} from "react-router";
import { toast } from "sonner";
import { DASHBOARD_SPLIT_PANE_CLASS_NAME } from "~/components/layout/dashboard-shell";
import { ResearchOfferDetails } from "~/components/patient/research-offer-details";
import { handleRovingFocusKey } from "~/lib/accessibility/roving-focus";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { TranslationDictionary } from "~/lib/i18n/types";
import { cn } from "~/lib/utils";

function useRnDContributionTranslations(): NonNullable<
  TranslationDictionary["dashboard"]["marketplace"]
> {
  const translations = useTranslations().dashboard.marketplace;
  if (!translations) {
    throw new Error("Missing dashboard.marketplace translations");
  }
  return translations;
}

import { PageHeader } from "~/components/layout/page-header";
import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import { MobileRecord, MobileRecordField } from "~/components/ui/data-table";
import { Label } from "~/components/ui/label";
import type { StatusBadgeProps } from "~/components/ui/status-badge";
import { StatusBadge } from "~/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { Textarea } from "~/components/ui/textarea";
import { isPatientRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { patientConsents } from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCE_TYPES,
  createAuditEntry,
} from "~/lib/services/audit-log.server";
import {
  type CampaignExportQueueEnv,
  CampaignExportScheduleError,
  scheduleCampaignExport,
} from "~/lib/services/campaign-exports.server";
import {
  type CampaignConsent,
  type DataCampaign,
  type DataExportRecord,
  getMarketplaceSnapshot,
  type MarketplaceSnapshot,
  type RewardLedgerEntry,
  toggleCampaignConsent,
} from "~/lib/services/data-marketplace.server";
import { MarketplaceActionError } from "~/lib/services/errors";
import { requireUser } from "~/middlewares/auth-guard";

const logger = /* @__PURE__ */ createLogger("research-contribution");

type DashboardLayoutLoaderData = {
  profile?: {
    preferredName: string | null;
  } | null;
};

type LoaderData = MarketplaceSnapshot & {
  patient: {
    name: string | null;
  };
};
type ActionIntent = "toggle-consent" | "request-export";
type ActionStatus = "success" | "error";

type ActionResponseBase<TIntent extends ActionIntent> = {
  intent: TIntent;
  status: ActionStatus;
  message?: string;
};

type ConsentActionResponse =
  | (ActionResponseBase<"toggle-consent"> & {
      status: "success";
      consent: CampaignConsent;
    })
  | (ActionResponseBase<"toggle-consent"> & {
      status: "error";
      message: string;
    });

type ExportActionResponse =
  | (ActionResponseBase<"request-export"> & {
      status: "success";
      jobId: string;
      sections?: string[];
      recordCount?: number;
    })
  | (ActionResponseBase<"request-export"> & {
      status: "error";
      message: string;
    });

type ActionResponse = ConsentActionResponse | ExportActionResponse;

const LAYOUT_ROUTE_ID = "routes/dashboard/layout";
const RND_CONTRIBUTION_ROUTE = "/dashboard/research-contribution" as const;

export const meta: MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.dashboard?.marketplace?.pageTitle);

export const handle = {
  breadcrumb: (t: (key: string) => string) => [
    {
      label: t("dashboard.marketplace.breadcrumb"),
      to: RND_CONTRIBUTION_ROUTE,
    },
  ],
};

type StatusVariant = StatusBadgeProps["status"];

function resolveStatusBadge(status: string): StatusVariant {
  const normalized = status.toLowerCase();

  switch (normalized) {
    case "pending":
    case "processing":
    case "ready":
    case "failed":
    case "archived":
    case "completed":
    case "queued":
    case "active":
    case "accepted":
    case "revoked":
    case "invited":
    case "canceled":
      return normalized as StatusVariant;
    case "cancelled":
      return "canceled";
    case "paid":
      return "completed";
    case "submitted":
      return "processing";
    default:
      return "pending";
  }
}

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const snapshot = await getMarketplaceSnapshot(user.id, {
    campaignTitleFallback:
      uiCopy.dashboard.marketplace.cohortMatches.unknownCampaign,
  });

  return data<LoaderData>({
    ...snapshot,
    patient: {
      name: user.name ?? null,
    },
  });
}

export async function action({ request, context }: ActionFunctionArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);

  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent !== "toggle-consent" && intent !== "request-export") {
    return data<ActionResponse>(
      {
        intent: "toggle-consent",
        status: "error",
        message: uiCopy.common.messages.invalidRequest,
      },
      { status: 400 },
    );
  }

  const campaignId = formData.get("campaignId");
  if (typeof campaignId !== "string" || campaignId.length === 0) {
    return data<ActionResponse>(
      {
        intent,
        status: "error",
        message: uiCopy.common.messages.invalidRequest,
      },
      { status: 400 },
    );
  }

  if (intent === "toggle-consent") {
    const consentValue = formData.get("consentGiven");
    const revokeReason = formData.get("revokeReason");

    if (typeof consentValue !== "string") {
      return data<ActionResponse>(
        {
          intent,
          status: "error",
          message: uiCopy.common.messages.invalidRequest,
        },
        { status: 400 },
      );
    }

    const normalizedConsent = consentValue.toLowerCase();
    if (normalizedConsent !== "true" && normalizedConsent !== "false") {
      return data<ActionResponse>(
        {
          intent,
          status: "error",
          message: uiCopy.common.messages.invalidRequest,
        },
        { status: 400 },
      );
    }

    const consentGiven = normalizedConsent === "true";
    const ipHeader =
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for");
    const ipAddress = ipHeader ? ipHeader.split(",")[0]?.trim() || null : null;
    const userAgent = request.headers.get("user-agent");

    try {
      const consent = await toggleCampaignConsent({
        patientId: user.id,
        actorId: user.id,
        campaignId,
        offerToken: String(formData.get("offerToken") ?? ""),
        commandId: String(formData.get("commandId") ?? ""),
        observedRevision: String(formData.get("observedRevision") ?? ""),
        consentGiven,
        messages: uiCopy.dashboard.marketplace.apiErrors,
        revokeReason:
          typeof revokeReason === "string" && revokeReason.length > 0
            ? revokeReason
            : null,
        ipAddress,
        userAgent,
      });

      return data<ActionResponse>({
        intent,
        status: "success",
        consent,
      });
    } catch (error) {
      if (error instanceof MarketplaceActionError) {
        return data<ActionResponse>(
          {
            intent,
            status: "error",
            message: error.message,
          },
          { status: error.statusCode },
        );
      }

      logger.error(
        "R&D contribution consent error",
        {
          campaignId,
          patientId: user.id,
        },
        error,
      );
      return data<ActionResponse>(
        {
          intent,
          status: "error",
          message: uiCopy.errors.boundary.unexpectedDetail,
        },
        { status: 500 },
      );
    }
  }

  // request-export branch
  const includeDocuments = parseBoolean(formData.get("includeDocuments"), true);
  const includeBiomarkers = parseBoolean(
    formData.get("includeBiomarkers"),
    true,
  );
  const includeTimeline = parseBoolean(formData.get("includeTimeline"), true);

  const consent = await db.query.patientConsents.findFirst({
    where: and(
      eq(patientConsents.patientId, user.id),
      eq(patientConsents.campaignId, campaignId),
      eq(patientConsents.consentGiven, true),
      isNull(patientConsents.revokedAt),
    ),
  });

  if (!consent) {
    return data<ActionResponse>(
      {
        intent,
        status: "error",
        message: uiCopy.common.messages.forbidden,
      },
      { status: 403 },
    );
  }

  try {
    const queueEnv = (context.cloudflare?.env ?? {}) as CampaignExportQueueEnv;
    const result = await scheduleCampaignExport(
      queueEnv,
      {
        patientId: user.id,
        campaignId,
        requestedBy: user.id,
        includeDocuments,
        includeBiomarkers,
        includeTimeline,
      },
      uiCopy.dashboard.marketplace.toasts.exports,
    );

    await createAuditEntry({
      actorId: user.id,
      patientId: user.id,
      action: AUDIT_ACTIONS.REQUESTED_CAMPAIGN_EXPORT,
      resourceType: AUDIT_RESOURCE_TYPES.DATA_CAMPAIGN,
      resourceId: campaignId,
      metadata: {
        jobId: result.jobId,
        campaignId,
        includeDocuments,
        includeBiomarkers,
        includeTimeline,
      },
    });

    return data<ActionResponse>({
      intent,
      status: "success",
      jobId: result.jobId,
    });
  } catch (error) {
    if (error instanceof CampaignExportScheduleError) {
      return data<ActionResponse>(
        {
          intent,
          status: "error",
          message: error.message,
        },
        { status: error.statusCode },
      );
    }

    logger.error(
      "R&D contribution export request failed",
      {
        campaignId,
        patientId: user.id,
      },
      error,
    );
    return data<ActionResponse>(
      {
        intent,
        status: "error",
        message: uiCopy.errors.boundary.unexpectedDetail,
      },
      { status: 500 },
    );
  }
}

function parseBoolean(
  value: FormDataEntryValue | null,
  defaultValue: boolean,
): boolean {
  if (value == null) return defaultValue;
  const normalized = String(value).toLowerCase();
  if (normalized === "true" || normalized === "1" || normalized === "on") {
    return true;
  }
  if (normalized === "false" || normalized === "0" || normalized === "off") {
    return false;
  }
  return defaultValue;
}

function resolveCampaignName(
  campaignId: string,
  campaignMap: Map<string, DataCampaign>,
  fallbackTitle: string,
) {
  return campaignMap.get(campaignId)?.title ?? fallbackTitle;
}

export default function RndContributionRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const {
    campaigns,
    consents,
    rewards,
    exports,
    paymentBatches,
    matches,
    patient,
  } = loaderData;
  const { common } = useTranslations();
  const t = useRnDContributionTranslations();
  const commonActions = common.actions;
  const matchCount = matches.length;
  const layoutData =
    useRouteLoaderData<DashboardLayoutLoaderData>(LAYOUT_ROUTE_ID) ?? null;
  const preferredName =
    layoutData?.profile?.preferredName ?? patient.name ?? t.nameFallback;
  const navigate = useNavigate();
  const consentFetcher = useFetcher<ActionResponse>();
  const exportFetcher = useFetcher<ActionResponse>();
  const revalidator = useRevalidator();
  const lastConsentResultRef = useRef<ActionResponse | null>(null);
  const lastExportResultRef = useRef<ActionResponse | null>(null);
  const tablistLabelId = useId();
  const consentPanelId = useId();
  const paymentPanelId = useId();
  const [revocationDialogOpen, setRevocationDialogOpen] = useState(false);
  const [revocationReason, setRevocationReason] = useState("");
  const [revocation, setRevocation] = useState<Record<string, string> | null>(
    null,
  );
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(
    campaigns.at(0)?.id ?? null,
  );
  const revocationFormId = useId();
  const [copiedReferenceId, setCopiedReferenceId] = useState<string | null>(
    null,
  );
  const [copiedReceiptHash, setCopiedReceiptHash] = useState(false);
  const patientTableHeadClassName =
    "h-auto whitespace-normal px-4 py-3 text-start text-muted-foreground text-sm normal-case tracking-normal";
  const campaignMap = useMemo(
    () => new Map(campaigns.map((campaign) => [campaign.id, campaign])),
    [campaigns],
  );
  const consentMap = useMemo(
    () => new Map(consents.map((consent) => [consent.campaignId, consent])),
    [consents],
  );
  const campaignRewards = useMemo(() => {
    const map = new Map<string, RewardLedgerEntry[]>();
    for (const entry of rewards) {
      const list = map.get(entry.campaignId) ?? [];
      list.push(entry);
      map.set(entry.campaignId, list);
    }
    return map;
  }, [rewards]);
  const campaignExports = useMemo(() => {
    const map = new Map<string, DataExportRecord[]>();
    for (const entry of exports) {
      const list = map.get(entry.campaignId) ?? [];
      list.push(entry);
      map.set(entry.campaignId, list);
    }
    return map;
  }, [exports]);
  const { lifetimeEarningsCents, lifetimeCurrency } = useMemo(() => {
    const totalsByCurrency = new Map<string, number>();
    const includedStatuses = new Set([
      "completed",
      "paid",
      "reconciled",
      "submitted",
    ]);
    for (const entry of rewards) {
      const normalized = entry.status.toLowerCase();
      if (!includedStatuses.has(normalized)) continue;
      const current = totalsByCurrency.get(entry.currency) ?? 0;
      totalsByCurrency.set(entry.currency, current + entry.amountCents);
    }
    if (totalsByCurrency.size === 0) {
      return { lifetimeEarningsCents: 0, lifetimeCurrency: "USD" } as const;
    }
    const sortedEntries = [...totalsByCurrency.entries()].sort(
      (a, b) => b[1] - a[1],
    );
    const [currency, cents] = sortedEntries[0] ?? ["USD", 0];
    return {
      lifetimeEarningsCents: cents,
      lifetimeCurrency: currency,
    } as const;
  }, [rewards]);
  const lifetimeEarningsFormatted = useMemo(() => {
    if (lifetimeEarningsCents <= 0) {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: lifetimeCurrency,
        maximumFractionDigits: 2,
      }).format(0);
    }
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: lifetimeCurrency,
      maximumFractionDigits: 2,
    }).format(lifetimeEarningsCents / 100);
  }, [lifetimeCurrency, lifetimeEarningsCents]);
  // Simple filter operation - no need for useMemo
  const activeConsentCount = consents.filter(
    (consent) => consent.consentGiven,
  ).length;
  const selectedCampaign = selectedCampaignId
    ? (campaignMap.get(selectedCampaignId) ?? null)
    : null;
  const selectedConsent = selectedCampaignId
    ? (consentMap.get(selectedCampaignId) ?? null)
    : null;
  const selectedRewards = selectedCampaignId
    ? (campaignRewards.get(selectedCampaignId) ?? [])
    : [];
  const selectedExports = selectedCampaignId
    ? (campaignExports.get(selectedCampaignId) ?? [])
    : [];
  const activeConsentPanelId = selectedCampaign
    ? `${consentPanelId}-${selectedCampaign.id}`
    : `${consentPanelId}-none`;
  const summaryCopy = t.summaryCards;
  const toggleLabel = t.consent.toggleLabel;
  const toggleHelper = t.consent.toggleHelper;
  const receiptCopy = t.consent.receipt;
  const receiptHash = selectedConsent?.receiptHash ?? null;
  const receiptRoute = selectedConsent
    ? `${RND_CONTRIBUTION_ROUTE}/receipt/${selectedConsent.id}`
    : null;
  const consentEmptyState = t.consent.emptyState;
  const revocationCopy = t.consent.revocationDialog;
  const exportCopy = t.consent.exports;
  const batchesDescription = t.consent.batches.description;
  const payoutReferencesCopy = t.consent.payoutReferences;
  const summaryCards = [
    {
      key: "earnings" as const,
      icon: PiggyBankIcon,
      title: summaryCopy.earnings.title,
      value: lifetimeEarningsFormatted,
      helper: summaryCopy.earnings.helper,
    },
    {
      key: "consents" as const,
      icon: UsersIcon,
      title: summaryCopy.consents.title,
      value: summaryCopy.consents.valueTemplate
        .replace("{active}", String(activeConsentCount))
        .replace("{total}", String(consents.length || 0)),
      helper: summaryCopy.consents.helper,
    },
    {
      key: "privacy" as const,
      icon: ShieldIcon,
      title: summaryCopy.privacy.title,
      helper: summaryCopy.privacy.helper,
      bullets: [
        summaryCopy.privacy.bullets.encrypt,
        summaryCopy.privacy.bullets.audit,
        summaryCopy.privacy.bullets.revoke,
      ],
    },
  ];

  function handleExportRequest() {
    if (!selectedCampaign) {
      return;
    }
    const form = new FormData();
    form.append("intent", "request-export");
    form.append("campaignId", selectedCampaign.id);
    form.append("includeDocuments", "true");
    form.append("includeBiomarkers", "true");
    form.append("includeTimeline", "true");
    exportFetcher.submit(form, {
      method: "post",
      action: RND_CONTRIBUTION_ROUTE,
    });
  }

  useEffect(() => {
    if (
      consentFetcher.state === "idle" &&
      consentFetcher.data &&
      consentFetcher.data.intent === "toggle-consent" &&
      lastConsentResultRef.current !== consentFetcher.data
    ) {
      lastConsentResultRef.current = consentFetcher.data;
      if (consentFetcher.data.status === "success") {
        const consentToasts = t.toasts.consent;
        toast.success(
          consentFetcher.data.consent.consentGiven
            ? consentToasts.grantedTitle
            : consentToasts.revokedTitle,
          {
            description: consentFetcher.data.consent.consentGiven
              ? consentToasts.grantedDescription
              : consentToasts.revokedDescription,
          },
        );
        if (consentFetcher.data.consent.consentGiven === false) {
          // Batch state updates for revocation dialog
          setRevocationDialogOpen(false);
          setRevocationReason("");
          setRevocation(null);
        }
        revalidator.revalidate();
      } else {
        revalidator.revalidate();
        setRevocationDialogOpen(false);
        toast.error(t.toasts.consent.updateFailedTitle, {
          description: consentFetcher.data.message,
        });
      }
    }
  }, [
    consentFetcher.data,
    consentFetcher.state,
    revalidator,
    t.toasts.consent,
  ]);

  useEffect(() => {
    if (
      exportFetcher.state === "idle" &&
      exportFetcher.data &&
      exportFetcher.data.intent === "request-export" &&
      lastExportResultRef.current !== exportFetcher.data
    ) {
      lastExportResultRef.current = exportFetcher.data;
      if (exportFetcher.data.status === "success") {
        const exportToasts = t.toasts.exports;
        toast.success(exportToasts.queuedTitle, {
          description: exportFetcher.data.recordCount
            ? exportToasts.queuedDescriptionTemplate.replace(
                "{count}",
                String(exportFetcher.data.recordCount),
              )
            : exportToasts.queuedDescriptionFallback,
        });
        revalidator.revalidate();
      } else {
        const exportToasts = t.toasts.exports;
        toast.error(exportToasts.failedTitle, {
          description: exportFetcher.data.message,
        });
      }
    }
  }, [exportFetcher.data, exportFetcher.state, revalidator, t.toasts.exports]);

  const pendingCampaignId =
    typeof consentFetcher.formData?.get("campaignId") === "string"
      ? (consentFetcher.formData.get("campaignId") as string)
      : null;
  const pendingConsentValue =
    typeof consentFetcher.formData?.get("consentGiven") === "string"
      ? (consentFetcher.formData.get("consentGiven") as string)
      : null;
  const isPendingForSelection =
    pendingCampaignId !== null && pendingCampaignId === selectedCampaignId;
  const optimisticConsent =
    isPendingForSelection && pendingConsentValue
      ? pendingConsentValue.toLowerCase() === "true"
      : (selectedConsent?.consentGiven ?? false);
  const disableConsentToggle =
    !selectedCampaign ||
    (!optimisticConsent && !selectedCampaign.offerToken) ||
    (isPendingForSelection && consentFetcher.state !== "idle");
  const selectedPayoutReferences = selectedExports.filter(
    (entry) => entry.paymentReference,
  );

  const consentCommand = (campaignId: string, allowed: boolean) => ({
    intent: "toggle-consent",
    campaignId,
    commandId: crypto.randomUUID(),
    offerToken: allowed ? (campaignMap.get(campaignId)?.offerToken ?? "") : "",
    observedRevision: consentMap.get(campaignId)?.revision ?? "new",
    consentGiven: String(allowed),
  });

  const exportPendingCampaignId =
    typeof exportFetcher.formData?.get("campaignId") === "string"
      ? (exportFetcher.formData.get("campaignId") as string)
      : null;
  const isExportPendingForSelection =
    exportPendingCampaignId !== null &&
    exportPendingCampaignId === selectedCampaignId;
  const disableExportButton =
    !selectedCampaign ||
    !optimisticConsent ||
    (isExportPendingForSelection && exportFetcher.state !== "idle");
  const getDownloadState = useCallback((entry: DataExportRecord) => {
    const expiresAt = entry.urlExpiresAt ? new Date(entry.urlExpiresAt) : null;
    const expired = expiresAt ? expiresAt.getTime() <= Date.now() : false;
    return {
      expiresAt,
      expired,
      canDownload: Boolean(entry.downloadUrl) && !expired,
    } as const;
  }, []);
  const handleCopyReceiptHash = useCallback(async () => {
    if (!receiptHash) {
      return;
    }

    try {
      await navigator.clipboard.writeText(receiptHash);
      setCopiedReceiptHash(true);
      toast.success(receiptCopy.copied);
      setTimeout(() => setCopiedReceiptHash(false), 2000);
    } catch (error) {
      logger.error("Copy consent receipt hash failed", undefined, error);
      toast.error(receiptCopy.copyError);
    }
  }, [receiptCopy.copied, receiptCopy.copyError, receiptHash]);
  const handleCopyReference = useCallback(
    async (reference: string | null, entryId: string) => {
      if (!reference) {
        return;
      }
      try {
        await navigator.clipboard.writeText(reference);
        setCopiedReferenceId(entryId);
        toast.success(payoutReferencesCopy.copied);
        setTimeout(() => setCopiedReferenceId(null), 2000);
      } catch (error) {
        logger.error("Copy payout reference failed", undefined, error);
        toast.error(payoutReferencesCopy.copyError);
      }
    },
    [payoutReferencesCopy.copyError, payoutReferencesCopy.copied],
  );

  const renderDownloadAction = useCallback(
    (entry: DataExportRecord) => {
      const { canDownload, expired, expiresAt } = getDownloadState(entry);
      if (!canDownload) {
        const message = expired
          ? exportCopy.actions.expired
          : exportCopy.actions.unavailable;
        return (
          <div className="flex flex-col gap-1 text-muted-foreground text-xs">
            <span>{message}</span>
            {expiresAt ? (
              <span>
                {exportCopy.actions.expiresLabel.replace(
                  "{date}",
                  expiresAt.toLocaleString(),
                )}
              </span>
            ) : null}
          </div>
        );
      }
      return (
        <div className="flex flex-col gap-1">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="justify-start px-2"
          >
            <a
              href={entry.downloadUrl ?? undefined}
              target="_blank"
              rel="noreferrer"
              download
              aria-label={exportCopy.actions.downloadAria.replace(
                "{format}",
                entry.exportFormat,
              )}
            >
              <DownloadIcon className="me-1 size-4" aria-hidden />
              {exportCopy.actions.download}
            </a>
          </Button>
          {expiresAt ? (
            <span className="text-[11px] text-muted-foreground">
              {exportCopy.actions.expiresLabel.replace(
                "{date}",
                expiresAt.toLocaleString(),
              )}
            </span>
          ) : null}
        </div>
      );
    },
    [exportCopy, getDownloadState],
  );

  if (campaigns.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <WorkspaceActionCard
          title={t.empty.title}
          description={t.empty.description}
          icon={<ScanIcon className="size-5" aria-hidden />}
          cta={{ label: t.empty.cta, to: "/dashboard/documents" }}
        />
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-4 md:gap-6">
        <Card
          mobilePresentation="card"
          className="border-primary/40 bg-primary/5"
        >
          <CardHeader className="pb-4">
            <PageHeader
              size="lg"
              title={
                <span className="inline-flex items-center gap-2">
                  <MicroscopeIcon className="size-5 text-primary" aria-hidden />
                  {t.pageTitle}
                </span>
              }
              description={t.pageDescriptionTemplate.replace(
                "{name}",
                preferredName,
              )}
              actions={
                <Badge
                  variant="secondary"
                  className="flex items-center gap-1 text-xs"
                >
                  <ShieldCheckIcon className="size-4" aria-hidden />
                  {t.header.matches.replace("{count}", String(matchCount))}
                </Badge>
              }
            />
          </CardHeader>
          <CardContent className={DASHBOARD_SPLIT_PANE_CLASS_NAME}>
            <div className="flex flex-col items-center gap-3 bg-muted/30 p-4 text-center md:rounded-xl md:border md:border-border/60">
              <SparklesIcon className="size-6 text-primary" aria-hidden />
              <p className="font-medium text-sm">{t.safety.title}</p>
              <ul className="space-y-2 text-muted-foreground text-xs">
                <li className="flex items-center gap-2">
                  <LockIcon className="size-3.5" aria-hidden />
                  {t.safety.bullets.consent}
                </li>
                <li className="flex items-center gap-2">
                  <TimerIcon className="size-3.5" aria-hidden />
                  {t.safety.bullets.payout}
                </li>
                <li className="flex items-center gap-2">
                  <ListChecksIcon className="size-3.5" aria-hidden />
                  {t.safety.bullets.exports}
                </li>
              </ul>
            </div>

            <div className="bg-background p-4 md:rounded-xl md:border md:border-border/60 md:p-5 md:shadow-sm">
              <p className="font-medium text-foreground text-sm">
                {t.protection.title}
              </p>
              <p className="mt-2 text-muted-foreground text-sm leading-relaxed">
                {t.protection.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-muted-foreground text-xs">
                <Badge variant="outline">
                  {t.protection.badges.consentLogged}
                </Badge>
                <Badge variant="outline">
                  {t.protection.badges.payoutTracked}
                </Badge>
                <Badge variant="outline">
                  {t.protection.badges.exportAudited}
                </Badge>
              </div>
              <div className="mt-4 space-y-2">
                <p className="font-medium text-muted-foreground text-sm">
                  {t.protection.rules.title}
                </p>
                <ul className="space-y-2 text-muted-foreground text-xs leading-relaxed">
                  <li className="flex items-start gap-2">
                    <ShieldCheckIcon
                      className="mt-0.5 size-3.5 text-primary"
                      aria-hidden
                    />
                    <span>{t.protection.rules.items.rndOnly}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ShieldCheckIcon
                      className="mt-0.5 size-3.5 text-primary"
                      aria-hidden
                    />
                    <span>{t.protection.rules.items.internalTraining}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ShieldCheckIcon
                      className="mt-0.5 size-3.5 text-primary"
                      aria-hidden
                    />
                    <span>{t.protection.rules.items.compensation}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ShieldCheckIcon
                      className="mt-0.5 size-3.5 text-primary"
                      aria-hidden
                    />
                    <span>{t.protection.rules.items.revocation}</span>
                  </li>
                </ul>
              </div>
              <Button
                variant="link"
                className="px-0"
                onClick={() => {
                  toast.message(t.protection.assistant.toastTitle, {
                    description: t.protection.assistant.toastDescription,
                  });
                  navigate("/dashboard/assistant");
                }}
              >
                {t.protection.assistant.button}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-3">
          {summaryCards.map((card) => (
            <Card key={card.key} className="border-border/70 bg-background">
              <CardContent className="flex flex-col gap-3 p-5">
                <div className="flex items-center gap-2 font-medium text-foreground text-sm">
                  <card.icon className="size-5 text-primary" aria-hidden />
                  {card.title}
                </div>
                {card.value ? (
                  <p className="font-semibold text-2xl text-foreground">
                    {card.value}
                  </p>
                ) : null}
                {card.bullets ? (
                  <ul className="space-y-1 text-muted-foreground text-xs">
                    {card.bullets.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <ShieldCheckIcon
                          className="size-3.5 text-primary"
                          aria-hidden
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {card.helper}
                  </p>
                )}
                {card.key === "consents" ? (
                  <Badge variant="outline" className="self-start text-xs">
                    {summaryCopy.consents.activeLabel}
                    <span className="ms-1 font-semibold">
                      {activeConsentCount} / {consents.length || 0}
                    </span>
                  </Badge>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className={cn(DASHBOARD_SPLIT_PANE_CLASS_NAME, "items-start")}>
          <Card className="h-fit border-border/70 bg-background">
            <CardHeader className="space-y-2">
              <CardTitle id={tablistLabelId} className="text-lg">
                {t.campaigns.title}
              </CardTitle>
              <p className="text-muted-foreground text-sm">
                {t.campaigns.description}
              </p>
            </CardHeader>
            <CardContent
              className="flex flex-col gap-3"
              role="tablist"
              aria-labelledby={tablistLabelId}
            >
              {campaigns.map((campaign, index) => {
                const consent = consentMap.get(campaign.id) ?? null;
                const isSelected = selectedCampaignId === campaign.id;
                return (
                  <button
                    key={campaign.id}
                    type="button"
                    id={campaign.id}
                    onClick={() => setSelectedCampaignId(campaign.id)}
                    onKeyDown={(event) =>
                      handleRovingFocusKey({
                        event,
                        index,
                        items: campaigns,
                        onSelect: setSelectedCampaignId,
                      })
                    }
                    className={`flex flex-col gap-2 rounded-xl border p-4 text-left transition hover:border-primary/50 ${isSelected ? "border-primary bg-primary/5" : "border-border/60 bg-muted/20"}`}
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={activeConsentPanelId}
                    aria-describedby={`${campaign.id}-summary`}
                    tabIndex={isSelected ? 0 : -1}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <p className="font-semibold text-foreground text-sm">
                          {campaign.title}
                        </p>
                        <p
                          id={`${campaign.id}-summary`}
                          className="text-muted-foreground text-xs leading-relaxed"
                        >
                          {campaign.organizationName ??
                            t.campaigns.organizationFallback}
                        </p>
                      </div>
                      <Badge
                        variant={
                          consent?.consentGiven ? "secondary" : "outline"
                        }
                        className="capitalize"
                      >
                        {consent?.consentGiven
                          ? t.campaigns.badge.consented
                          : t.campaigns.badge.review}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      {campaign.description ?? t.campaigns.descriptionFallback}
                    </p>
                    <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                      {campaign.rewardValue ? (
                        <Badge variant="outline">
                          {t.campaigns.rewardLabel.replace(
                            "{amount}",
                            `${campaign.rewardCurrency} ${(campaign.rewardValue / 100).toFixed(2)}`,
                          )}
                        </Badge>
                      ) : null}
                      <Badge variant="outline">{campaign.status}</Badge>
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          <Card className="border-border/70 bg-background">
            <CardHeader className="space-y-1">
              <CardTitle className="text-lg">{t.cohortMatches.title}</CardTitle>
              <p className="text-muted-foreground text-sm">
                {t.cohortMatches.description}
              </p>
            </CardHeader>
            <CardContent>
              {matches.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  {t.cohortMatches.empty}
                </p>
              ) : (
                <>
                  <div className="divide-y divide-border border-y md:hidden">
                    {matches.map((match) => (
                      <MobileRecord key={match.id}>
                        <MobileRecordField
                          label={t.cohortMatches.table.campaign}
                          value={resolveCampaignName(
                            match.campaignId,
                            campaignMap,
                            t.cohortMatches.unknownCampaign,
                          )}
                        />
                        <MobileRecordField
                          label={t.cohortMatches.table.reason}
                          value={
                            match.matchReason ?? t.cohortMatches.reasonFallback
                          }
                        />
                        <MobileRecordField
                          label={t.cohortMatches.table.matchedAt}
                          value={new Date(match.matchedAt).toLocaleDateString()}
                        />
                      </MobileRecord>
                    ))}
                  </div>
                  <Table
                    containerClassName="hidden rounded-md border md:block"
                    className="border-collapse [&_td]:whitespace-normal [&_td]:px-4 [&_td]:py-3 [&_tr:hover]:bg-transparent"
                  >
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead className={patientTableHeadClassName}>
                          {t.cohortMatches.table.campaign}
                        </TableHead>
                        <TableHead className={patientTableHeadClassName}>
                          {t.cohortMatches.table.reason}
                        </TableHead>
                        <TableHead className={patientTableHeadClassName}>
                          {t.cohortMatches.table.matchedAt}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {matches.map((match) => (
                        <TableRow key={match.id}>
                          <TableCell className="font-medium text-foreground">
                            {resolveCampaignName(
                              match.campaignId,
                              campaignMap,
                              t.cohortMatches.unknownCampaign,
                            )}
                          </TableCell>
                          <TableCell className="text-xs">
                            {match.matchReason ??
                              t.cohortMatches.reasonFallback}
                          </TableCell>
                          <TableCell className="text-xs">
                            {new Date(match.matchedAt).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </>
              )}
            </CardContent>
          </Card>

          <Card
            className="border-border/70 bg-background"
            id={activeConsentPanelId}
            role="tabpanel"
            aria-labelledby={selectedCampaignId ?? undefined}
          >
            <CardHeader className="space-y-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileCheckIcon className="size-5 text-primary" aria-hidden />
                {t.consent.title}
              </CardTitle>
              <p className="text-muted-foreground text-sm">
                {t.consent.description}
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              {selectedCampaign ? (
                <div className="space-y-4">
                  <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-muted/20 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-foreground text-sm">
                          {selectedCampaign.title}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {selectedCampaign.organizationName ??
                            t.campaigns.organizationFallback}
                        </p>
                      </div>
                      <ConsentBadge consent={selectedConsent} />
                    </div>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {selectedCampaign.description ??
                        t.campaigns.descriptionFallback}
                    </p>
                    <ResearchOfferDetails
                      campaign={selectedCampaign}
                      rewardLabel={t.campaigns.rewardLabel}
                    />
                  </div>

                  <div className="space-y-3">
                    <Label className="flex items-center gap-2 font-medium text-sm">
                      <Checkbox
                        checked={optimisticConsent}
                        disabled={disableConsentToggle}
                        onCheckedChange={(checked) => {
                          if (!selectedCampaign) {
                            return;
                          }
                          const allowed = checked === true;
                          if (allowed) {
                            consentFetcher.submit(
                              consentCommand(selectedCampaign.id, true),
                              {
                                method: "post",
                                action: RND_CONTRIBUTION_ROUTE,
                              },
                            );
                            setRevocationReason("");
                            setRevocation(null);
                            return;
                          }
                          setRevocation(
                            consentCommand(selectedCampaign.id, false),
                          );
                          setRevocationDialogOpen(true);
                        }}
                      />
                      {toggleLabel}
                    </Label>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      {toggleHelper}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="font-semibold text-foreground text-sm">
                          {receiptCopy.title}
                        </p>
                        <p className="text-muted-foreground text-xs leading-relaxed">
                          {receiptCopy.description}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={!receiptHash}
                          onClick={handleCopyReceiptHash}
                        >
                          {copiedReceiptHash
                            ? receiptCopy.copied
                            : receiptCopy.copy}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={!receiptRoute}
                          onClick={() => {
                            if (!receiptRoute) return;
                            navigate(receiptRoute);
                          }}
                        >
                          {commonActions.view}
                        </Button>
                      </div>
                    </div>
                    <div className="mt-3 space-y-1">
                      <p className="text-[11px] text-muted-foreground">
                        {receiptCopy.hashLabel}
                      </p>
                      <p className="break-all rounded-lg border border-border/60 bg-background px-3 py-2 font-mono text-foreground text-xs">
                        {receiptHash ?? receiptCopy.unavailable}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="font-semibold text-foreground text-sm">
                      {t.consent.rewardLedger.title}
                    </h3>
                    {selectedRewards.length === 0 ? (
                      <p className="text-muted-foreground text-xs">
                        {t.consent.rewardLedger.empty}
                      </p>
                    ) : (
                      <>
                        {/* Mobile: Card layout */}
                        <div className="space-y-3 md:hidden">
                          {selectedRewards.map((entry) => (
                            <MobileRecord key={entry.id}>
                              <MobileRecordField
                                label={t.consent.rewardLedger.table.amount}
                                value={
                                  <span className="font-semibold text-foreground">
                                    ${(entry.amountCents / 100).toFixed(2)}{" "}
                                    {entry.currency}
                                  </span>
                                }
                              />
                              <MobileRecordField
                                label={t.consent.rewardLedger.table.type}
                                value={
                                  <span className="capitalize">
                                    {entry.entryType}
                                  </span>
                                }
                              />
                              <MobileRecordField
                                label={t.consent.rewardLedger.table.status}
                                value={
                                  <StatusBadge
                                    status={resolveStatusBadge(entry.status)}
                                  />
                                }
                              />
                              <MobileRecordField
                                label={t.consent.rewardLedger.table.notes}
                                value={entry.notes ?? "—"}
                              />
                            </MobileRecord>
                          ))}
                        </div>
                        {/* Desktop: Table layout */}
                        <Table
                          containerClassName="hidden rounded-md border md:block"
                          className="border-collapse [&_td]:whitespace-normal [&_td]:px-4 [&_td]:py-3 [&_tr:hover]:bg-transparent"
                        >
                          <caption className="sr-only">
                            {t.consent.rewardLedger.title}
                          </caption>
                          <TableHeader className="bg-muted/50">
                            <TableRow>
                              <TableHead className={patientTableHeadClassName}>
                                {t.consent.rewardLedger.table.amount}
                              </TableHead>
                              <TableHead className={patientTableHeadClassName}>
                                {t.consent.rewardLedger.table.type}
                              </TableHead>
                              <TableHead className={patientTableHeadClassName}>
                                {t.consent.rewardLedger.table.status}
                              </TableHead>
                              <TableHead className={patientTableHeadClassName}>
                                {t.consent.rewardLedger.table.notes}
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedRewards.map((entry) => (
                              <TableRow key={entry.id}>
                                <TableCell className="font-medium text-foreground">
                                  ${(entry.amountCents / 100).toFixed(2)}{" "}
                                  {entry.currency}
                                </TableCell>
                                <TableCell className="capitalize">
                                  {entry.entryType}
                                </TableCell>
                                <TableCell>
                                  <StatusBadge
                                    status={resolveStatusBadge(entry.status)}
                                  />
                                </TableCell>
                                <TableCell className="text-xs">
                                  {entry.notes ?? "—"}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold text-foreground text-sm">
                        {t.consent.exports.title}
                      </h3>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={disableExportButton}
                        onClick={handleExportRequest}
                      >
                        {isExportPendingForSelection &&
                        exportFetcher.state !== "idle" ? (
                          <Loader2Icon className="me-1 size-4 animate-spin motion-reduce:animate-none" />
                        ) : null}
                        {isExportPendingForSelection &&
                        exportFetcher.state !== "idle"
                          ? exportCopy.actions.generating
                          : exportCopy.actions.generate}
                      </Button>
                    </div>
                    {selectedExports.length === 0 ? (
                      <p className="text-muted-foreground text-xs">
                        {t.consent.exports.empty}
                      </p>
                    ) : (
                      <>
                        {/* Mobile: Card layout */}
                        <div className="space-y-3 md:hidden">
                          {selectedExports.map((entry) => (
                            <MobileRecord key={entry.id}>
                              <MobileRecordField
                                label={t.consent.exports.table.exported}
                                value={new Date(
                                  entry.exportDate,
                                ).toLocaleDateString()}
                              />
                              <MobileRecordField
                                label={t.consent.exports.table.dataTypes}
                                value={entry.dataTypes.join(", ")}
                              />
                              <MobileRecordField
                                label={t.consent.exports.table.records}
                                value={entry.recordCount.toString()}
                              />
                              <MobileRecordField
                                label={t.consent.exports.table.paymentStatus}
                                value={
                                  <span className="capitalize">
                                    {entry.paymentStatus}
                                  </span>
                                }
                              />
                              <MobileRecordField
                                label={exportCopy.table.reference}
                                value={entry.paymentReference ?? "—"}
                              />
                              <MobileRecordField
                                label={exportCopy.table.download}
                                value={renderDownloadAction(entry)}
                              />
                            </MobileRecord>
                          ))}
                        </div>
                        {/* Desktop: Table layout */}
                        <Table
                          containerClassName="hidden rounded-md border md:block"
                          className="border-collapse [&_td]:whitespace-normal [&_td]:px-4 [&_td]:py-3 [&_tr:hover]:bg-transparent"
                        >
                          <caption className="sr-only">
                            {exportCopy.caption}
                          </caption>
                          <TableHeader className="bg-muted/50">
                            <TableRow>
                              <TableHead className={patientTableHeadClassName}>
                                {t.consent.exports.table.exported}
                              </TableHead>
                              <TableHead className={patientTableHeadClassName}>
                                {t.consent.exports.table.dataTypes}
                              </TableHead>
                              <TableHead className={patientTableHeadClassName}>
                                {t.consent.exports.table.records}
                              </TableHead>
                              <TableHead className={patientTableHeadClassName}>
                                {t.consent.exports.table.paymentStatus}
                              </TableHead>
                              <TableHead className={patientTableHeadClassName}>
                                {exportCopy.table.reference}
                              </TableHead>
                              <TableHead className={patientTableHeadClassName}>
                                {exportCopy.table.download}
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedExports.map((entry) => (
                              <TableRow key={entry.id}>
                                <TableCell>
                                  {new Date(
                                    entry.exportDate,
                                  ).toLocaleDateString()}
                                </TableCell>
                                <TableCell>
                                  {entry.dataTypes.join(", ")}
                                </TableCell>
                                <TableCell>{entry.recordCount}</TableCell>
                                <TableCell className="capitalize">
                                  {entry.paymentStatus}
                                </TableCell>
                                <TableCell>
                                  {entry.paymentReference ?? "—"}
                                </TableCell>
                                <TableCell>
                                  {renderDownloadAction(entry)}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </>
                    )}
                  </div>

                  {selectedPayoutReferences.length > 0 ? (
                    <div className="space-y-2 rounded-xl border border-border/60 bg-background p-4">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-foreground text-sm">
                          {payoutReferencesCopy.title}
                        </p>
                        <Badge variant="outline">
                          {selectedPayoutReferences.length}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground text-xs">
                        {payoutReferencesCopy.description}
                      </p>
                      <ul className="space-y-1 text-xs">
                        {selectedPayoutReferences.slice(0, 5).map((entry) => (
                          <li
                            key={entry.id}
                            className="flex items-center justify-between gap-3 rounded-md border border-border/50 px-3 py-2"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-medium">
                                {entry.paymentReference}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {new Date(
                                  entry.exportDate,
                                ).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              {copiedReferenceId === entry.id ? (
                                <Badge
                                  variant="secondary"
                                  className="text-[11px]"
                                >
                                  {payoutReferencesCopy.copiedBadge}
                                </Badge>
                              ) : null}
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={payoutReferencesCopy.copyLabel.replace(
                                  "{reference}",
                                  entry.paymentReference ?? "",
                                )}
                                onClick={() =>
                                  handleCopyReference(
                                    entry.paymentReference,
                                    entry.id,
                                  )
                                }
                              >
                                <CopyIcon className="size-4" aria-hidden />
                              </Button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">
                  {consentEmptyState}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <Card
          className="border-border/70 bg-background"
          id={paymentPanelId}
          aria-live="polite"
        >
          <CardHeader className="space-y-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <ArrowDownToLineIcon
                className="size-5 text-primary"
                aria-hidden
              />
              {t.consent.batches.title}
            </CardTitle>
            <p className="text-muted-foreground text-sm">
              {batchesDescription}
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {paymentBatches.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                {t.consent.batches.empty}
              </p>
            ) : (
              <>
                {/* Mobile: Card layout */}
                <div className="space-y-3 md:hidden">
                  {paymentBatches.map((batch) => (
                    <MobileRecord key={batch.id}>
                      <MobileRecordField
                        label={t.consent.batches.table.batch}
                        value={
                          <span className="font-semibold text-foreground">
                            {batch.id}
                          </span>
                        }
                      />
                      <MobileRecordField
                        label={t.consent.batches.table.processor}
                        value={batch.processor}
                      />
                      <MobileRecordField
                        label={t.consent.batches.table.items}
                        value={batch.itemCount}
                      />
                      <MobileRecordField
                        label={t.consent.batches.table.submitted}
                        value={
                          batch.submittedAt
                            ? new Date(batch.submittedAt).toLocaleDateString()
                            : "—"
                        }
                      />
                      <MobileRecordField
                        label={t.consent.batches.table.status}
                        value={
                          <StatusBadge
                            status={resolveStatusBadge(batch.status)}
                          />
                        }
                      />
                    </MobileRecord>
                  ))}
                </div>
                {/* Desktop: Table layout */}
                <Table
                  containerClassName="hidden rounded-md border md:block"
                  className="border-collapse [&_td]:whitespace-normal [&_td]:px-4 [&_td]:py-3 [&_tr:hover]:bg-transparent"
                >
                  <caption className="sr-only">
                    {t.consent.batches.caption}
                  </caption>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead className={patientTableHeadClassName}>
                        {t.consent.batches.table.batch}
                      </TableHead>
                      <TableHead className={patientTableHeadClassName}>
                        {t.consent.batches.table.processor}
                      </TableHead>
                      <TableHead className={patientTableHeadClassName}>
                        {t.consent.batches.table.items}
                      </TableHead>
                      <TableHead className={patientTableHeadClassName}>
                        {t.consent.batches.table.submitted}
                      </TableHead>
                      <TableHead className={patientTableHeadClassName}>
                        {t.consent.batches.table.status}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paymentBatches.map((batch) => (
                      <TableRow key={batch.id}>
                        <TableCell className="font-medium text-foreground">
                          {batch.id}
                        </TableCell>
                        <TableCell>{batch.processor}</TableCell>
                        <TableCell>{batch.itemCount}</TableCell>
                        <TableCell>
                          {batch.submittedAt
                            ? new Date(batch.submittedAt).toLocaleDateString()
                            : "—"}
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            status={resolveStatusBadge(batch.status)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-muted/10">
          <CardHeader className="space-y-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <InfoIcon className="size-5 text-primary" aria-hidden />
              {t.tips.title}
            </CardTitle>
            <p className="text-muted-foreground text-sm">
              {t.tips.description}
            </p>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <TipCard
              title={t.tips.entries.reviewConsent.title}
              description={t.tips.entries.reviewConsent.description}
            />
            <TipCard
              title={t.tips.entries.trackPayouts.title}
              description={t.tips.entries.trackPayouts.description}
            />
            <TipCard
              title={t.tips.entries.controlExports.title}
              description={t.tips.entries.controlExports.description}
            />
          </CardContent>
        </Card>
      </div>

      <AlertDialog
        key={selectedCampaignId} // Reset dialog state when campaign changes
        open={revocationDialogOpen}
        onOpenChange={(open) => {
          setRevocationDialogOpen(open);
          if (!open) {
            setRevocationReason("");
            setRevocation(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{revocationCopy.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {revocationCopy.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <consentFetcher.Form
            id={revocationFormId}
            method="post"
            action={RND_CONTRIBUTION_ROUTE}
            className="space-y-3"
          >
            {Object.entries(revocation ?? {}).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
            <Label htmlFor="revocation-reason">
              {revocationCopy.reasonLabel}
            </Label>
            <Textarea
              id="revocation-reason"
              name="revokeReason"
              placeholder={revocationCopy.reasonPlaceholder}
              value={revocationReason}
              onChange={(event) => setRevocationReason(event.target.value)}
            />
            {selectedPayoutReferences.length > 0 ? (
              <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
                <p className="font-semibold text-foreground text-xs">
                  {revocationCopy.recentReferences}
                </p>
                <ul className="mt-1 space-y-1 text-muted-foreground text-xs">
                  {selectedPayoutReferences.slice(0, 3).map((entry) => (
                    <li key={entry.id} className="flex justify-between gap-2">
                      <span className="truncate">{entry.paymentReference}</span>
                      <span>
                        {new Date(entry.exportDate).toLocaleDateString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-muted-foreground text-xs">
                {revocationCopy.noReferences}
              </p>
            )}
          </consentFetcher.Form>
          <AlertDialogFooter>
            <AlertDialogCancel>{revocationCopy.cancel}</AlertDialogCancel>
            <Button
              type="submit"
              form={revocationFormId}
              disabled={!revocation || consentFetcher.state !== "idle"}
            >
              {consentFetcher.state !== "idle"
                ? revocationCopy.submitting
                : revocationCopy.submit}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function ConsentBadge({ consent }: { consent: CampaignConsent | null }) {
  const t = useRnDContributionTranslations();
  if (!consent) {
    return (
      <Badge variant="outline" className="capitalize">
        {t.consent.status.pending}
      </Badge>
    );
  }

  return consent.consentGiven ? (
    <Badge variant="secondary" className="capitalize">
      {t.consent.status.active}
    </Badge>
  ) : (
    <Badge variant="outline" className="capitalize">
      {t.consent.status.revoked}
    </Badge>
  );
}

function TipCard({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border/60 bg-background p-4 shadow-sm">
      <p className="font-semibold text-foreground text-sm">{title}</p>
      <p className="text-muted-foreground text-sm leading-relaxed">
        {description}
      </p>
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
