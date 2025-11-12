import {
  ArrowDownToLineIcon,
  CoinsIcon,
  FileCheckIcon,
  InfoIcon,
  ListChecksIcon,
  LockIcon,
  ScanIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TimerIcon,
} from "lucide-react";
import { useId, useMemo, useState } from "react";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { data, redirect, useNavigate, useRouteLoaderData } from "react-router";
import { toast } from "sonner";
import { useTranslations } from "~/lib/i18n/context";
import type { TranslationDictionary } from "~/lib/i18n/dictionaries";

function useMarketplaceTranslations(): NonNullable<
  TranslationDictionary["dashboard"]["marketplace"]
> {
  const translations = useTranslations().dashboard.marketplace;
  if (!translations) {
    throw new Error("Missing dashboard.marketplace translations");
  }
  return translations;
}

import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import {
  CardField,
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
  ResponsiveCard,
} from "~/components/ui/data-table";
import { Label } from "~/components/ui/label";
import type { StatusBadgeProps } from "~/components/ui/status-badge";
import { StatusBadge } from "~/components/ui/status-badge";
import { isPatientRole } from "~/lib/constants/roles";
import {
  type CampaignConsent,
  type DataExportRecord,
  getMarketplaceSnapshot,
  type MarketplaceSnapshot,
  type RewardLedgerEntry,
} from "~/lib/services/data-marketplace.server";
import { requireUser } from "~/middlewares/auth-guard";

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

const LAYOUT_ROUTE_ID = "routes/dashboard/layout";
const MARKETPLACE_ROUTE = "/dashboard/data-marketplace" as const;

export const meta: MetaFunction = () => [
  { title: "Data contribution marketplace" },
];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.marketplace.breadcrumb"),
    to: MARKETPLACE_ROUTE,
  }),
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
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const snapshot = await getMarketplaceSnapshot(user.id);

  return data<LoaderData>({
    ...snapshot,
    patient: {
      name: user.name ?? null,
    },
  });
}

