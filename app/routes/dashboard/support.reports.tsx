import { Form, type MetaFunction, useSearchParams } from "react-router";
import { PageHeader } from "~/components/layout/page-header";
import { ReportIndex } from "~/components/reports/report-index";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { isCaregiverRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { supportRoutes } from "~/lib/routes";
import { getCaregiverPatients } from "~/lib/services/caregiver-access.server";
import { readableReportPatients } from "~/lib/services/patient-workspace-access.server";
import {
  getReportIndex,
  REPORT_FAMILIES,
  type ReportFamily,
} from "~/lib/services/report-index.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/support.reports";

export const meta: MetaFunction = ({ matches }) =>
  pageTitle(
    getMetaDictionary(matches)?.supportWorkspace?.layout?.categories?.clinical,
  );

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("supportWorkspace.layout.categories.clinical"),
    to: supportRoutes.reports(),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw new Response(null, { status: 404 });
  }
  const relationships = await getCaregiverPatients(user.id);
  const url = new URL(request.url);
  const selectedPatientId = url.searchParams.get("patientId");
  const search = url.searchParams.get("q")?.trim().toLocaleLowerCase() ?? "";
  const accepted = relationships.filter(
    (relationship) => relationship.status === "accepted",
  );
  const readable = await readableReportPatients(
    user.id,
    accepted.map((row) => row.patient.id),
  );
  const authorized = accepted.filter((row) => readable.has(row.patient.id));
  const visible = authorized.filter((relationship) => {
    if (selectedPatientId && relationship.patient.id !== selectedPatientId) {
      return false;
    }
    if (!search) return true;
    return `${relationship.patient.name ?? ""} ${relationship.patient.email}`
      .toLocaleLowerCase()
      .includes(search);
  });
  const family = url.searchParams.get("family");
  return {
    patients: authorized.map((relationship) => relationship.patient),
    selectedPatientId,
    search: url.searchParams.get("q")?.trim() ?? "",
    index: await getReportIndex({
      patientIds: visible.map((relationship) => relationship.patient.id),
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

export default function SupportReportsRoute({
  loaderData: { patients, selectedPatientId, search, index },
}: Pick<Route.ComponentProps, "loaderData">) {
  const [filters] = useSearchParams();
  const translations = useTranslations();
  const title = translations.supportWorkspace.layout.categories.clinical;
  const common = translations.common;
  const tabs = translations.supportWorkspace.layout.tabs;
  const familyLabels = {
    guideline: tabs.guidelines,
    "trial-candidate": tabs.trials,
    "second-opinion": tabs["second-opinion"],
    "deep-search": tabs["deep-search"],
    "molecular-tumor-board": tabs["molecular-tumor-board"],
  } satisfies Record<ReportFamily, string>;

  return (
    <div className="space-y-6">
      <PageHeader title={title} />
      <Form
        method="get"
        className="grid gap-3 rounded-lg border p-4 md:grid-cols-3"
      >
        {["family", "from", "to"]
          .filter((name) => filters.has(name))
          .map((name) => (
            <input
              key={name}
              type="hidden"
              name={name}
              value={filters.get(name) ?? ""}
            />
          ))}
        <div className="space-y-2">
          <Label htmlFor="report-patient-search">{common.actions.search}</Label>
          <Input id="report-patient-search" name="q" defaultValue={search} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="report-patient">{common.labels.patient}</Label>
          <select
            id="report-patient"
            name="patientId"
            defaultValue={selectedPatientId ?? ""}
            className="min-h-11 w-full rounded-md border bg-background px-3 text-sm"
          >
            <option value="">
              {translations.supportWorkspace.queue.filters.labels.all}
            </option>
            {patients.map((patient) => (
              <option key={patient.id} value={patient.id}>
                {patient.name ?? patient.email}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" className="min-h-11 self-end">
          {common.actions.filter}
        </Button>
      </Form>
      <ReportIndex result={index} familyLabels={familyLabels} showPatient />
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
