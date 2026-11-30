import { ArrowLeftIcon, DownloadIcon } from "lucide-react";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { data, href, Link } from "react-router";

import { PageHeader } from "~/components/layout/page-header";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { db } from "~/lib/database/db.server";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCE_TYPES,
  createAuditEntry,
} from "~/lib/services/audit-log.server";
import {
  type ConsentReceiptDetails,
  getConsentReceiptDetailsById,
} from "~/lib/services/data-marketplace.server";
import { requireUser } from "~/middlewares/auth-guard";

type LoaderData = {
  details: ConsentReceiptDetails;
  patient: { id: string; name: string | null; email: string | null } | null;
  campaign: { id: string; title: string } | null;
};

export const meta: MetaFunction = ({ matches }) => {
  const dictionary = getMetaDictionary(matches);
  const title = dictionary?.dashboard?.marketplace?.consent?.receipt?.title;
  return pageTitle(title);
};

export const handle = {
  breadcrumb: (t: (key: string) => string) => [
    { label: t("admin.dashboard.breadcrumb"), to: href("/admin") },
    { label: t("dashboard.marketplace.consent.receipt.title") },
  ],
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (user.role !== "admin") {
    throw data(null, { status: 403 });
  }

  const consentId = params.consentId;
  if (!consentId) {
    throw data(null, { status: 400 });
  }

  const details = await getConsentReceiptDetailsById(consentId);
  if (!details) {
    throw data(null, { status: 404 });
  }

  const [patient, campaign] = await Promise.all([
    db.query.user.findFirst({
      where: (table, { eq }) => eq(table.id, details.patientId),
    }),
    db.query.dataCampaigns.findFirst({
      where: (table, { eq }) => eq(table.id, details.campaignId),
    }),
  ]);

  const url = new URL(request.url);
  await createAuditEntry({
    actorId: user.id,
    patientId: details.patientId,
    action: AUDIT_ACTIONS.VIEWED_CONSENT_RECEIPT,
    resourceType: AUDIT_RESOURCE_TYPES.DATA_CAMPAIGN,
    resourceId: details.campaignId,
    metadata: {
      consentId: details.consentId,
      receiptHash: details.integrity.storedHash ?? undefined,
      format: url.searchParams.get("format") ?? "html",
    },
  });

  if (url.searchParams.get("format") === "json") {
    const filename = `polaris-consent-receipt-${consentId}.json`;
    return data(
      {
        patientId: details.patientId,
        campaignId: details.campaignId,
        receipt: details.receipt,
        receiptHash: details.integrity.storedHash,
        computedReceiptHash: details.integrity.computedHash,
        verified: details.integrity.verified,
      },
      {
        headers: {
          "content-disposition": `attachment; filename="${filename}"`,
        },
      },
    );
  }

  return data<LoaderData>({
    details,
    patient: patient
      ? {
          id: patient.id,
          name: patient.name ?? null,
          email: patient.email ?? null,
        }
      : null,
    campaign: campaign ? { id: campaign.id, title: campaign.title } : null,
  });
}

export default function AdminConsentReceiptRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const translations = useTranslations();
  const receiptCopy = translations.dashboard.marketplace.consent.receipt;
  const commonActions = translations.common.actions;

  const { details, patient, campaign } = loaderData;
  const receiptJson = details.receipt
    ? JSON.stringify(details.receipt, null, 2)
    : null;

  const patientLabel = patient?.name ?? patient?.email ?? details.patientId;
  const campaignLabel = campaign?.title ?? details.campaignId;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          size="md"
          title={receiptCopy.title}
          description={`${patientLabel} · ${campaignLabel}`}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/admin">
              <ArrowLeftIcon className="mr-2 size-4" aria-hidden />
              {commonActions.back}
            </Link>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <a href="?format=json" rel="noreferrer">
              <DownloadIcon className="mr-2 size-4" aria-hidden />
              {commonActions.download}
            </a>
          </Button>
        </div>
      </div>

      <Card className="border-border/70 bg-background">
        <CardHeader className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">{receiptCopy.hashLabel}</CardTitle>
            <Badge
              variant={details.integrity.verified ? "secondary" : "outline"}
            >
              {details.integrity.verified
                ? receiptCopy.integrity.verified
                : receiptCopy.integrity.unverified}
            </Badge>
          </div>
          <p className="break-all rounded-lg border border-border/60 bg-muted/20 px-3 py-2 font-mono text-xs">
            {details.integrity.storedHash ?? receiptCopy.unavailable}
          </p>
        </CardHeader>
      </Card>

      <Card className="border-border/70 bg-background">
        <CardHeader>
          <CardTitle className="text-base">{receiptCopy.jsonTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          {receiptJson ? (
            <pre className="overflow-x-auto rounded-lg border border-border/60 bg-muted/20 p-4 text-xs">
              {receiptJson}
            </pre>
          ) : (
            <p className="text-muted-foreground text-sm">
              {receiptCopy.unavailable}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
