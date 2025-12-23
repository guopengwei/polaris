import { eq } from "drizzle-orm";
import { useCallback } from "react";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import {
  data,
  Link,
  Outlet,
  useLoaderData,
  useLocation,
  useNavigate,
  useOutletContext,
} from "react-router";

import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { MobileBackButton } from "~/components/ui/mobile-back-button";
import { Separator } from "~/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { db } from "~/lib/database/db.server";
import { patientProfiles, user as users } from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { formatTranslation } from "~/lib/i18n/format";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";
import type { PatientWorkspaceTab } from "~/lib/types/support";

type LoaderData = {
  patient: {
    id: string;
    name: string;
    preferredName: string | null;
    diagnosis: string | null;
  };
  caregiver: {
    id: string;
    name: string | null;
  };
  tabs: PatientWorkspaceTab[];
};

type PatientWorkspaceContext = LoaderData;

const TAB_SEGMENTS: Record<PatientWorkspaceTab, string | null> = {
  summary: null,
  documents: "documents",
  messages: "messages",
  tasks: "tasks",
  access: "access",
  marketplace: "marketplace",
  guidelines: "guidelines",
  trials: "trials",
  biomarkers: "biomarkers",
  timeline: "timeline",
  assistant: "assistant",
  "self-reports": "self-reports",
  "deep-search": "deep-search",
  "second-opinion": "second-opinion",
};

export const meta: MetaFunction<typeof loader> = ({ data, matches }) => {
  const t = getMetaDictionary(matches).supportWorkspace.layout;
  const suffix = data?.patient?.name
    ? ` – ${data.patient.name}`
    : data?.patient?.id
      ? ` – ${data.patient.id}`
      : "";
  return [{ title: `${t.metaTitle}${suffix}` }];
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response(null, { status: 400 });
  }

  const { language } = await resolveRequestLanguage(request);
  const layoutTranslations =
    getMergedDictionary(language).supportWorkspace.layout;

  const user = await requireSupportWorkspaceUser(request, patientId);

  const [patient, profile] = await Promise.all([
    db.query.user.findFirst({
      where: eq(users.id, patientId),
    }),
    db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, patientId),
    }),
  ]);

  if (!patient) {
    throw new Response(null, { status: 404 });
  }

  return data<LoaderData>({
    patient: {
      id: patient.id,
      name:
        patient.name ?? patient.email ?? layoutTranslations.fallbackPatientName,
      preferredName: profile?.preferredName ?? null,
      diagnosis: profile?.primaryDiagnosis ?? null,
    },
    caregiver: {
      id: user.id,
      name: user.name ?? null,
    },
    tabs: [
      "summary",
      "timeline",
      "biomarkers",
      "documents",
      "messages",
      "tasks",
      "guidelines",
      "trials",
      "second-opinion",
      "deep-search",
      "assistant",
      "self-reports",
      "marketplace",
      "access",
    ],
  });
}

export default function SupportPatientWorkspaceLayout() {
  const loaderData = useLoaderData<typeof loader>();
  const { patient, caregiver, tabs } = loaderData;
  const location = useLocation();
  const navigate = useNavigate();
  const translations = useTranslations();
  const t = translations.supportWorkspace.layout;
  const tabLabels = t.tabs;

  const currentTab = resolveTabFromPath(location.pathname);
  const displayName = patient.preferredName ?? patient.name;

  const handleTabChange = useCallback(
    (nextTab: string) => {
      if (nextTab === currentTab) return;
      navigate(buildTabPath(patient.id, nextTab as PatientWorkspaceTab));
    },
    [currentTab, navigate, patient.id],
  );

  const context: PatientWorkspaceContext = loaderData;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch lg:justify-between">
        <div className="flex-1 space-y-4">
          <MobileBackButton
            fallbackPath="/dashboard/support"
            label={t.backToPatients}
          />

          <Card className="border-border/70 bg-background/90 shadow-sm">
            <CardHeader className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <CardTitle className="font-semibold text-2xl">
                    {displayName}
                  </CardTitle>
                  <p className="text-muted-foreground text-sm">
                    {t.overviewDescription}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary" className="text-xs">
                    {formatTranslation(t.idLabelTemplate, { id: patient.id })}
                  </Badge>
                  {patient.diagnosis ? (
                    <Badge
                      variant="outline"
                      className="max-w-[240px] truncate text-xs"
                    >
                      {patient.diagnosis}
                    </Badge>
                  ) : null}
                </div>
              </div>
              <div className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
                  <p className="text-muted-foreground text-xs uppercase">
                    {t.preferredNameLabel}
                  </p>
                  <p className="font-medium">
                    {patient.preferredName ?? t.preferredNameFallback}
                  </p>
                </div>
                <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
                  <p className="text-muted-foreground text-xs uppercase">
                    {t.signedInAsLabel}
                  </p>
                  <p className="font-medium">
                    {caregiver.name ?? t.signedInAsFallback}
                  </p>
                </div>
                <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
                  <p className="text-muted-foreground text-xs uppercase">
                    {t.primaryDiagnosisLabel}
                  </p>
                  <p className="font-medium">
                    {patient.diagnosis ?? t.primaryDiagnosisFallback}
                  </p>
                </div>
              </div>
            </CardHeader>
            <Separator />
            <CardContent className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">{t.contextPrompt}</span>
              <Link
                to="/dashboard/caregivers"
                className="text-primary underline underline-offset-4"
              >
                {t.manageSupportTeam}
              </Link>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:w-[320px]">
          <CardHeader className="space-y-2">
            <CardTitle className="text-lg">{t.shortcuts.title}</CardTitle>
            <p className="text-muted-foreground text-sm">
              {t.shortcuts.description}
            </p>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button asChild size="sm">
              <Link to={buildTabPath(patient.id, "summary")}>
                {tabLabels.summary}
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to={buildTabPath(patient.id, "documents")}>
                {tabLabels.documents}
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to={buildTabPath(patient.id, "messages")}>
                {tabLabels.messages}
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to={buildTabPath(patient.id, "tasks")}>
                {tabLabels.tasks}
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to={buildTabPath(patient.id, "guidelines")}>
                {tabLabels.guidelines}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Tabs value={currentTab} onValueChange={handleTabChange}>
        <div className="overflow-x-auto">
          <TabsList className="w-full flex-wrap justify-start gap-2">
            {tabs.map((tab) => (
              <TabsTrigger key={tab} value={tab} className="capitalize">
                {tabLabels[tab]}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value={currentTab} className="mt-4">
          <Outlet context={context} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function usePatientWorkspaceContext() {
  return useOutletContext<PatientWorkspaceContext>();
}

function resolveTabFromPath(pathname: string): PatientWorkspaceTab {
  const segments = pathname.split("/").filter(Boolean);
  const lastSegment = segments.at(-1);
  if (!lastSegment) {
    return "summary";
  }

  const match = (
    Object.entries(TAB_SEGMENTS) as Array<[PatientWorkspaceTab, string | null]>
  ).find(([, segment]) => segment && segment === lastSegment);

  return match?.[0] ?? "summary";
}

function buildTabPath(patientId: string, tab: PatientWorkspaceTab) {
  const segment = TAB_SEGMENTS[tab];
  if (!segment) {
    return `/dashboard/support/${patientId}`;
  }
  return `/dashboard/support/${patientId}/${segment}`;
}
