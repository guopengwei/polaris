import { PageHeader } from "~/components/layout/page-header";
import { ReportIndex } from "~/components/reports/report-index";
import { AppInfo } from "~/lib/config";
import { isPatientRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { patientRoutes } from "~/lib/routes";
import { requirePatientWorkspaceCapability } from "~/lib/services/patient-workspace-access-request.server";
import {
  getReportIndex,
  REPORT_FAMILIES,
  type ReportFamily,
} from "~/lib/services/report-index.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/reports";

export const meta: Route.MetaFunction = ({ matches }) => {
  const title =
    getMetaDictionary(matches).supportWorkspace.layout.categories.clinical;
  return [{ title: `${title} · ${AppInfo.name}` }];
};

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("supportWorkspace.layout.categories.clinical"),
    to: patientRoutes.reports(),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw new Response(null, { status: 404 });
  }
  await requirePatientWorkspaceCapability(
    request,
    user.id,
    "clinical-report.read",
  );
  const url = new URL(request.url);
  const family = url.searchParams.get("family");
  return getReportIndex({
    patientIds: [user.id],
    scope: "patient",
    family: REPORT_FAMILIES.includes(family as ReportFamily)
      ? (family as ReportFamily)
      : null,
    from: parseDate(url.searchParams.get("from"), false),
    to: parseDate(url.searchParams.get("to"), true),
    page: parsePage(url.searchParams.get("page")),
  });
}

export default function PatientReportsRoute({
  loaderData,
}: Route.ComponentProps) {
  const translations = useTranslations();
  const title = translations.supportWorkspace.layout.categories.clinical;
  const sidebar = translations.dashboard.sidebar.items;
  const familyLabels = {
    guideline: sidebar.guidelines,
    "trial-candidate": sidebar.trials,
    "second-opinion": translations.dashboard.getSecondOpinion,
    "deep-search": sidebar.deepSearch,
    "molecular-tumor-board": sidebar.molecularTumorBoard,
  } satisfies Record<ReportFamily, string>;

  return (
    <div className="space-y-6">
      <PageHeader title={title} />
      <ReportIndex result={loaderData} familyLabels={familyLabels} />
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
