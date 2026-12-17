import { and, eq, isNull } from "drizzle-orm";
import { CopyIcon, DownloadIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import {
  data,
  Link,
  useFetcher,
  useLoaderData,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";

import { PageHeader } from "~/components/layout/page-header";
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
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { db } from "~/lib/database/db.server";
import { patientConsents } from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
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
  getMarketplaceSnapshot,
} from "~/lib/services/data-marketplace.server";
import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";
import { ensureFeatureAccess } from "~/lib/services/support-workspace-features.server";
import { usePatientWorkspaceContext } from "./_layout";

const logger = /* @__PURE__ */ createLogger("research-contribution");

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
    const { language } = await resolveRequestLanguage(request);
    throw new Response(
      getMergedDictionary(language).supportWorkspace.messages.errors[
        "patient-id-required"
      ],
      { status: 400 },
    );
  }

  await requireSupportWorkspaceUser(request, patientId);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const snapshot = await getMarketplaceSnapshot(patientId, {
    campaignTitleFallback:
      uiCopy.dashboard.marketplace.cohortMatches.unknownCampaign,
  });
  return data<LoaderData>({
    ...snapshot,
    campaigns: snapshot.campaigns.map((campaign) => ({
      ...campaign,
      offerToken: null,
    })),
    consents: snapshot.consents.map((c) => ({ ...c, revokeReason: null })),
  });
}

export async function action({ request, params, context }: ActionFunctionArgs) {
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
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);

  const featureContext = await ensureFeatureAccess({
    request,
    patientId,
    feature: "data-marketplace",
    requireManage: true,
  });
  const user = featureContext.user;
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent !== "request-export") {
    return data<ExportActionResponse>(
      { status: "error", message: uiCopy.common.messages.invalidRequest },
      { status: 400 },
    );
  }

  const campaignId = formData.get("campaignId");
  if (typeof campaignId !== "string" || campaignId.length === 0) {
    return data<ExportActionResponse>(
      { status: "error", message: uiCopy.common.messages.invalidRequest },
      { status: 400 },
    );
  }

  const consent = await db.query.patientConsents.findFirst({
    where: and(
      eq(patientConsents.patientId, patientId),
      eq(patientConsents.campaignId, campaignId),
      eq(patientConsents.consentGiven, true),
      isNull(patientConsents.revokedAt),
    ),
  });
  if (!consent) {
    return data<ExportActionResponse>(
      { status: "error", message: uiCopy.common.messages.forbidden },
      { status: 403 },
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
    const result = await scheduleCampaignExport(
      queueEnv,
      {
        patientId,
        campaignId,
        requestedBy: user.id,
        includeDocuments,
        includeBiomarkers,
        includeTimeline,
      },
      {
        queueNotConfigured: uiCopy.errors.boundary.unexpectedDetail,
        releaseNotApproved:
          uiCopy.dashboard.marketplace.toasts.exports.releaseNotApproved,
        sectionRequired: uiCopy.common.messages.invalidRequest,
        startFailed: uiCopy.common.messages.pleaseTryAgain,
      },
    );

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

    logger.error(
      "Support R&D contribution export error",
      {
        patientId,
        campaignId,
        actorId: user.id,
      },
      error,
    );
    return data<ExportActionResponse>(
      {
        status: "error",
        message: uiCopy.errors.boundary.unexpectedDetail,
      },
      { status: 500 },
    );
  }
}

