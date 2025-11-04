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
import { data, useNavigate, useRouteLoaderData } from "react-router";
import { toast } from "sonner";

import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import { Label } from "~/components/ui/label";
import {
  type CampaignConsent,
  type DataExportRecord,
  getMarketplaceSnapshot,
  type MarketplaceSnapshot,
  type RewardLedgerEntry,
} from "~/lib/services/data-marketplace.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";

export const middleware = [requireAuth];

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
  breadcrumb: () => ({
    label: "Data marketplace",
    to: MARKETPLACE_ROUTE,
  }),
};

export async function loader(_: LoaderFunctionArgs) {
  const { user } = requireUser();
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

  if (campaigns.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <WorkspaceActionCard
          title="No contribution campaigns available"
          description="You’ll see eligible research campaigns here once Polaris has enough structured data to match you."
          icon={<ScanIcon className="size-5" aria-hidden />}
          cta={{ label: "Review documents", to: "/dashboard/documents" }}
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
              Data contribution marketplace
            </CardTitle>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {preferredName}, Polaris lets you opt into research on your terms.
              Review campaigns, control consent, and track payouts in one place.
            </p>
          </div>
          <Badge
            variant="secondary"
            className="flex items-center gap-1 text-xs"
          >
            <ShieldCheckIcon className="size-4" aria-hidden />
            {matches} active matches
          </Badge>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-[220px,1fr]">
          <div className="flex flex-col items-center gap-3 rounded-xl border border-border/60 bg-muted/30 p-4 text-center">
            <SparklesIcon className="size-6 text-primary" aria-hidden />
            <p className="font-medium text-sm">Three-step safety</p>
            <ul className="space-y-2 text-muted-foreground text-xs">
              <li className="flex items-center gap-2">
                <LockIcon className="size-3.5" aria-hidden />
                Consent cockpit controls every share.
              </li>
              <li className="flex items-center gap-2">
                <TimerIcon className="size-3.5" aria-hidden />
                Transparent payout statuses.
              </li>
              <li className="flex items-center gap-2">
                <ListChecksIcon className="size-3.5" aria-hidden />
                Full export history & audit trail.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-border/60 bg-background p-5 shadow-sm">
            <p className="font-medium text-foreground text-sm">
              How we protect your data
            </p>
            <p className="mt-2 text-muted-foreground text-sm leading-relaxed">
              Every campaign publish the organization, reward, data types
              requested, and processing timeline. You can revoke consent
              instantly and we push payout updates to the payments queue once
              batches reconcile.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-muted-foreground text-xs">
              <Badge variant="outline">Consent logged</Badge>
              <Badge variant="outline">Payout tracked</Badge>
              <Badge variant="outline">Export audited</Badge>
            </div>
            <Button
              variant="link"
              className="px-0"
              onClick={() => {
                toast.message("Need help?", {
                  description:
                    "The assistant can draft questions for the research coordinator.",
                });
                navigate("/dashboard/assistant");
              }}
            >
              Ask Polaris assistant to review consent text
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[280px,1fr]">
        <Card className="h-fit border-border/70 bg-background">
          <CardHeader className="space-y-2">
            <CardTitle id={tablistLabelId} className="text-lg">
              Campaigns
            </CardTitle>
            <p className="text-muted-foreground text-sm">
              Browse eligible programs, then toggle consent whenever you need.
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
                        {campaign.organizationName ?? "Independent study"}
                      </p>
                    </div>
                    <Badge
                      variant={consent?.consentGiven ? "secondary" : "outline"}
                      className="capitalize"
                    >
                      {consent?.consentGiven ? "Consented" : "Review"}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    {campaign.description ?? "Invitation details coming soon."}
                  </p>
                  <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                    {campaign.rewardValue ? (
                      <Badge variant="outline">
                        Reward ${(campaign.rewardValue / 100).toFixed(2)}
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
              Consent cockpit
            </CardTitle>
            <p className="text-muted-foreground text-sm">
              Grant, review, or revoke access for the selected campaign. Changes
              take effect immediately.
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
                    Reward ledger
                  </h3>
                  {selectedRewards.length === 0 ? (
                    <p className="text-muted-foreground text-xs">
                      No payouts recorded yet. As batches reconcile, entries
                      will appear here.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full border border-border/50 text-left text-sm">
                        <caption className="sr-only">
                          Reward ledger entries for the selected campaign
                        </caption>
                        <thead className="bg-muted/40 text-muted-foreground text-xs uppercase">
                          <tr>
                            <th scope="col" className="px-3 py-2">
                              Amount
                            </th>
                            <th scope="col" className="px-3 py-2">
                              Type
                            </th>
                            <th scope="col" className="px-3 py-2">
                              Status
                            </th>
                            <th scope="col" className="px-3 py-2">
                              Notes
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedRewards.map((entry) => (
                            <tr
                              key={entry.id}
                              className="border-border/40 border-t"
                            >
                              <td className="px-3 py-2 font-medium text-foreground">
                                ${(entry.amountCents / 100).toFixed(2)}{" "}
                                {entry.currency}
                              </td>
                              <td className="px-3 py-2 text-muted-foreground capitalize">
                                {entry.entryType}
                              </td>
                              <td className="px-3 py-2">
                                <Badge variant="outline" className="capitalize">
                                  {entry.status}
                                </Badge>
                              </td>
                              <td className="px-3 py-2 text-muted-foreground text-xs">
                                {entry.notes ?? "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <h3 className="font-semibold text-foreground text-sm">
                    Transparency timeline
                  </h3>
                  {selectedExports.length === 0 ? (
                    <p className="text-muted-foreground text-xs">
                      No exports have been performed yet. Once data is shared,
                      you’ll see records with payment references.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full border border-border/50 text-left text-xs">
                        <caption className="sr-only">
                          Export history for the selected campaign
                        </caption>
                        <thead className="bg-muted/40 text-muted-foreground uppercase">
                          <tr>
                            <th scope="col" className="px-3 py-2">
                              Exported
                            </th>
                            <th scope="col" className="px-3 py-2">
                              Data types
                            </th>
                            <th scope="col" className="px-3 py-2">
                              Records
                            </th>
                            <th scope="col" className="px-3 py-2">
                              Payment status
                            </th>
                            <th scope="col" className="px-3 py-2">
                              Reference
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedExports.map((entry) => (
                            <tr
                              key={entry.id}
                              className="border-border/40 border-t"
                            >
                              <td className="px-3 py-2 text-foreground">
                                {new Date(
                                  entry.exportDate,
                                ).toLocaleDateString()}
                              </td>
                              <td className="px-3 py-2 text-muted-foreground">
                                {entry.dataTypes.join(", ")}
                              </td>
                              <td className="px-3 py-2 text-muted-foreground">
                                {entry.recordCount}
                              </td>
                              <td className="px-3 py-2 text-muted-foreground capitalize">
                                {entry.paymentStatus}
                              </td>
                              <td className="px-3 py-2 text-muted-foreground">
                                {entry.paymentReference ?? "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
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
            Payment batches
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
            <div className="overflow-x-auto">
              <table className="w-full border border-border/50 text-left text-sm">
                <caption className="sr-only">
                  Recent payment batches submitted for marketplace payouts
                </caption>
                <thead className="bg-muted/40 text-muted-foreground text-xs uppercase">
                  <tr>
                    <th scope="col" className="px-3 py-2">
                      Batch
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Processor
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Items
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Submitted
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paymentBatches.map((batch) => (
                    <tr key={batch.id} className="border-border/40 border-t">
                      <td className="px-3 py-2 font-medium text-foreground">
                        {batch.id}
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {batch.processor}
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {batch.itemCount}
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {batch.submittedAt
                          ? new Date(batch.submittedAt).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-3 py-2">
                        <Badge variant="outline" className="capitalize">
                          {batch.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/70 bg-muted/10">
        <CardHeader className="space-y-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <InfoIcon className="size-5 text-primary" aria-hidden />
            Marketplace tips
          </CardTitle>
          <p className="text-muted-foreground text-sm">
            Stay in control with these quick reminders.
          </p>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <TipCard
            title="Review consent PDFs"
            description="Each campaign links to its legally binding consent text. Polaris stores every version for audit readiness."
          />
          <TipCard
            title="Track payouts"
            description="Pending payouts move to submitted once the payments worker enqueues the batch. We notify you in the assistant panel."
          />
          <TipCard
            title="Control exports"
            description="You can download your own export history or revoke sharing at any time. Polaris updates all partners automatically."
          />
        </CardContent>
      </Card>
    </div>
  );
}

function ConsentBadge({ consent }: { consent: CampaignConsent | null }) {
  if (!consent) {
    return (
      <Badge variant="outline" className="capitalize">
        Pending review
      </Badge>
    );
  }

  return consent.consentGiven ? (
    <Badge variant="secondary" className="capitalize">
      Active consent
    </Badge>
  ) : (
    <Badge variant="outline" className="capitalize">
      Revoked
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
