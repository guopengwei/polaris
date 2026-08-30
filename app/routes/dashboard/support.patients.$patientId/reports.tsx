import { PageHeader } from "~/components/layout/page-header";
import { ReportIndex } from "~/components/reports/report-index";
import { useTranslations } from "~/lib/i18n/context";
import { requirePatientWorkspaceCapability } from "~/lib/services/patient-workspace-access-request.server";
import {
  getReportIndex,
  REPORT_FAMILIES,
  type ReportFamily,
} from "~/lib/services/report-index.server";
import type { Route } from "./+types/reports";

export async function loader({ request, params }: Route.LoaderArgs) {
  const patientId = params.patientId;
  if (!patientId) throw new Response(null, { status: 400 });
  await requirePatientWorkspaceCapability(
    request,
    patientId,
    "clinical-report.read",
  );
  const url = new URL(request.url);
  const family = url.searchParams.get("family");
  return {
    patientId,
    index: await getReportIndex({
      patientIds: [patientId],
      scope: "support",
      family: REPORT_FAMILIES.includes(family as ReportFamily)
        ? (family as ReportFamily)
        : null,
      from: parseDate(url.searchParams.get("from"), false),
      to: parseDate(url.searchParams.get("to"), true),
      page: parsePage(url.searchParams.get("page")),
    }),
  };
}

export default function SupportPatientReportsRoute({
  loaderData: { index },
}: Route.ComponentProps) {
  const t = useTranslations().supportWorkspace.layout;
  const familyLabels = {
    guideline: t.tabs.guidelines,
    "trial-candidate": t.tabs.trials,
    "second-opinion": t.tabs["second-opinion"],
    "deep-search": t.tabs["deep-search"],
    "molecular-tumor-board": t.tabs["molecular-tumor-board"],
  } satisfies Record<ReportFamily, string>;

  return (
    <div className="space-y-6">
      <PageHeader as="h2" size="md" title={t.categories.clinical} />
      <ReportIndex result={index} familyLabels={familyLabels} />
    </div>
  );
}

function parsePage(value: string | null) {
  const parsed = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(parsed) ? parsed : 1;
}

function parseDate(value: string | null, endOfDay: boolean) {
  if (!value) return null;
  const parsed = new Date(
    `${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`,
  );
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
