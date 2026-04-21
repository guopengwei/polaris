import { useCallback, useState } from "react";
import { data, href, redirect, useRevalidator } from "react-router";
import { PurchaseCreditsDialog } from "~/components/billing/PurchaseCreditsDialog";
import { DocumentsClient } from "~/components/documents/documents-client";
import { PageHeader } from "~/components/layout/page-header";
import { QueryClientProviderWrapper } from "~/components/providers/query-client-provider";
import { MobilePageSummary } from "~/components/ui/mobile-page-summary";
import { ScrollToTop } from "~/components/ui/scroll-to-top";
import { isPatientRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/index";

export const meta: Route.MetaFunction = ({ matches }) => [
  { title: getMetaDictionary(matches).dashboard.documents.breadcrumb },
];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.documents.breadcrumb"),
    to: href("/dashboard/documents"),
  }),
};

export async function loader({ request, context: _context }: Route.LoaderArgs) {
  const session = await requireUser(request);
  if (!session.user || !isPatientRole(session.user.role)) {
    throw redirect("/dashboard/caregiver/overview");
  }
  const sp = new URL(request.url).searchParams;
  const status = sp.get("status");

  return data({
    patientId: session.user.id,
    initialStatus: status ?? "all",
  });
}

export default function DocumentsRoute({
  loaderData: { patientId, initialStatus },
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
