import { formatDistanceToNow } from "date-fns";
import { CopyIcon, DownloadIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, useFetcher, useLoaderData, useRevalidator } from "react-router";
import { toast } from "sonner";

import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
} from "~/components/ui/data-table";
import {
  StatusBadge,
  type StatusBadgeProps,
} from "~/components/ui/status-badge";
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
  getMarketplaceSnapshot,
} from "~/lib/services/data-marketplace.server";
import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";
import { usePatientWorkspaceContext } from "./_layout";

type LoaderData = Awaited<ReturnType<typeof getMarketplaceSnapshot>>;

type ExportActionResponse =
  | {
      status: "success";
      jobId: string;
      recordCount?: number;
      sections?: string[];
    }
  | {
      status: "error";
      message: string;
    };

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response("Patient ID is required", { status: 400 });
  }

  await requireSupportWorkspaceUser(request, patientId);
  const snapshot = await getMarketplaceSnapshot(patientId);
  return data<LoaderData>(snapshot);
}

export async function action({ request, params, context }: ActionFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response("Patient ID is required", { status: 400 });
  }

  const user = await requireSupportWorkspaceUser(request, patientId);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent !== "request-export") {
    return data<ExportActionResponse>(
      { status: "error", message: "Unsupported action." },
      { status: 400 },
    );
  }

  const campaignId = formData.get("campaignId");
  if (typeof campaignId !== "string" || campaignId.length === 0) {
    return data<ExportActionResponse>(
      { status: "error", message: "Missing campaign identifier." },
      { status: 400 },
    );
  }

  const includeDocuments = parseBoolean(formData.get("includeDocuments"), true);
  const includeBiomarkers = parseBoolean(
    formData.get("includeBiomarkers"),
    true,
  );
  const includeTimeline = parseBoolean(formData.get("includeTimeline"), true);

  try {
    const queueEnv = (context.cloudflare?.env ?? {}) as CampaignExportQueueEnv;
    const result = await scheduleCampaignExport(queueEnv, {
      patientId,
      campaignId,
      requestedBy: user.id,
      includeDocuments,
      includeBiomarkers,
      includeTimeline,
    });

    await createAuditEntry({
      actorId: user.id,
      patientId,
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

    return data<ExportActionResponse>({
      status: "success",
      jobId: result.jobId,
    });
  } catch (error) {
    if (error instanceof CampaignExportScheduleError) {
      return data<ExportActionResponse>(
        { status: "error", message: error.message },
        { status: error.statusCode },
      );
    }

    console.error("Support marketplace export error", error);
    return data<ExportActionResponse>(
      {
        status: "error",
        message:
          "We couldn't start that export. Please try again or escalate to engineering.",
      },
      { status: 500 },
    );
  }
}

export default function SupportMarketplaceRoute() {
  const snapshot = useLoaderData<typeof loader>();
  const { patient } = usePatientWorkspaceContext();
  const exportFetcher = useFetcher<ExportActionResponse>();
  const revalidator = useRevalidator();
  const [copiedReferenceId, setCopiedReferenceId] = useState<string | null>(
    null,
  );

  const consentByCampaign = useMemo(() => {
    return new Map<string, CampaignConsent>(
      snapshot.consents.map((consent) => [consent.campaignId, consent]),
    );
  }, [snapshot.consents]);
  const campaignMap = useMemo(
    () =>
      new Map<string, DataCampaign>(
        snapshot.campaigns.map((campaign) => [campaign.id, campaign]),
      ),
    [snapshot.campaigns],
  );

  const exportPendingId =
    typeof exportFetcher.formData?.get("campaignId") === "string"
      ? (exportFetcher.formData.get("campaignId") as string)
      : null;

  useEffect(() => {
    if (exportFetcher.state !== "idle" || !exportFetcher.data) return;
    if (exportFetcher.data.status === "success") {
      toast.success("Export created", {
        description: exportFetcher.data.recordCount
          ? `Queued ${exportFetcher.data.recordCount} records for delivery.`
          : "Export job queued. Monitor below for completion.",
      });
      revalidator.revalidate();
    } else {
      toast.error("Failed to export data", {
        description: exportFetcher.data.message,
      });
    }
  }, [exportFetcher.data, exportFetcher.state, revalidator]);

  const handleExport = (campaignId: string) => {
    const form = new FormData();
    form.append("intent", "request-export");
    form.append("campaignId", campaignId);
    exportFetcher.submit(form, { method: "post" });
  };

  const getDownloadState = useCallback(
    (entry: LoaderData["exports"][number]) => {
      const expiresAt = entry.urlExpiresAt
        ? new Date(entry.urlExpiresAt)
        : null;
      const expired = expiresAt ? expiresAt.getTime() <= Date.now() : false;
      return {
        expiresAt,
        expired,
        canDownload: Boolean(entry.downloadUrl) && !expired,
      } as const;
    },
    [],
  );

  const handleCopyReference = useCallback(
    async (entryId: string, value?: string | null) => {
      if (!value) return;
      try {
        if (
          typeof navigator === "undefined" ||
          !navigator.clipboard?.writeText
        ) {
          throw new Error("Clipboard API unavailable");
        }
        await navigator.clipboard.writeText(value);
        setCopiedReferenceId(entryId);
        toast.success("Reference copied");
        setTimeout(() => setCopiedReferenceId(null), 2000);
      } catch (error) {
        console.error("Support copy payout reference failed", error);
        toast.error("Unable to copy reference");
      }
    },
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      <Card className="border-border/70 bg-background">
        <CardHeader className="space-y-1">
          <CardTitle className="font-semibold text-xl">
            Data contribution oversight
          </CardTitle>
          <CardDescription>
            Review campaign invitations, consent status, and export history for{" "}
            {patient.name}.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <SnapshotStat
            label="Eligible campaigns"
            value={snapshot.matches.length}
            hint="Based on cohort filters"
          />
          <SnapshotStat
            label="Active consents"
            value={snapshot.consents.filter((c) => c.consentGiven).length}
            hint="Pending or revoked consents excluded"
          />
          <SnapshotStat
            label="Exports recorded"
            value={snapshot.exports.length}
            hint="Includes queued and completed exports"
          />
        </CardContent>
      </Card>

      <Card className="border-border/70 bg-background">
        <CardHeader>
          <CardTitle>Cohort matches</CardTitle>
          <CardDescription>
            Polaris automation refreshes matches nightly. Use this list to guide
            caregiver conversations before initiating exports.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {snapshot.matches.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No cohort matches yet.
            </p>
          ) : (
            <DataTable>
              <DataTableHeader>
                <DataTableRow>
                  <DataTableHead>Campaign</DataTableHead>
                  <DataTableHead>Reason</DataTableHead>
                  <DataTableHead>Matched</DataTableHead>
                </DataTableRow>
              </DataTableHeader>
              <DataTableBody>
                {snapshot.matches.map((match) => (
                  <DataTableRow key={match.id}>
                    <DataTableCell className="font-medium text-foreground">
                      {resolveSupportCampaignName(
                        match.campaignId,
                        campaignMap,
                      )}
                    </DataTableCell>
                    <DataTableCell className="text-xs">
                      {match.matchReason ?? "Meets cohort filters"}
                    </DataTableCell>
                    <DataTableCell className="text-xs">
                      {new Date(match.matchedAt).toLocaleDateString()}
                    </DataTableCell>
                  </DataTableRow>
                ))}
              </DataTableBody>
            </DataTable>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/70 bg-background">
        <CardHeader>
          <CardTitle>Campaign invitations</CardTitle>
          <CardDescription>
            Toggle consent from the patient dashboard. Support can trigger
            refreshed exports below when consent is active.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {snapshot.campaigns.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No campaigns have been issued to this patient yet.
            </p>
          ) : (
            <DataTable>
              <DataTableHeader>
                <DataTableRow>
                  <DataTableHead>Campaign</DataTableHead>
                  <DataTableHead>Organization</DataTableHead>
                  <DataTableHead>Consent</DataTableHead>
                  <DataTableHead>Reward</DataTableHead>
                  <DataTableHead>Updated</DataTableHead>
                  <DataTableHead className="text-right">Actions</DataTableHead>
                </DataTableRow>
              </DataTableHeader>
              <DataTableBody>
                {snapshot.campaigns.map((campaign) => {
                  const consent = consentByCampaign.get(campaign.id);
                  const isPending =
                    exportPendingId === campaign.id &&
                    exportFetcher.state !== "idle";
                  return (
                    <DataTableRow key={campaign.id}>
                      <DataTableCell className="font-medium text-foreground">
                        {campaign.title}
                        <p className="text-muted-foreground text-xs">
                          {campaign.description ?? "Invitation in progress"}
                        </p>
                      </DataTableCell>
                      <DataTableCell>
                        {campaign.organizationName ?? "Independent"}
                      </DataTableCell>
                      <DataTableCell>
                        <ConsentBadge consent={consent ?? null} />
                      </DataTableCell>
                      <DataTableCell>
                        {campaign.rewardValue
                          ? `$${(campaign.rewardValue / 100).toFixed(2)}`
                          : "N/A"}
                      </DataTableCell>
                      <DataTableCell>
                        {formatDistanceToNow(new Date(campaign.createdAt), {
                          addSuffix: true,
                        })}
                      </DataTableCell>
                      <DataTableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!consent?.consentGiven || isPending}
                          onClick={() => handleExport(campaign.id)}
                        >
                          {isPending ? "Exporting…" : "Generate export"}
                        </Button>
                      </DataTableCell>
                    </DataTableRow>
                  );
                })}
              </DataTableBody>
            </DataTable>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/70 bg-background">
        <CardHeader>
          <CardTitle>Export log</CardTitle>
          <CardDescription>
            Track anonymized exports and payment states for each campaign.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {snapshot.exports.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No exports have been generated yet.
            </p>
          ) : (
            <DataTable>
              <DataTableHeader>
                <DataTableRow>
                  <DataTableHead>Campaign</DataTableHead>
                  <DataTableHead>Exported</DataTableHead>
                  <DataTableHead>Sections</DataTableHead>
                  <DataTableHead>Records</DataTableHead>
                  <DataTableHead>Payment</DataTableHead>
                  <DataTableHead>Reference</DataTableHead>
                  <DataTableHead>Download</DataTableHead>
                </DataTableRow>
              </DataTableHeader>
              <DataTableBody>
                {snapshot.exports.map((entry) => {
                  const campaign = snapshot.campaigns.find(
                    (c) => c.id === entry.campaignId,
                  );
                  const downloadState = getDownloadState(entry);
                  return (
                    <DataTableRow key={entry.id}>
                      <DataTableCell className="font-medium text-foreground">
                        {campaign?.title ?? entry.campaignId}
                      </DataTableCell>
                      <DataTableCell>
                        {new Date(entry.exportDate).toLocaleString()}
                      </DataTableCell>
                      <DataTableCell>
                        {entry.dataTypes.join(", ")}
                      </DataTableCell>
                      <DataTableCell>{entry.recordCount}</DataTableCell>
                      <DataTableCell>
                        <StatusBadge
                          status={resolveStatusBadge(entry.paymentStatus)}
                        >
                          {entry.paymentStatus}
                        </StatusBadge>
                      </DataTableCell>
                      <DataTableCell>
                        {entry.paymentReference ? (
                          <div className="flex items-center gap-2">
                            <span>{entry.paymentReference}</span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                handleCopyReference(
                                  entry.id,
                                  entry.paymentReference,
                                )
                              }
                              aria-label="Copy payout reference"
                            >
                              {copiedReferenceId === entry.id ? (
                                <Badge
                                  variant="secondary"
                                  className="text-[10px]"
                                >
                                  Copied
                                </Badge>
                              ) : (
                                <CopyIcon className="size-4" aria-hidden />
                              )}
                            </Button>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </DataTableCell>
                      <DataTableCell>
                        {downloadState.canDownload ? (
                          <div className="flex flex-col gap-1">
                            <Button
                              asChild
                              size="sm"
                              variant="ghost"
                              className="justify-start px-2"
                            >
                              <a
                                href={entry.downloadUrl ?? undefined}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <DownloadIcon
                                  className="mr-1 size-4"
                                  aria-hidden
                                />
                                Download
                              </a>
                            </Button>
                            {downloadState.expiresAt ? (
                              <span className="text-[11px] text-muted-foreground">
                                Expires{" "}
                                {downloadState.expiresAt.toLocaleString()}
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <div className="text-muted-foreground text-xs">
                            {downloadState.expired
                              ? "Link expired"
                              : "Not available"}
                          </div>
                        )}
                      </DataTableCell>
                    </DataTableRow>
                  );
                })}
              </DataTableBody>
            </DataTable>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SnapshotStat({
  label,
  value,
  hint,
}: {
  label: string;
  value: number;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
      <p className="text-muted-foreground text-xs uppercase">{label}</p>
      <p className="mt-2 font-semibold text-3xl text-foreground">{value}</p>
      {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
    </div>
  );
}

function ConsentBadge({ consent }: { consent: CampaignConsent | null }) {
  if (!consent) {
    return (
      <Badge variant="outline" className="capitalize">
        Pending
      </Badge>
    );
  }

  if (consent.consentGiven) {
    return (
      <Badge variant="secondary" className="capitalize">
        Active
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="capitalize">
      Revoked
    </Badge>
  );
}

function parseBoolean(value: FormDataEntryValue | null, defaultValue: boolean) {
  if (value == null) return defaultValue;
  const normalized = String(value).toLowerCase();
  if (["true", "1", "on", "yes"].includes(normalized)) {
    return true;
  }
  if (["false", "0", "off", "no"].includes(normalized)) {
    return false;
  }
  return defaultValue;
}

function resolveSupportCampaignName(
  campaignId: string,
  campaignMap: Map<string, DataCampaign>,
) {
  return campaignMap.get(campaignId)?.title ?? campaignId;
}

function resolveStatusBadge(status: string): StatusBadgeProps["status"] {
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
      return normalized as StatusBadgeProps["status"];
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
