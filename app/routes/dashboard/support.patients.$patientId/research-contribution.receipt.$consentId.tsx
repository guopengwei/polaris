import { ArrowLeftIcon, DownloadIcon } from "lucide-react";
import type { LoaderFunctionArgs } from "react-router";
import { data, Link } from "react-router";

import { PageHeader } from "~/components/layout/page-header";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { useTranslations } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";
import { supportPatientRoutes } from "~/lib/routes";
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCE_TYPES,
  createAuditEntry,
} from "~/lib/services/audit-log.server";
import {
  type ConsentReceiptDetails,
  getConsentReceiptDetailsForPatient,
} from "~/lib/services/data-marketplace.server";
import { ensureFeatureAccess } from "~/lib/services/support-workspace-features.server";
import { usePatientWorkspaceContext } from "./_layout";

type LoaderData = {
  details: Pick<ConsentReceiptDetails, "receipt" | "integrity">;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  const consentId = params.consentId;
  if (!patientId || !consentId) {
    throw data(null, { status: 400 });
  }

  const featureContext = await ensureFeatureAccess({
    request,
    patientId,
    feature: "data-marketplace",
  });

  const details = await getConsentReceiptDetailsForPatient(
    patientId,
    consentId,
  );
  if (!details) {
    throw data(null, { status: 404 });
  }

  const url = new URL(request.url);
  await createAuditEntry({
    actorId: featureContext.user.id,
    patientId,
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
        patientId,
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
    details: { receipt: details.receipt, integrity: details.integrity },
  });
}

export default function SupportMarketplaceReceiptRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const translations = useTranslations();
  const marketplace = translations.dashboard.marketplace;
  const receiptCopy = marketplace.consent.receipt;
  const commonActions = translations.common.actions;
  const { patient } = usePatientWorkspaceContext();
  const { details } = loaderData;

  const receiptJson = details.receipt
    ? JSON.stringify(details.receipt, null, 2)
    : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          as="h2"
          size="md"
          title={receiptCopy.title}
          description={formatTranslation(
            receiptCopy.readOnlyDescriptionTemplate,
            {
              name: patient.name,
            },
          )}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to={supportPatientRoutes.researchContribution(patient.id)}>
              <ArrowLeftIcon
                className="me-2 size-4 rtl:rotate-180"
                aria-hidden
              />
              {commonActions.back}
            </Link>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <a href="?format=json" rel="noreferrer">
              <DownloadIcon className="me-2 size-4" aria-hidden />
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
