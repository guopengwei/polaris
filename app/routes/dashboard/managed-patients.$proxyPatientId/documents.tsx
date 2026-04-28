import { useCallback, useState } from "react";
import { data, useRevalidator } from "react-router";
import { PurchaseCreditsDialog } from "~/components/billing/PurchaseCreditsDialog";
import { DocumentsClient } from "~/components/documents/documents-client";
import { PageHeader } from "~/components/layout/page-header";
import { QueryClientProviderWrapper } from "~/components/providers/query-client-provider";
import { MobilePageSummary } from "~/components/ui/mobile-page-summary";
import { ScrollToTop } from "~/components/ui/scroll-to-top";
import { isCaregiverRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/documents";

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw new Response("forbidden", { status: 403 });
  }

  const proxyPatientId = params.proxyPatientId;
  if (!proxyPatientId) {
    throw new Response("proxy_patient_id_required", { status: 400 });
  }

  // Ownership already validated by the parent layout loader via resolveProxyContext.
  const sp = new URL(request.url).searchParams;
  const status = sp.get("status");

  return data({
    patientId: proxyPatientId,
    proxyPatientId,
    initialStatus: status ?? "all",
  });
}

export default function ProxyDocumentsRoute({
  loaderData: { patientId, proxyPatientId, initialStatus },
}: Route.ComponentProps) {
  const { documents: t } = useTranslations().dashboard;
  const revalidator = useRevalidator();
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);
  const handlePaymentRequired = useCallback(() => {
    setShowPurchaseDialog(true);
  }, []);
  const handleUploadComplete = useCallback(() => {
    revalidator.revalidate();
  }, [revalidator]);

  return (
    <div className="space-y-6">
      <MobilePageSummary
        summary={t.mobileSummary.text}
        nextStepLabel={t.mobileSummary.nextStep}
        nextStepOnClick={() => {
          window.scrollTo({ top: 600, behavior: "smooth" });
        }}
      />
      <PageHeader
        size="lg"
        title={t.pageTitle}
        description={t.pageDescription}
      />
      <QueryClientProviderWrapper>
        <DocumentsClient
          patientId={patientId}
          initialStatus={initialStatus}
          onPaymentRequired={handlePaymentRequired}
          onUploadComplete={handleUploadComplete}
          documentsBasePath={`/dashboard/managed-patients/${proxyPatientId}/documents`}
        />
      </QueryClientProviderWrapper>
      <ScrollToTop />
      <PurchaseCreditsDialog
        open={showPurchaseDialog}
        onOpenChange={setShowPurchaseDialog}
      />
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