export default function SupportMarketplaceRoute() {
  const snapshot = useLoaderData<typeof loader>();
  const { patient } = usePatientWorkspaceContext();
  const translations = useTranslations();
  const t = translations.supportWorkspace.marketplace;
  const commonActions = translations.common.actions;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const exportFetcher = useFetcher<ExportActionResponse>();
  const revalidator = useRevalidator();
  const [copiedReferenceId, setCopiedReferenceId] = useState<string | null>(
    null,
  );
  const tableHeadClassName =
    "h-auto whitespace-normal px-4 py-3 text-start text-muted-foreground text-sm normal-case tracking-normal";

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
      toast.success(t.toasts.exportCreated, {
        description: exportFetcher.data.recordCount
          ? t.toasts.exportQueuedWithCount.replace(
              "{count}",
              String(exportFetcher.data.recordCount),
            )
          : t.toasts.exportQueued,
      });
      revalidator.revalidate();
    } else {
      toast.error(t.toasts.exportFailed, {
        description: exportFetcher.data.message || t.toasts.exportFailed,
      });
    }
  }, [exportFetcher.data, exportFetcher.state, revalidator, t.toasts]);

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
          throw new Error("clipboard_unavailable");
        }
        await navigator.clipboard.writeText(value);
        setCopiedReferenceId(entryId);
        toast.success(t.toasts.referenceCopied);
        setTimeout(() => setCopiedReferenceId(null), 2000);
      } catch (error) {
        logger.error("Support copy payout reference failed", undefined, error);
        toast.error(
          error instanceof Error && error.message === "clipboard_unavailable"
            ? t.toasts.clipboardUnavailable
            : t.toasts.referenceCopyFailed,
        );
      }
    },
    [t.toasts],
  );

  return (
    <div className="flex flex-col gap-6">
      <Card className="border-border/70 bg-background">
        <CardHeader>
          <PageHeader
            as="h2"
            size="md"
            title={t.overview.title}
            description={t.overview.descriptionTemplate.replace(
              "{name}",
              patient.name,
            )}
          />
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <SnapshotStat
            label={t.overview.stats.eligibleCampaigns}
            value={snapshot.matches.length}
            hint={t.overview.stats.eligibleHint}
          />
          <SnapshotStat
            label={t.overview.stats.activeConsents}
            value={snapshot.consents.filter((c) => c.consentGiven).length}
            hint={t.overview.stats.activeHint}
          />
          <SnapshotStat
            label={t.overview.stats.exportsRecorded}
            value={snapshot.exports.length}
            hint={t.overview.stats.exportsHint}
          />
        </CardContent>
      </Card>

      <Card className="border-border/70 bg-background">
        <CardHeader>
          <CardTitle>{t.matches.title}</CardTitle>
          <CardDescription>{t.matches.description}</CardDescription>
        </CardHeader>
        <CardContent>
          {snapshot.matches.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t.matches.empty}</p>
          ) : (
            <Table
              containerClassName="rounded-md border"
              className="border-collapse [&_td]:whitespace-normal [&_td]:px-4 [&_td]:py-3 [&_tr:hover]:bg-transparent"
            >
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className={tableHeadClassName}>
                    {t.matches.headers.campaign}
                  </TableHead>
                  <TableHead className={tableHeadClassName}>
                    {t.matches.headers.reason}
                  </TableHead>
                  <TableHead className={tableHeadClassName}>
                    {t.matches.headers.matched}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {snapshot.matches.map((match) => (
                  <TableRow key={match.id}>
                    <TableCell className="font-medium text-foreground">
                      {resolveSupportCampaignName(
                        match.campaignId,
                        campaignMap,
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      {match.matchReason ?? t.matches.reasonFallback}
                    </TableCell>
                    <TableCell className="text-xs">
                      {new Date(match.matchedAt).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/70 bg-background">
        <CardHeader>
          <CardTitle>{t.campaigns.title}</CardTitle>
          <CardDescription>{t.campaigns.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {snapshot.campaigns.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t.campaigns.empty}</p>
          ) : (
            <Table
              containerClassName="rounded-md border"
              className="border-collapse [&_td]:whitespace-normal [&_td]:px-4 [&_td]:py-3 [&_tr:hover]:bg-transparent"
            >
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className={tableHeadClassName}>
                    {t.campaigns.headers.campaign}
                  </TableHead>
                  <TableHead className={tableHeadClassName}>
                    {t.campaigns.headers.organization}
                  </TableHead>
                  <TableHead className={tableHeadClassName}>
                    {t.campaigns.headers.consent}
                  </TableHead>
                  <TableHead className={tableHeadClassName}>
                    {t.campaigns.headers.reward}
                  </TableHead>
                  <TableHead className={tableHeadClassName}>
                    {t.campaigns.headers.updated}
                  </TableHead>
                  <TableHead className={`${tableHeadClassName} text-right`}>
                    {t.campaigns.headers.actions}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {snapshot.campaigns.map((campaign) => {
                  const consent = consentByCampaign.get(campaign.id);
                  const isPending =
                    exportPendingId === campaign.id &&
                    exportFetcher.state !== "idle";
                  return (
                    <TableRow key={campaign.id}>
                      <TableCell className="font-medium text-foreground">
                        {campaign.title}
                        <p className="text-muted-foreground text-xs">
                          {campaign.description ?? t.campaigns.invitePending}
                        </p>
                      </TableCell>
                      <TableCell>
                        {campaign.organizationName ?? t.campaigns.independent}
                      </TableCell>
                      <TableCell>
                        <ConsentBadge
                          consent={consent ?? null}
                          labels={t.consentStatus}
                        />
                      </TableCell>
                      <TableCell>
                        {campaign.rewardValue
                          ? `${campaign.rewardCurrency} ${(campaign.rewardValue / 100).toFixed(2)}`
                          : t.common.na}
                      </TableCell>
                      <TableCell>
                        {formatRelativeTime(campaign.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {consent ? (
                            <Button asChild variant="outline" size="sm">
                              <Link to={`receipt/${consent.id}`}>
                                {commonActions.view}
                              </Link>
                            </Button>
                          ) : null}
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={!consent?.consentGiven || isPending}
                            onClick={() => handleExport(campaign.id)}
                          >
                            {isPending ? t.actions.exporting : t.actions.export}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/70 bg-background">
        <CardHeader>
          <CardTitle>{t.exports.title}</CardTitle>
          <CardDescription>{t.exports.description}</CardDescription>
        </CardHeader>
        <CardContent>
          {snapshot.exports.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t.exports.empty}</p>
          ) : (
            <Table
              containerClassName="rounded-md border"
              className="border-collapse [&_td]:whitespace-normal [&_td]:px-4 [&_td]:py-3 [&_tr:hover]:bg-transparent"
            >
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className={tableHeadClassName}>
                    {t.exports.headers.campaign}
                  </TableHead>
                  <TableHead className={tableHeadClassName}>
                    {t.exports.headers.exported}
                  </TableHead>
                  <TableHead className={tableHeadClassName}>
                    {t.exports.headers.sections}
                  </TableHead>
                  <TableHead className={tableHeadClassName}>
                    {t.exports.headers.records}
                  </TableHead>
                  <TableHead className={tableHeadClassName}>
                    {t.exports.headers.payment}
                  </TableHead>
                  <TableHead className={tableHeadClassName}>
                    {t.exports.headers.reference}
                  </TableHead>
                  <TableHead className={tableHeadClassName}>
                    {t.exports.headers.download}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {snapshot.exports.map((entry) => {
                  const campaign = snapshot.campaigns.find(
                    (c) => c.id === entry.campaignId,
                  );
                  const downloadState = getDownloadState(entry);
                  return (
                    <TableRow key={entry.id}>
                      <TableCell className="font-medium text-foreground">
                        {campaign?.title ?? entry.campaignId}
                      </TableCell>
                      <TableCell>
                        {new Date(entry.exportDate).toLocaleString()}
                      </TableCell>
                      <TableCell>{entry.dataTypes.join(", ")}</TableCell>
                      <TableCell>{entry.recordCount}</TableCell>
                      <TableCell>
                        <StatusBadge
                          status={resolveStatusBadge(entry.paymentStatus)}
                        >
                          {t.exports.paymentStatus[
                            entry.paymentStatus as keyof typeof t.exports.paymentStatus
                          ] ?? entry.paymentStatus}
                        </StatusBadge>
                      </TableCell>
                      <TableCell>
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
                              aria-label={t.exports.copyReference}
                            >
                              {copiedReferenceId === entry.id ? (
                                <Badge
                                  variant="secondary"
                                  className="text-[10px]"
                                >
                                  {t.exports.copied}
                                </Badge>
                              ) : (
                                <CopyIcon className="size-4" aria-hidden />
                              )}
                            </Button>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">
                            {t.common.notAvailable}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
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
                                  className="me-1 size-4"
                                  aria-hidden
                                />
                                {t.exports.download}
                              </a>
                            </Button>
                            {downloadState.expiresAt ? (
                              <span className="text-[11px] text-muted-foreground">
                                {t.exports.expiresLabel.replace(
                                  "{datetime}",
                                  downloadState.expiresAt.toLocaleString(),
                                )}
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <div className="text-muted-foreground text-xs">
                            {downloadState.expired
                              ? t.exports.linkExpired
                              : t.common.notAvailable}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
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
      <p className="font-medium text-muted-foreground text-sm">{label}</p>
      <p className="mt-2 font-semibold text-3xl text-foreground">{value}</p>
      {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
    </div>
  );
}

function ConsentBadge({
  consent,
  labels,
}: {
  consent: CampaignConsent | null;
  labels: { pending: string; active: string; revoked: string };
}) {
  if (!consent) {
    return (
      <Badge variant="outline" className="capitalize">
        {labels.pending}
      </Badge>
    );
  }

  if (consent.consentGiven) {
    return (
      <Badge variant="secondary" className="capitalize">
        {labels.active}
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="capitalize">
      {labels.revoked}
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
