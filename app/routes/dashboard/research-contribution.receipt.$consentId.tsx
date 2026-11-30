import { ArrowLeftIcon, DownloadIcon } from "lucide-react";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { data, Link, redirect } from "react-router";

import { PageHeader } from "~/components/layout/page-header";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { isPatientRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCE_TYPES,
  createAuditEntry,
} from "~/lib/services/audit-log.server";
import {
  type ConsentReceiptDetails,
  getConsentReceiptDetailsForPatient,
} from "~/lib/services/data-marketplace.server";
import { requireUser } from "~/middlewares/auth-guard";

type LoaderData = {
  details: ConsentReceiptDetails;
};

export const meta: MetaFunction = ({ matches }) => {
  const dictionary = getMetaDictionary(matches);
  const title = dictionary?.dashboard?.marketplace?.pageTitle;
  const receiptTitle =
    dictionary?.dashboard?.marketplace?.consent?.receipt?.title;
  if (typeof title !== "string" || typeof receiptTitle !== "string")
    return pageTitle();
  return [{ title: `${title} – ${receiptTitle}` }];
};

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.marketplace.consent.receipt.title"),
  }),
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }

  const consentId = params.consentId;
  if (!consentId) {
    throw data(null, { status: 400 });
  }

  const details = await getConsentReceiptDetailsForPatient(user.id, consentId);
  if (!details) {
    throw data(null, { status: 404 });
  }

  const url = new URL(request.url);
  await createAuditEntry({
    actorId: user.id,
    patientId: user.id,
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

  return data<LoaderData>({ details });
}

export default function RndContributionReceiptRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const translations = useTranslations();
  const marketplace = translations.dashboard.marketplace;
  const receiptCopy = marketplace.consent.receipt;
  const commonActions = translations.common.actions;
  const { details } = loaderData;

  const receiptJson = details.receipt
    ? JSON.stringify(details.receipt, null, 2)
    : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          size="md"
          title={receiptCopy.title}
          description={receiptCopy.description}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/dashboard/research-contribution">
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
