import {
  ActivityIcon,
  BadgeDollarSignIcon,
  BarChartBigIcon,
  DownloadIcon,
  HeartHandshakeIcon,
  ShieldAlertIcon,
  StethoscopeIcon,
  UserRoundIcon,
  UsersIcon,
} from "lucide-react";
import {
  type ComponentType,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  data,
  type FetcherWithComponents,
  href,
  Link,
  useFetcher,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";
import { PageHeader } from "~/components/layout/page-header";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { MetricStrip, MetricStripItem } from "~/components/ui/metric-strip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { useAuthAdmin } from "~/hooks/use-auth-user";
import { useIsMobile } from "~/hooks/use-mobile";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import {
  ADMIN_CAMPAIGN_STATUSES,
  type AdminCampaignStatus,
} from "~/lib/constants/admin";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { TranslationDictionary } from "~/lib/i18n/types";
import { getAdminMarketplaceDashboard } from "~/lib/services/admin-rnd-contribution.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/dashboard";

export const meta: Route.MetaFunction = ({ data, matches }) => {
  const fallbackTitle = getMetaDictionary(matches)?.admin?.dashboard?.metaTitle;
  return pageTitle(data?.metaTitle ?? fallbackTitle);
};

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("admin.dashboard.breadcrumb"),
    to: href("/admin"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (user?.role !== "admin") {
    throw data(null, { status: 403 });
  }

  const { language } = await resolveRequestLanguage(request);
  const dictionary = getMergedDictionary(language);
  const metaTitle = dictionary.admin.dashboard.metaTitle;

  const dashboard = await getAdminMarketplaceDashboard();
  return data({ dashboard, metaTitle });
}

type IntentResponse = {
  intent: string;
  status: "success" | "error";
  message?: string;
  data?: Record<string, unknown>;
};

const ADMIN_API_ROUTE = "/api/admin/rnd-contribution" as const;

type AdminConfirmation =
  | {
      kind: "status";
      campaignId: string;
      campaignTitle: string;
      status: AdminCampaignStatus;
      statusLabel: string;
    }
  | {
      kind: "payout";
      campaignId: string;
      campaignTitle: string;
      pendingRewards: number;
    }
  | {
      kind: "export";
      campaignId: string;
      campaignTitle: string;
      patientId: string;
      patientName: string;
      exportKey: string;
    };

export default function AdminIndexRoute({
  loaderData: { dashboard },
}: Route.ComponentProps) {
  const { user } = useAuthAdmin();
  const { language } = useI18n();
  const translations = useTranslations();
  const t = translations.admin.dashboard;
  const commonActions = translations.common.actions;
  const commonMessages = translations.common.messages;
  const metricsCopy = t.metrics;
  const numberLocale = language === "en" ? "en-US" : language;
  const isMobile = useIsMobile();
  const revalidator = useRevalidator();
  const statusFetcher = useFetcher<IntentResponse>();
  const payoutFetcher = useFetcher<IntentResponse>();
  const exportFetcher = useFetcher<IntentResponse>();
  const toastCopy = t.toasts;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const formatRelative = (value: string | null) =>
    formatRelativeTime(value) || "—";
  const [pendingStatusCampaignId, setPendingStatusCampaignId] = useState<
    string | null
  >(null);
  const [pendingStatusValue, setPendingStatusValue] = useState<string | null>(
    null,
  );
  const [pendingPayoutCampaignId, setPendingPayoutCampaignId] = useState<
    string | null
  >(null);
  const [pendingExportKey, setPendingExportKey] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<AdminConfirmation | null>(
    null,
  );

  useFetcherResult(statusFetcher, {
    onComplete: () => {
      setPendingStatusCampaignId(null);
      setPendingStatusValue(null);
    },
    onSuccess: () => {
      toast.success(toastCopy.statusUpdated);
      revalidator.revalidate();
    },
    onError: (message) => toast.error(message ?? toastCopy.statusUpdateFailed),
  });

  useFetcherResult(payoutFetcher, {
    onComplete: () => setPendingPayoutCampaignId(null),
    onSuccess: () => {
      toast.success(toastCopy.payoutQueued);
      revalidator.revalidate();
    },
    onError: (message) => toast.error(message ?? toastCopy.payoutQueueFailed),
  });

  useFetcherResult(exportFetcher, {
    onComplete: () => setPendingExportKey(null),
    onSuccess: () => {
      toast.success(toastCopy.exportRequested);
      revalidator.revalidate();
    },
    onError: (message) => toast.error(message ?? toastCopy.exportRequestFailed),
  });

  const campaignStatusOptions = useMemo(
    () =>
      ADMIN_CAMPAIGN_STATUSES.map((status) => ({
        value: status,
        label:
          t.campaignManagement.statuses[
            status as keyof typeof t.campaignManagement.statuses
          ] || status,
      })),
    [t.campaignManagement.statuses],
  );
  const greeting = t.greetingTemplate.replace("{name}", user.name);
  const pageDescription = t.description;
  const campaignCopy = t.campaignManagement;
  const recentConsentsCopy = t.recentConsents;
  const auditCopy = t.audit;
  const exportJobsCopy = t.exportJobs;
  const paymentCopy = t.paymentBatches;

  const submitCampaignStatusChange = (campaignId: string, value: string) => {
    setPendingStatusCampaignId(campaignId);
    setPendingStatusValue(value);
    const formData = new FormData();
    formData.append("intent", "update-campaign-status");
    formData.append("campaignId", campaignId);
    formData.append("status", value);
    statusFetcher.submit(formData, {
      method: "post",
      action: ADMIN_API_ROUTE,
    });
  };

  const submitQueuePayout = (campaignId: string) => {
    setPendingPayoutCampaignId(campaignId);
    const formData = new FormData();
    formData.append("intent", "queue-payout");
    formData.append("campaignId", campaignId);
    payoutFetcher.submit(formData, {
      method: "post",
      action: ADMIN_API_ROUTE,
    });
  };

  const submitRequestExport = (
    campaignId: string,
    patientId: string,
    exportKey: string,
  ) => {
    setPendingExportKey(exportKey);
    const formData = new FormData();
    formData.append("intent", "request-export");
    formData.append("campaignId", campaignId);
    formData.append("patientId", patientId);
    formData.append("includeDocuments", "true");
    formData.append("includeBiomarkers", "true");
    formData.append("includeTimeline", "true");
    exportFetcher.submit(formData, {
      method: "post",
      action: ADMIN_API_ROUTE,
    });
  };

  const confirmAction = () => {
    if (!confirmation) return;
    switch (confirmation.kind) {
      case "status":
        submitCampaignStatusChange(
          confirmation.campaignId,
          confirmation.status,
        );
        break;
      case "payout":
        submitQueuePayout(confirmation.campaignId);
        break;
      case "export":
        submitRequestExport(
          confirmation.campaignId,
          confirmation.patientId,
          confirmation.exportKey,
        );
        break;
    }
    setConfirmation(null);
  };

  const confirmationContent = resolveConfirmationContent(
    confirmation,
    t.confirmations,
  );

  return (
    <div className="space-y-6 md:space-y-8">
      <PageHeader
        size="lg"
        mobilePresentation="content"
        title={greeting}
        description={pageDescription}
      />

      <nav
        aria-label={t.sectionNavigationLabel}
        className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
      >
        {[
          ["#admin-platform", t.platformOverview.title],
          ["#admin-campaigns", t.campaignManagement.title],
          ["#admin-consents", t.recentConsents.title],
          ["#admin-export-jobs", t.exportJobs.title],
          ["#admin-payment-batches", t.paymentBatches.title],
        ].map(([to, label]) => (
          <Button key={to} variant="outline" size="sm" asChild>
            <a href={to} className="whitespace-nowrap">
              {label}
            </a>
          </Button>
        ))}
      </nav>

      <section id="admin-platform" className="scroll-mt-24 space-y-3">
        <div>
          <h2 className="font-semibold text-lg">{t.platformOverview.title}</h2>
          <p className="text-muted-foreground text-sm">
            {t.platformOverview.description}
          </p>
        </div>
        <MetricStrip>
          <MetricCard
            title={t.platformOverview.totalAccounts.title}
            helper={t.platformOverview.totalAccounts.helper}
            icon={UserRoundIcon}
            value={dashboard.platformMetrics.totalAccounts}
            locale={numberLocale}
            to="/admin/users"
          />
          <MetricCard
            title={t.platformOverview.patientAccounts.title}
            helper={t.platformOverview.patientAccounts.helper}
            icon={StethoscopeIcon}
            value={dashboard.platformMetrics.patientAccounts}
            locale={numberLocale}
            to="/admin/patients"
          />
          <MetricCard
            title={t.platformOverview.caregiverAccounts.title}
            helper={t.platformOverview.caregiverAccounts.helper}
            icon={HeartHandshakeIcon}
            value={dashboard.platformMetrics.caregiverAccounts}
            locale={numberLocale}
            to="/admin/caregivers"
          />
          <MetricCard
            title={t.platformOverview.restrictedAccounts.title}
            helper={t.platformOverview.restrictedAccounts.helper}
            icon={ShieldAlertIcon}
            value={dashboard.platformMetrics.restrictedAccounts}
            locale={numberLocale}
            to="/admin/users"
          />
        </MetricStrip>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="font-semibold text-lg">
            {t.researchOperations.title}
          </h2>
          <p className="text-muted-foreground text-sm">
            {t.researchOperations.description}
          </p>
        </div>
        <MetricStrip>
          <MetricCard
            title={metricsCopy.totalCampaigns.title}
            helper={metricsCopy.totalCampaigns.helper}
            icon={BarChartBigIcon}
            value={dashboard.metrics.totalCampaigns}
            locale={numberLocale}
          />
          <MetricCard
            title={metricsCopy.activeConsents.title}
            helper={metricsCopy.activeConsents.helper}
            icon={UsersIcon}
            value={dashboard.metrics.totalConsents}
            locale={numberLocale}
          />
          <MetricCard
            title={metricsCopy.pendingExports.title}
            helper={metricsCopy.pendingExports.helper}
            icon={DownloadIcon}
            value={dashboard.metrics.pendingExports}
            locale={numberLocale}
          />
          <MetricCard
            title={metricsCopy.pendingPayouts.title}
            helper={metricsCopy.pendingPayouts.helper}
            icon={BadgeDollarSignIcon}
            value={dashboard.metrics.pendingPayouts}
            locale={numberLocale}
          />
        </MetricStrip>
      </section>

      <section id="admin-campaigns" className="scroll-mt-24">
        <Card className="border-border/60 shadow-sm">
          <CardHeader className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>{campaignCopy.title}</CardTitle>
              <CardDescription>{campaignCopy.description}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {dashboard.campaigns.length === 0 ? (
              <div className="rounded-xl border border-border/60 bg-muted/20 p-6 text-center text-muted-foreground text-sm">
                {commonMessages.noResultsFound}
              </div>
            ) : isMobile ? (
              <div className="space-y-3">
                {dashboard.campaigns.map((campaign) => {
                  const pendingExports = campaign.pendingExports;
                  const pendingRewards = campaign.pendingRewards;
                  const statusPending =
                    pendingStatusCampaignId === campaign.id &&
                    statusFetcher.state !== "idle";
                  const payoutPending =
                    pendingPayoutCampaignId === campaign.id &&
                    payoutFetcher.state !== "idle";
                  const selectedStatus =
                    pendingStatusCampaignId === campaign.id &&
                    pendingStatusValue
                      ? pendingStatusValue
                      : campaign.status;
                  const statusLabel =
                    campaignCopy.statuses[
                      selectedStatus as keyof typeof campaignCopy.statuses
                    ] || selectedStatus;

                  return (
                    <div
                      key={campaign.id}
                      className="rounded-xl border border-border/60 bg-muted/20 p-3.5 text-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">{campaign.title}</p>
                          <p className="text-muted-foreground text-xs">
                            {campaign.organizationName}
                          </p>
                        </div>
                        <Badge
                          variant="outline"
                          className="h-6 w-fit px-2 text-[11px] capitalize"
                        >
                          {statusLabel}
                        </Badge>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <p className="text-muted-foreground text-xs">
                            {campaignCopy.headers.reward}
                          </p>
                          <p className="font-medium">
                            {formatCurrency(
                              campaign.rewardAmountCents,
                              campaign.rewardCurrency,
                              numberLocale,
                            )}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            {campaign.rewardType ??
                              campaignCopy.rewardTypeFallback}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">
                            {campaignCopy.headers.consents}
                          </p>
                          <p className="font-medium">
                            {campaign.activeConsents.toLocaleString(
                              numberLocale,
                            )}{" "}
                            {campaignCopy.consentsActive}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            {campaign.revokedConsents.toLocaleString(
                              numberLocale,
                            )}{" "}
                            {campaignCopy.consentsRevoked}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">
                            {campaignCopy.headers.pending}
                          </p>
                          <div className="mt-1 flex flex-wrap gap-2">
                            <StatusPill
                              label={campaignCopy.pendingExportsLabel}
                              value={pendingExports}
                              locale={numberLocale}
                            />
                            <StatusPill
                              label={campaignCopy.pendingRewardsLabel}
                              value={pendingRewards}
                              locale={numberLocale}
                            />
                          </div>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">
                            {campaignCopy.headers.lastExport}
                          </p>
                          <p className="font-medium text-sm">
                            {campaign.lastExportedAt
                              ? formatRelative(campaign.lastExportedAt)
                              : campaignCopy.lastExportEmpty}
                          </p>
                        </div>
                        <div className="col-span-2 space-y-2">
                          <Select
                            value={selectedStatus}
                            disabled={statusPending}
                            onValueChange={(value) =>
                              setConfirmation({
                                kind: "status",
                                campaignId: campaign.id,
                                campaignTitle: campaign.title,
                                status: value as AdminCampaignStatus,
                                statusLabel:
                                  campaignCopy.statuses[
                                    value as keyof typeof campaignCopy.statuses
                                  ] || value,
                              })
                            }
                          >
                            <SelectTrigger
                              aria-label={campaignCopy.statusSelectLabel}
                              className="w-full"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {campaignStatusOptions.map((option) => (
                                <SelectItem
                                  key={option.value}
                                  value={option.value}
                                >
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            variant="outline"
                            size="sm"
                            className="min-h-11 w-full px-4 md:min-h-9 md:px-3"
                            disabled={payoutPending || pendingRewards === 0}
                            onClick={() =>
                              setConfirmation({
                                kind: "payout",
                                campaignId: campaign.id,
                                campaignTitle: campaign.title,
                                pendingRewards,
                              })
                            }
                          >
                            {payoutPending
                              ? campaignCopy.queuePayouts.pending
                              : campaignCopy.queuePayouts.idle}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-border/60">
                <div className="overflow-x-auto">
                  <Table className="min-w-[980px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="h-11 bg-muted/40 md:h-9">
                          {campaignCopy.headers.campaign}
                        </TableHead>
                        <TableHead className="h-11 bg-muted/40 md:h-9">
                          {campaignCopy.headers.reward}
                        </TableHead>
                        <TableHead className="h-11 bg-muted/40 md:h-9">
                          {campaignCopy.headers.consents}
                        </TableHead>
                        <TableHead className="h-11 bg-muted/40 md:h-9">
                          {campaignCopy.headers.pending}
                        </TableHead>
                        <TableHead className="h-11 bg-muted/40 md:h-9">
                          {campaignCopy.headers.lastExport}
                        </TableHead>
                        <TableHead className="h-11 bg-muted/40 md:h-9">
                          {campaignCopy.headers.status}
                        </TableHead>
                        <TableHead className="h-11 bg-muted/40 text-right md:h-9">
                          {campaignCopy.headers.actions}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dashboard.campaigns.map((campaign) => {
                        const pendingExports = campaign.pendingExports;
                        const pendingRewards = campaign.pendingRewards;
                        const statusPending =
                          pendingStatusCampaignId === campaign.id &&
                          statusFetcher.state !== "idle";
                        const payoutPending =
                          pendingPayoutCampaignId === campaign.id &&
                          payoutFetcher.state !== "idle";
                        return (
                          <TableRow
                            key={campaign.id}
                            className="hover:bg-accent/40"
                          >
                            <TableCell className="min-w-[160px] align-top">
                              <div className="font-medium">
                                {campaign.title}
                              </div>
                              <div className="text-muted-foreground text-sm">
                                {campaign.organizationName}
                              </div>
                            </TableCell>
                            <TableCell className="align-top">
                              <div className="font-medium">
                                {formatCurrency(
                                  campaign.rewardAmountCents,
                                  campaign.rewardCurrency,
                                  numberLocale,
                                )}
                              </div>
                              <div className="text-muted-foreground text-sm">
                                {campaign.rewardType ??
                                  campaignCopy.rewardTypeFallback}
                              </div>
                            </TableCell>
                            <TableCell className="align-top">
                              <div className="font-semibold">
                                {campaign.activeConsents.toLocaleString(
                                  numberLocale,
                                )}{" "}
                                {campaignCopy.consentsActive}
                              </div>
                              <div className="text-muted-foreground text-sm">
                                {campaign.revokedConsents.toLocaleString(
                                  numberLocale,
                                )}{" "}
                                {campaignCopy.consentsRevoked}
                              </div>
                            </TableCell>
                            <TableCell className="space-y-1 align-top">
                              <StatusPill
                                label={campaignCopy.pendingExportsLabel}
                                value={pendingExports}
                                locale={numberLocale}
                              />
                              <StatusPill
                                label={campaignCopy.pendingRewardsLabel}
                                value={pendingRewards}
                                locale={numberLocale}
                              />
                            </TableCell>
                            <TableCell className="align-top text-sm">
                              {campaign.lastExportedAt
                                ? formatRelative(campaign.lastExportedAt)
                                : campaignCopy.lastExportEmpty}
                            </TableCell>
                            <TableCell className="align-top">
                              <Select
                                value={
                                  pendingStatusCampaignId === campaign.id &&
                                  pendingStatusValue
                                    ? pendingStatusValue
                                    : campaign.status
                                }
                                disabled={statusPending}
                                onValueChange={(value) =>
                                  setConfirmation({
                                    kind: "status",
                                    campaignId: campaign.id,
                                    campaignTitle: campaign.title,
                                    status: value as AdminCampaignStatus,
                                    statusLabel:
                                      campaignCopy.statuses[
                                        value as keyof typeof campaignCopy.statuses
                                      ] || value,
                                  })
                                }
                              >
                                <SelectTrigger
                                  aria-label={campaignCopy.statusSelectLabel}
                                  className="min-w-[10.5rem]"
                                >
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {campaignStatusOptions.map((option) => (
                                    <SelectItem
                                      key={option.value}
                                      value={option.value}
                                    >
                                      {option.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </TableCell>
                            <TableCell className="text-right align-top">
                              <Button
                                variant="outline"
                                size="sm"
                                className="min-h-11 px-4 md:min-h-9 md:px-3"
                                disabled={payoutPending || pendingRewards === 0}
                                onClick={() =>
                                  setConfirmation({
                                    kind: "payout",
                                    campaignId: campaign.id,
                                    campaignTitle: campaign.title,
                                    pendingRewards,
                                  })
                                }
                              >
                                {payoutPending
                                  ? campaignCopy.queuePayouts.pending
                                  : campaignCopy.queuePayouts.idle}
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card
          id="admin-consents"
          className="scroll-mt-24 border-border/60 shadow-sm lg:col-span-2"
        >
          <CardHeader>
            <CardTitle>{recentConsentsCopy.title}</CardTitle>
            <CardDescription>{recentConsentsCopy.description}</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            {dashboard.recentConsents.length === 0 ? (
              <div className="rounded-xl border border-border/60 bg-muted/20 p-6 text-center text-muted-foreground text-sm">
                {commonMessages.noResultsFound}
              </div>
            ) : isMobile ? (
              <div className="space-y-3">
                {dashboard.recentConsents.map((consent) => {
                  const statusLabel = consent.consentGiven
                    ? recentConsentsCopy.statusActive
                    : recentConsentsCopy.statusRevoked;
                  const exportKey = `${consent.campaignId}:${consent.patientId}`;
                  const exportPending =
                    pendingExportKey === exportKey &&
                    exportFetcher.state !== "idle";

                  return (
                    <div
                      key={consent.id}
                      className="rounded-xl border border-border/60 bg-muted/20 p-3.5 text-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">
                            {consent.patientName ??
                              recentConsentsCopy.patientUnknown}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            {consent.patientEmail ??
                              recentConsentsCopy.emailUnknown}
                          </p>
                        </div>
                        <Badge
                          variant={
                            consent.consentGiven ? "outline" : "destructive"
                          }
                          className="h-6 w-fit px-2 text-[11px]"
                        >
                          {statusLabel}
                        </Badge>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <p className="text-muted-foreground text-xs">
                            {recentConsentsCopy.headers.campaign}
                          </p>
                          <p className="font-medium">{consent.campaignTitle}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">
                            {recentConsentsCopy.headers.updated}
                          </p>
                          <p className="font-medium text-sm">
                            {formatRelative(consent.lastUpdatedAt)}
                          </p>
                        </div>
                        <div className="col-span-2 grid gap-2">
                          <Button
                            asChild
                            size="sm"
                            variant="outline"
                            className="min-h-11 w-full px-4 md:min-h-9 md:px-3"
                          >
                            <Link
                              to={`/admin/consents/${consent.id}/receipt`}
                              prefetch="intent"
                            >
                              {commonActions.view}
                            </Link>
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            className="min-h-11 w-full px-4 md:min-h-9 md:px-3"
                            disabled={!consent.consentGiven || exportPending}
                            onClick={() =>
                              setConfirmation({
                                kind: "export",
                                campaignId: consent.campaignId,
                                campaignTitle: consent.campaignTitle,
                                patientId: consent.patientId,
                                patientName:
                                  consent.patientName ??
                                  recentConsentsCopy.patientUnknown,
                                exportKey,
                              })
                            }
                          >
                            {exportPending
                              ? recentConsentsCopy.exportButtons.pending
                              : recentConsentsCopy.exportButtons.idle}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-border/60">
                <Table className="w-full table-fixed">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="h-11 w-[24%] bg-muted/40 md:h-9">
                        {recentConsentsCopy.headers.patient}
                      </TableHead>
                      <TableHead className="h-11 w-[22%] bg-muted/40 md:h-9">
                        {recentConsentsCopy.headers.campaign}
                      </TableHead>
                      <TableHead className="h-11 w-[12%] bg-muted/40 md:h-9">
                        {recentConsentsCopy.headers.status}
                      </TableHead>
                      <TableHead className="h-11 w-[14%] bg-muted/40 md:h-9">
                        {recentConsentsCopy.headers.updated}
                      </TableHead>
                      <TableHead className="h-11 w-[28%] bg-muted/40 text-right md:h-9">
                        {recentConsentsCopy.headers.export}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dashboard.recentConsents.map((consent) => {
                      const statusLabel = consent.consentGiven
                        ? recentConsentsCopy.statusActive
                        : recentConsentsCopy.statusRevoked;
                      const exportKey = `${consent.campaignId}:${consent.patientId}`;
                      const exportPending =
                        pendingExportKey === exportKey &&
                        exportFetcher.state !== "idle";
                      return (
                        <TableRow
                          key={consent.id}
                          className="hover:bg-accent/40"
                        >
                          <TableCell>
                            <div className="break-words font-medium">
                              {consent.patientName ??
                                recentConsentsCopy.patientUnknown}
                            </div>
                            <div className="break-all text-muted-foreground text-xs">
                              {consent.patientEmail ??
                                recentConsentsCopy.emailUnknown}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="break-words font-medium">
                              {consent.campaignTitle}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                consent.consentGiven ? "outline" : "destructive"
                              }
                            >
                              {statusLabel}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {formatRelative(consent.lastUpdatedAt)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex flex-col items-stretch gap-2">
                              <Button
                                asChild
                                size="sm"
                                variant="outline"
                                className="min-h-11 px-4 md:min-h-9 md:px-3"
                              >
                                <Link
                                  to={`/admin/consents/${consent.id}/receipt`}
                                  prefetch="intent"
                                >
                                  {commonActions.view}
                                </Link>
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                className="min-h-11 px-4 md:min-h-9 md:px-3"
                                disabled={
                                  !consent.consentGiven || exportPending
                                }
                                onClick={() =>
                                  setConfirmation({
                                    kind: "export",
                                    campaignId: consent.campaignId,
                                    campaignTitle: consent.campaignTitle,
                                    patientId: consent.patientId,
                                    patientName:
                                      consent.patientName ??
                                      recentConsentsCopy.patientUnknown,
                                    exportKey,
                                  })
                                }
                              >
                                {exportPending
                                  ? recentConsentsCopy.exportButtons.pending
                                  : recentConsentsCopy.exportButtons.idle}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
        <Card
          id="admin-audit"
          className="scroll-mt-24 border-border/60 shadow-sm"
        >
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle>{auditCopy.title}</CardTitle>
              <CardDescription>{auditCopy.description}</CardDescription>
            </div>
            <Badge
              variant="outline"
              className="flex h-6 items-center gap-1 px-2 text-[11px]"
            >
              <ActivityIcon className="size-3" aria-hidden />
              {auditCopy.realtime}
            </Badge>
          </CardHeader>
          <CardContent>
            {dashboard.auditEntries.length === 0 ? (
              <p className="text-muted-foreground text-sm">{auditCopy.empty}</p>
            ) : (
              <ul className="space-y-2.5">
                {dashboard.auditEntries.map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-lg border border-border/60 bg-muted/20 p-3"
                  >
                    <p className="font-medium text-sm">{entry.description}</p>
                    <p className="mt-1 text-muted-foreground text-xs">
                      {formatRelative(entry.createdAt)} ·{" "}
                      {entry.actorName ?? auditCopy.actorSystem}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
          <CardFooter className="pt-0">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="min-h-11 w-full px-4 md:min-h-9 md:w-auto md:px-3"
            >
              <Link to="/admin/audit-log" prefetch="intent">
                {auditCopy.viewFullLog}
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card
          id="admin-export-jobs"
          className="scroll-mt-24 border-border/60 shadow-sm"
        >
          <CardHeader>
            <CardTitle>{exportJobsCopy.title}</CardTitle>
            <CardDescription>{exportJobsCopy.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {dashboard.exportJobs.length === 0 && (
              <p className="text-muted-foreground text-sm">
                {exportJobsCopy.empty}
              </p>
            )}
            {dashboard.exportJobs.map((job) => (
              <div
                key={job.id}
                className="rounded-xl border border-border/60 bg-muted/20 p-3.5 text-sm transition-colors hover:bg-muted/30"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="font-medium">{job.campaignTitle}</p>
                    <p className="break-words text-muted-foreground text-xs">
                      {exportJobsCopy.requestedByTemplate.replace(
                        "{name}",
                        job.requestedBy.name ?? exportJobsCopy.notAvailable,
                      )}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className="h-6 w-fit px-2 text-[11px] capitalize"
                  >
                    {exportJobsCopy.statuses[
                      job.status as keyof typeof exportJobsCopy.statuses
                    ] || job.status}
                  </Badge>
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-2 text-muted-foreground text-xs sm:grid-cols-2 [&_dd]:mt-0.5 [&_dd]:font-medium [&_dd]:text-foreground [&_dt]:uppercase [&_dt]:tracking-wide">
                  <div>
                    <dt>{exportJobsCopy.created}</dt>
                    <dd>{formatRelative(job.createdAt)}</dd>
                  </div>
                  <div>
                    <dt>{exportJobsCopy.completed}</dt>
                    <dd>
                      {job.completedAt
                        ? formatRelative(job.completedAt)
                        : exportJobsCopy.notAvailable}
                    </dd>
                  </div>
                </dl>
                {(job.errorMessage || job.errorCode) && (
                  <p className="mt-2 break-words rounded-md border border-destructive/30 bg-destructive/10 px-2 py-1.5 text-destructive text-xs">
                    {(job.errorCode &&
                      exportJobsCopy.errors?.[
                        job.errorCode as keyof typeof exportJobsCopy.errors
                      ]) ||
                      job.errorMessage ||
                      job.errorCode}
                  </p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
        <Card
          id="admin-payment-batches"
          className="scroll-mt-24 border-border/60 shadow-sm"
        >
          <CardHeader>
            <CardTitle>{paymentCopy.title}</CardTitle>
            <CardDescription>{paymentCopy.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {dashboard.paymentBatches.length === 0 && (
              <p className="text-muted-foreground text-sm">
                {paymentCopy.empty}
              </p>
            )}
            {dashboard.paymentBatches.map((batch) => (
              <div
                key={batch.id}
                className="rounded-xl border border-border/60 bg-muted/20 p-3.5 text-sm transition-colors hover:bg-muted/30"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="font-medium">
                      {paymentCopy.batchLabelTemplate.replace(
                        "{id}",
                        batch.id.slice(0, 8),
                      )}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {batch.processor} ·{" "}
                      {paymentCopy.itemCountTemplate.replace(
                        "{count}",
                        String(batch.itemCount),
                      )}
                    </p>
                  </div>
                  <Badge
                    variant={
                      batch.status === "failed" ? "destructive" : "outline"
                    }
                    className="h-6 w-fit px-2 text-[11px] capitalize"
                  >
                    {paymentCopy.statuses[
                      batch.status as keyof typeof paymentCopy.statuses
                    ] || batch.status}
                  </Badge>
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-2 text-muted-foreground text-xs sm:grid-cols-2 [&_dd]:mt-0.5 [&_dd]:font-medium [&_dd]:text-foreground [&_dt]:uppercase [&_dt]:tracking-wide">
                  <div>
                    <dt>{paymentCopy.submitted}</dt>
                    <dd>{formatRelative(batch.submittedAt)}</dd>
                  </div>
                  <div>
                    <dt>{paymentCopy.notes}</dt>
                    <dd className="break-words">
                      {batch.notes ?? paymentCopy.noNotes}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <AlertDialog
        open={confirmation !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmationContent?.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmationContent?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.confirmations.cancel}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmAction}>
              {confirmationContent?.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function MetricCard({
  title,
  helper,
  value,
  icon: Icon,
  locale = "en-US",
  to,
}: {
  title: string;
  helper: string;
  value: number;
  icon: ComponentType<{ className?: string }>;
  locale?: string;
  to?: string;
}) {
  return (
    <MetricStripItem
      label={title}
      value={value.toLocaleString(locale)}
      icon={Icon}
      detail={helper}
      to={to}
    />
  );
}

function resolveConfirmationContent(
  confirmation: AdminConfirmation | null,
  copy: TranslationDictionary["admin"]["dashboard"]["confirmations"],
) {
  if (!confirmation) return null;
  switch (confirmation.kind) {
    case "status":
      return {
        title: copy.status.title,
        description: formatTranslation(copy.status.description, {
          campaign: confirmation.campaignTitle,
          status: confirmation.statusLabel,
        }),
        confirm: copy.status.confirm,
      };
    case "payout":
      return {
        title: copy.payout.title,
        description: formatTranslation(copy.payout.description, {
          campaign: confirmation.campaignTitle,
          count: confirmation.pendingRewards,
        }),
        confirm: copy.payout.confirm,
      };
    case "export":
      return {
        title: copy.export.title,
        description: formatTranslation(copy.export.description, {
          campaign: confirmation.campaignTitle,
          patient: confirmation.patientName,
        }),
        confirm: copy.export.confirm,
      };
  }
}

function StatusPill({
  label,
  value,
  locale = "en-US",
}: {
  label: string;
  value: number;
  locale?: string;
}) {
  const variant = value > 0 ? "default" : "outline";
  return (
    <Badge variant={variant} className="h-6 w-fit px-2 text-[11px]">
      {label}: {value.toLocaleString(locale)}
    </Badge>
  );
}

function formatCurrency(value: number, currency = "USD", locale = "en-US") {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value / 100);
}

function useFetcherResult(
  fetcher: FetcherWithComponents<IntentResponse>,
  options: {
    onComplete?: () => void;
    onSuccess?: () => void;
    onError?: (message?: string) => void;
  },
) {
  const callbacksRef = useRef(options);
  callbacksRef.current = options;

  useEffect(() => {
    if (fetcher.state !== "idle") return;
    if (!fetcher.data) return;
    const { onComplete, onSuccess, onError } = callbacksRef.current;
    onComplete?.();
    if (fetcher.data.status === "success") {
      onSuccess?.();
    } else {
      onError?.(fetcher.data.message);
    }
  }, [fetcher.state, fetcher.data]);
}
