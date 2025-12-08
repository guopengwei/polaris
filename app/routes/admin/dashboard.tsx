import { formatDistanceToNow } from "date-fns";
import {
  ActivityIcon,
  BadgeDollarSignIcon,
  BarChartBigIcon,
  DownloadIcon,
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
import { ADMIN_CAMPAIGN_STATUSES } from "~/lib/constants/admin";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { dictionaries } from "~/lib/i18n/dictionaries";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { getAdminMarketplaceDashboard } from "~/lib/services/admin-marketplace.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/dashboard";

export const meta: Route.MetaFunction = ({ data }) => [
  { title: data?.metaTitle ?? "Dashboard" },
];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("admin.dashboard.breadcrumb"),
    to: href("/admin"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  if (user?.role !== "admin") {
    throw data(null, { status: 403 });
  }

  const { language } = await resolveRequestLanguage(request);
  const fallbackDictionary = dictionaries[DEFAULT_LANGUAGE];
  const dictionary = dictionaries[language] ?? fallbackDictionary;
  const metaTitle =
    dictionary?.admin?.dashboard?.metaTitle ??
    fallbackDictionary?.admin?.dashboard?.metaTitle ??
    "Dashboard";

  const dashboard = await getAdminMarketplaceDashboard();
  return data({ dashboard, metaTitle });
}

type IntentResponse = {
  intent: string;
  status: "success" | "error";
  message?: string;
  data?: Record<string, unknown>;
};

const ADMIN_API_ROUTE = "/api/admin/marketplace" as const;

export default function AdminIndexRoute({
  loaderData: { dashboard },
}: Route.ComponentProps) {
  const { user } = useAuthAdmin();
  const { language } = useI18n();
  const t = useTranslations().admin?.dashboard;
  const metricsCopy = t?.metrics;
  const numberLocale = language === "en" ? "en-US" : language;
  const revalidator = useRevalidator();
  const statusFetcher = useFetcher<IntentResponse>();
  const payoutFetcher = useFetcher<IntentResponse>();
  const exportFetcher = useFetcher<IntentResponse>();
  const toastCopy = t?.toasts;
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

  useFetcherResult(statusFetcher, {
    onComplete: () => {
      setPendingStatusCampaignId(null);
      setPendingStatusValue(null);
    },
    onSuccess: () => {
      toast.success(toastCopy?.statusUpdated ?? "Campaign status updated");
      revalidator.revalidate();
    },
    onError: (message) =>
      toast.error(
        message ?? toastCopy?.statusUpdateFailed ?? "Unable to update status",
      ),
  });

  useFetcherResult(payoutFetcher, {
    onComplete: () => setPendingPayoutCampaignId(null),
    onSuccess: () => {
      toast.success(toastCopy?.payoutQueued ?? "Payout batch queued");
      revalidator.revalidate();
    },
    onError: (message) =>
      toast.error(
        message ?? toastCopy?.payoutQueueFailed ?? "Unable to queue payout",
      ),
  });

  useFetcherResult(exportFetcher, {
    onComplete: () => setPendingExportKey(null),
    onSuccess: () => {
      toast.success(toastCopy?.exportRequested ?? "Export request submitted");
      revalidator.revalidate();
    },
    onError: (message) =>
      toast.error(
        message ?? toastCopy?.exportRequestFailed ?? "Unable to request export",
      ),
  });

  const campaignStatusOptions = useMemo(
    () =>
      ADMIN_CAMPAIGN_STATUSES.map((status) => ({
        value: status,
        label: status
          .replace(/_/g, " ")
          .replace(/\b\w/g, (char) => char.toUpperCase()),
      })),
    [],
  );
  const greeting = (t?.greetingTemplate ?? "👋 Hi, {name}").replace(
    "{name}",
    user.name,
  );
  const pageDescription =
    t?.description ??
    "Monitor marketplace operations, campaigns, exports, and payouts.";
  const campaignCopy = t?.campaignManagement;
  const recentConsentsCopy = t?.recentConsents;
  const auditCopy = t?.audit;
  const exportJobsCopy = t?.exportJobs;
  const paymentCopy = t?.paymentBatches;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-semibold text-2xl">{greeting}</h1>
        <p className="text-muted-foreground">{pageDescription}</p>
      </header>

      <section>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title={metricsCopy?.totalCampaigns?.title ?? "Total campaigns"}
            helper={
              metricsCopy?.totalCampaigns?.helper ??
              "Tracked marketplace programs"
            }
            icon={BarChartBigIcon}
            value={dashboard.metrics.totalCampaigns}
            locale={numberLocale}
          />
          <MetricCard
            title={metricsCopy?.activeConsents?.title ?? "Active consents"}
            helper={
              metricsCopy?.activeConsents?.helper ??
              "Patient approvals across campaigns"
            }
            icon={UsersIcon}
            value={dashboard.metrics.totalConsents}
            locale={numberLocale}
          />
          <MetricCard
            title={metricsCopy?.pendingExports?.title ?? "Pending exports"}
            helper={
              metricsCopy?.pendingExports?.helper ?? "Jobs queued or processing"
            }
            icon={DownloadIcon}
            value={dashboard.metrics.pendingExports}
            locale={numberLocale}
          />
          <MetricCard
            title={metricsCopy?.pendingPayouts?.title ?? "Pending payouts"}
            helper={
              metricsCopy?.pendingPayouts?.helper ??
              "Ledger entries awaiting batches"
            }
            icon={BadgeDollarSignIcon}
            value={dashboard.metrics.pendingPayouts}
            locale={numberLocale}
          />
        </div>
      </section>

      <section>
        <Card>
          <CardHeader className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>
                {campaignCopy?.title ?? "Campaign management"}
              </CardTitle>
              <CardDescription>
                {campaignCopy?.description ??
                  "Review status, consent health, and trigger payouts per campaign."}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    {campaignCopy?.headers?.campaign ?? "Campaign"}
                  </TableHead>
                  <TableHead>
                    {campaignCopy?.headers?.reward ?? "Reward"}
                  </TableHead>
                  <TableHead>
                    {campaignCopy?.headers?.consents ?? "Consents"}
                  </TableHead>
                  <TableHead>
                    {campaignCopy?.headers?.pending ?? "Pending"}
                  </TableHead>
                  <TableHead>
                    {campaignCopy?.headers?.lastExport ?? "Last export"}
                  </TableHead>
                  <TableHead>
                    {campaignCopy?.headers?.status ?? "Status"}
                  </TableHead>
                  <TableHead className="text-right">
                    {campaignCopy?.headers?.actions ?? "Actions"}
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
                    <TableRow key={campaign.id}>
                      <TableCell className="min-w-[160px] align-top">
                        <div className="font-medium">{campaign.title}</div>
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
                            campaignCopy?.rewardTypeFallback ??
                            "gift card"}
                        </div>
                      </TableCell>
                      <TableCell className="align-top">
                        <div className="font-semibold">
                          {campaign.activeConsents.toLocaleString(numberLocale)}{" "}
                          {campaignCopy?.consentsActive ?? "active"}
                        </div>
                        <div className="text-muted-foreground text-sm">
                          {campaign.revokedConsents.toLocaleString(
                            numberLocale,
                          )}{" "}
                          {campaignCopy?.consentsRevoked ?? "revoked"}
                        </div>
                      </TableCell>
                      <TableCell className="space-y-1 align-top">
                        <StatusPill
                          label={campaignCopy?.pendingExportsLabel ?? "Exports"}
                          value={pendingExports}
                          locale={numberLocale}
                        />
                        <StatusPill
                          label={campaignCopy?.pendingRewardsLabel ?? "Rewards"}
                          value={pendingRewards}
                          locale={numberLocale}
                        />
                      </TableCell>
                      <TableCell className="align-top text-sm">
                        {campaign.lastExportedAt
                          ? formatRelative(campaign.lastExportedAt)
                          : (campaignCopy?.lastExportEmpty ?? "No exports")}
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
                          onValueChange={(value) => {
                            setPendingStatusCampaignId(campaign.id);
                            setPendingStatusValue(value);
                            const formData = new FormData();
                            formData.append("intent", "update-campaign-status");
                            formData.append("campaignId", campaign.id);
                            formData.append("status", value);
                            statusFetcher.submit(formData, {
                              method: "post",
                              action: ADMIN_API_ROUTE,
                            });
                          }}
                        >
                          <SelectTrigger
                            aria-label={
                              campaignCopy?.statusSelectLabel ??
                              "Select campaign status"
                            }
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
                          disabled={payoutPending || pendingRewards === 0}
                          onClick={() => {
                            setPendingPayoutCampaignId(campaign.id);
                            const formData = new FormData();
                            formData.append("intent", "queue-payout");
                            formData.append("campaignId", campaign.id);
                            payoutFetcher.submit(formData, {
                              method: "post",
                              action: ADMIN_API_ROUTE,
                            });
                          }}
                        >
                          {payoutPending
                            ? (campaignCopy?.queuePayouts?.pending ??
                              "Queuing…")
                            : (campaignCopy?.queuePayouts?.idle ??
                              "Queue payouts")}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>
              {recentConsentsCopy?.title ?? "Recent consents"}
            </CardTitle>
            <CardDescription>
              {recentConsentsCopy?.description ??
                "Review patient approvals and trigger manual exports."}
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    {recentConsentsCopy?.headers?.patient ?? "Patient"}
                  </TableHead>
                  <TableHead>
                    {recentConsentsCopy?.headers?.campaign ?? "Campaign"}
                  </TableHead>
                  <TableHead>
                    {recentConsentsCopy?.headers?.status ?? "Status"}
                  </TableHead>
                  <TableHead>
                    {recentConsentsCopy?.headers?.updated ?? "Updated"}
                  </TableHead>
                  <TableHead className="text-right">
                    {recentConsentsCopy?.headers?.export ?? "Export"}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dashboard.recentConsents.map((consent) => {
                  const statusLabel = consent.consentGiven
                    ? (recentConsentsCopy?.statusActive ?? "Active")
                    : (recentConsentsCopy?.statusRevoked ?? "Revoked");
                  const exportKey = `${consent.campaignId}:${consent.patientId}`;
                  const exportPending =
                    pendingExportKey === exportKey &&
                    exportFetcher.state !== "idle";
                  return (
                    <TableRow key={consent.id}>
                      <TableCell>
                        <div className="font-medium">
                          {consent.patientName ??
                            recentConsentsCopy?.patientUnknown ??
                            "Unknown"}
                        </div>
                        <div className="text-muted-foreground text-sm">
                          {consent.patientEmail ??
                            recentConsentsCopy?.emailUnknown ??
                            "No email"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">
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
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={!consent.consentGiven || exportPending}
                          onClick={() => {
                            setPendingExportKey(exportKey);
                            const formData = new FormData();
                            formData.append("intent", "request-export");
                            formData.append("campaignId", consent.campaignId);
                            formData.append("patientId", consent.patientId);
                            formData.append("includeDocuments", "true");
                            formData.append("includeBiomarkers", "true");
                            formData.append("includeTimeline", "true");
                            exportFetcher.submit(formData, {
                              method: "post",
                              action: ADMIN_API_ROUTE,
                            });
                          }}
                        >
                          {exportPending
                            ? (recentConsentsCopy?.exportButtons?.pending ??
                              "Requesting…")
                            : (recentConsentsCopy?.exportButtons?.idle ??
                              "Request export")}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle>{auditCopy?.title ?? "Audit activity"}</CardTitle>
              <CardDescription>
                {auditCopy?.description ?? "Latest recorded marketplace events"}
              </CardDescription>
            </div>
            <Badge variant="outline" className="flex items-center gap-1">
              <ActivityIcon className="size-3" />
              {auditCopy?.realtime ?? "Real-time"}
            </Badge>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4">
              {dashboard.auditEntries.length === 0 && (
                <li className="text-muted-foreground text-sm">
                  {auditCopy?.empty ?? "No audit entries yet."}
                </li>
              )}
              {dashboard.auditEntries.map((entry) => (
                <li key={entry.id} className="border-border border-l pl-3">
                  <p className="font-medium text-sm">{entry.description}</p>
                  <p className="text-muted-foreground text-xs">
                    {formatRelative(entry.createdAt)} ·{" "}
                    {entry.actorName ?? auditCopy?.actorSystem ?? "System"}
                  </p>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter>
            <Button asChild variant="link" className="p-0 text-sm">
              <Link to="/admin/audit-log">
                {auditCopy?.viewFullLog ?? "View full audit log"}
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{exportJobsCopy?.title ?? "Export jobs"}</CardTitle>
            <CardDescription>
              {exportJobsCopy?.description ??
                "Queued and processing campaign exports"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {dashboard.exportJobs.length === 0 && (
              <p className="text-muted-foreground text-sm">
                {exportJobsCopy?.empty ?? "No export jobs found."}
              </p>
            )}
            {dashboard.exportJobs.map((job) => (
              <div key={job.id} className="rounded-lg border p-3 text-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{job.campaignTitle}</p>
                    <p className="text-muted-foreground text-xs">
                      {(
                        exportJobsCopy?.requestedByTemplate ??
                        "Requested by {name}"
                      ).replace(
                        "{name}",
                        job.requestedBy.name ??
                          exportJobsCopy?.notAvailable ??
                          "—",
                      )}
                    </p>
                  </div>
                  <Badge variant="outline" className="capitalize">
                    {job.status}
                  </Badge>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-muted-foreground text-xs">
                  <div>
                    <dt>{exportJobsCopy?.created ?? "Created"}</dt>
                    <dd>{formatRelative(job.createdAt)}</dd>
                  </div>
                  <div>
                    <dt>{exportJobsCopy?.completed ?? "Completed"}</dt>
                    <dd>
                      {job.completedAt
                        ? formatRelative(job.completedAt)
                        : (exportJobsCopy?.notAvailable ?? "—")}
                    </dd>
                  </div>
                </dl>
                {job.errorMessage && (
                  <p className="mt-2 text-destructive text-xs">
                    {job.errorMessage}
                  </p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{paymentCopy?.title ?? "Payment batches"}</CardTitle>
            <CardDescription>
              {paymentCopy?.description ?? "Recent payout submissions"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {dashboard.paymentBatches.length === 0 && (
              <p className="text-muted-foreground text-sm">
                {paymentCopy?.empty ?? "No payment batches have been created."}
              </p>
            )}
            {dashboard.paymentBatches.map((batch) => (
              <div key={batch.id} className="rounded-lg border p-3 text-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">
                      {(
                        paymentCopy?.batchLabelTemplate ?? "Batch {id}"
                      ).replace("{id}", batch.id.slice(0, 8))}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {batch.processor} ·{" "}
                      {(
                        paymentCopy?.itemCountTemplate ?? "{count} items"
                      ).replace("{count}", String(batch.itemCount))}
                    </p>
                  </div>
                  <Badge
                    variant={
                      batch.status === "failed" ? "destructive" : "outline"
                    }
                    className="capitalize"
                  >
                    {batch.status}
                  </Badge>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-muted-foreground text-xs">
                  <div>
                    <dt>{paymentCopy?.submitted ?? "Submitted"}</dt>
                    <dd>{formatRelative(batch.submittedAt)}</dd>
                  </div>
                  <div>
                    <dt>{paymentCopy?.notes ?? "Notes"}</dt>
                    <dd>{batch.notes ?? paymentCopy?.noNotes ?? "—"}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function MetricCard({
  title,
  helper,
  value,
  icon: Icon,
  locale = "en-US",
}: {
  title: string;
  helper: string;
  value: number;
  icon: ComponentType<{ className?: string }>;
  locale?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="font-medium text-sm">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="font-bold text-2xl">{value.toLocaleString(locale)}</div>
        <p className="text-muted-foreground text-xs">{helper}</p>
      </CardContent>
    </Card>
  );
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
    <Badge variant={variant} className="w-fit text-xs">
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

function formatRelative(value: string | null) {
  if (!value) return "—";
  try {
    return formatDistanceToNow(new Date(value), { addSuffix: true });
  } catch {
    return value;
  }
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