export default function DataMarketplaceRoute({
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
  const layoutData =
    useRouteLoaderData<DashboardLayoutLoaderData>(LAYOUT_ROUTE_ID) ?? null;
  const preferredName =
    layoutData?.profile?.preferredName ?? patient.name ?? "there";
  const navigate = useNavigate();
  const tablistLabelId = useId();
  const consentPanelId = useId();
  const paymentPanelId = useId();
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(
    campaigns.at(0)?.id ?? null,
  );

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
  // Explicit typing to ensure marketplace keys are strongly typed even when optional in dictionary
  const t = useMarketplaceTranslations();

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
    <div className="flex flex-col gap-6">
      <Card className="border-primary/40 bg-primary/5">
        <CardHeader className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <CardTitle className="flex items-center gap-2 text-xl">
              <CoinsIcon className="size-5 text-primary" aria-hidden />
              {t.pageTitle}
            </CardTitle>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {t.pageDescriptionTemplate.replace("{name}", preferredName)}
            </p>
          </div>
          <Badge
            variant="secondary"
            className="flex items-center gap-1 text-xs"
          >
            <ShieldCheckIcon className="size-4" aria-hidden />
            {t.header.matches.replace("{count}", String(matches))}
          </Badge>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-[220px,1fr]">
          <div className="flex flex-col items-center gap-3 rounded-xl border border-border/60 bg-muted/30 p-4 text-center">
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

          <div className="rounded-xl border border-border/60 bg-background p-5 shadow-sm">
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

      <div className="grid gap-6 xl:grid-cols-[280px,1fr]">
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
            {campaigns.map((campaign) => {
              const consent = consentMap.get(campaign.id) ?? null;
              const isSelected = selectedCampaignId === campaign.id;
              return (
                <button
                  key={campaign.id}
                  type="button"
                  id={campaign.id}
                  onClick={() => setSelectedCampaignId(campaign.id)}
                  className={`flex flex-col gap-2 rounded-xl border p-4 text-left transition hover:border-primary/50 ${isSelected ? "border-primary bg-primary/5" : "border-border/60 bg-muted/20"}`}
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={activeConsentPanelId}
                  aria-describedby={`${campaign.id}-summary`}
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
                      variant={consent?.consentGiven ? "secondary" : "outline"}
                      className="capitalize"
                    >
                      {consent?.consentGiven
                        ? t.campaigns.badge.consented
                        : t.campaigns.badge.review}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    {campaign.description ?? "Invitation details coming soon."}
                  </p>
                  <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                    {campaign.rewardValue ? (
                      <Badge variant="outline">
                        {t.campaigns.rewardLabel.replace(
                          "{amount}",
                          (campaign.rewardValue / 100).toFixed(2),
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
                          "Independent study"}
                      </p>
                    </div>
                    <ConsentBadge consent={selectedConsent} />
                  </div>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {selectedCampaign.description ?? "No description provided."}
                  </p>
                </div>

                <div className="space-y-3">
                  <Label className="flex items-center gap-2 font-medium text-sm">
                    <Checkbox
                      checked={selectedConsent?.consentGiven ?? false}
                      onCheckedChange={(checked) => {
                        const allowed = Boolean(checked);
                        toast.success(
                          allowed ? "Consent granted" : "Consent revoked",
                          {
                            description: allowed
                              ? "You can update this setting anytime."
                              : "We will stop sharing data and notify the research partner.",
                          },
                        );
                      }}
                    />
                    Allow Polaris to share anonymised data for this campaign.
                  </Label>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    You can revoke consent instantly. Revoking stops future
                    exports and cancels pending payouts.
                  </p>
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
                      <div className="space-y-3 sm:hidden">
                        {selectedRewards.map((entry) => (
                          <ResponsiveCard key={entry.id}>
                            <CardField
                              label="Amount"
                              value={
                                <span className="font-semibold text-foreground">
                                  ${(entry.amountCents / 100).toFixed(2)}{" "}
                                  {entry.currency}
                                </span>
                              }
                            />
                            <CardField
                              label="Type"
                              value={
                                <span className="capitalize">
                                  {entry.entryType}
                                </span>
                              }
                            />
                            <CardField
                              label="Status"
                              value={
                                <StatusBadge
                                  status={resolveStatusBadge(entry.status)}
                                >
                                  {entry.status}
                                </StatusBadge>
                              }
                            />
                            <CardField
                              label="Notes"
                              value={entry.notes ?? "—"}
                            />
                          </ResponsiveCard>
                        ))}
                      </div>
                      {/* Desktop: Table layout */}
                      <DataTable className="hidden sm:block">
                        <caption className="sr-only">
                          Reward ledger entries for the selected campaign
                        </caption>
                        <DataTableHeader>
                          <DataTableRow>
                            <DataTableHead>
                              {t.consent.rewardLedger.table.amount}
                            </DataTableHead>
                            <DataTableHead>
                              {t.consent.rewardLedger.table.type}
                            </DataTableHead>
                            <DataTableHead>
                              {t.consent.rewardLedger.table.status}
                            </DataTableHead>
                            <DataTableHead>
                              {t.consent.rewardLedger.table.notes}
                            </DataTableHead>
                          </DataTableRow>
                        </DataTableHeader>
                        <DataTableBody>
                          {selectedRewards.map((entry) => (
                            <DataTableRow key={entry.id}>
                              <DataTableCell className="font-medium text-foreground">
                                ${(entry.amountCents / 100).toFixed(2)}{" "}
                                {entry.currency}
                              </DataTableCell>
                              <DataTableCell className="capitalize">
                                {entry.entryType}
                              </DataTableCell>
                              <DataTableCell>
                                <StatusBadge
                                  status={resolveStatusBadge(entry.status)}
                                >
                                  {entry.status}
                                </StatusBadge>
                              </DataTableCell>
                              <DataTableCell className="text-xs">
                                {entry.notes ?? "—"}
                              </DataTableCell>
                            </DataTableRow>
                          ))}
                        </DataTableBody>
                      </DataTable>
                    </>
                  )}
                </div>

                <div className="space-y-3">
                  <h3 className="font-semibold text-foreground text-sm">
                    {t.consent.exports.title}
                  </h3>
                  {selectedExports.length === 0 ? (
                    <p className="text-muted-foreground text-xs">
                      {t.consent.exports.empty}
                    </p>
                  ) : (
                    <>
                      {/* Mobile: Card layout */}
                      <div className="space-y-3 sm:hidden">
                        {selectedExports.map((entry) => (
                          <ResponsiveCard key={entry.id}>
                            <CardField
                              label="Exported"
                              value={new Date(
                                entry.exportDate,
                              ).toLocaleDateString()}
                            />
                            <CardField
                              label="Data types"
                              value={entry.dataTypes.join(", ")}
                            />
                            <CardField
                              label="Records"
                              value={entry.recordCount.toString()}
                            />
                            <CardField
                              label="Payment status"
                              value={
                                <span className="capitalize">
                                  {entry.paymentStatus}
                                </span>
                              }
                            />
                            <CardField
                              label="Reference"
                              value={entry.paymentReference ?? "—"}
                            />
                          </ResponsiveCard>
                        ))}
                      </div>
                      {/* Desktop: Table layout */}
                      <DataTable className="hidden sm:block">
                        <caption className="sr-only">
                          Export history for the selected campaign
                        </caption>
                        <DataTableHeader>
                          <DataTableRow>
                            <DataTableHead>Exported</DataTableHead>
                            <DataTableHead>Data types</DataTableHead>
                            <DataTableHead>Records</DataTableHead>
                            <DataTableHead>Payment status</DataTableHead>
                            <DataTableHead>Reference</DataTableHead>
                          </DataTableRow>
                        </DataTableHeader>
                        <DataTableBody>
                          {selectedExports.map((entry) => (
                            <DataTableRow key={entry.id}>
                              <DataTableCell>
                                {new Date(
                                  entry.exportDate,
                                ).toLocaleDateString()}
                              </DataTableCell>
                              <DataTableCell>
                                {entry.dataTypes.join(", ")}
                              </DataTableCell>
                              <DataTableCell>{entry.recordCount}</DataTableCell>
                              <DataTableCell className="capitalize">
                                {entry.paymentStatus}
                              </DataTableCell>
                              <DataTableCell>
                                {entry.paymentReference ?? "—"}
                              </DataTableCell>
                            </DataTableRow>
                          ))}
                        </DataTableBody>
                      </DataTable>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">
                Select a campaign to manage consent and review payouts.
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
            <ArrowDownToLineIcon className="size-5 text-primary" aria-hidden />
            {t.consent.batches.title}
          </CardTitle>
          <p className="text-muted-foreground text-sm">
            Payments flow through the Polaris payments queue. You can review the
            latest batches below.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {paymentBatches.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No payment batches have been created yet.
            </p>
          ) : (
            <>
              {/* Mobile: Card layout */}
              <div className="space-y-3 sm:hidden">
                {paymentBatches.map((batch) => (
                  <ResponsiveCard key={batch.id}>
                    <CardField
                      label="Batch"
                      value={
                        <span className="font-semibold text-foreground">
                          {batch.id}
                        </span>
                      }
                    />
                    <CardField label="Processor" value={batch.processor} />
                    <CardField label="Items" value={batch.itemCount} />
                    <CardField
                      label="Submitted"
                      value={
                        batch.submittedAt
                          ? new Date(batch.submittedAt).toLocaleDateString()
                          : "—"
                      }
                    />
                    <CardField
                      label="Status"
                      value={
                        <StatusBadge status={resolveStatusBadge(batch.status)}>
                          {batch.status}
                        </StatusBadge>
                      }
                    />
                  </ResponsiveCard>
                ))}
              </div>
              {/* Desktop: Table layout */}
              <DataTable className="hidden sm:block">
                <caption className="sr-only">
                  {t.consent.batches.caption}
                </caption>
                <DataTableHeader>
                  <DataTableRow>
                    <DataTableHead>
                      {t.consent.batches.table.batch}
                    </DataTableHead>
                    <DataTableHead>
                      {t.consent.batches.table.processor}
                    </DataTableHead>
                    <DataTableHead>
                      {t.consent.batches.table.items}
                    </DataTableHead>
                    <DataTableHead>
                      {t.consent.batches.table.submitted}
                    </DataTableHead>
                    <DataTableHead>
                      {t.consent.batches.table.status}
                    </DataTableHead>
                  </DataTableRow>
                </DataTableHeader>
                <DataTableBody>
                  {paymentBatches.map((batch) => (
                    <DataTableRow key={batch.id}>
                      <DataTableCell className="font-medium text-foreground">
                        {batch.id}
                      </DataTableCell>
                      <DataTableCell>{batch.processor}</DataTableCell>
                      <DataTableCell>{batch.itemCount}</DataTableCell>
                      <DataTableCell>
                        {batch.submittedAt
                          ? new Date(batch.submittedAt).toLocaleDateString()
                          : "—"}
                      </DataTableCell>
                      <DataTableCell>
                        <StatusBadge status={resolveStatusBadge(batch.status)}>
                          {batch.status}
                        </StatusBadge>
                      </DataTableCell>
                    </DataTableRow>
                  ))}
                </DataTableBody>
              </DataTable>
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
          <p className="text-muted-foreground text-sm">{t.tips.description}</p>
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
  );
}

function ConsentBadge({ consent }: { consent: CampaignConsent | null }) {
  const t = useMarketplaceTranslations();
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
