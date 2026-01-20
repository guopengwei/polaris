import { eq } from "drizzle-orm";
import { ChevronDownIcon } from "lucide-react";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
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
import { cn } from "~/lib/utils";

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
  marketplace: "rnd-contribution",
  guidelines: "guidelines",
  trials: "trials",
  biomarkers: "biomarkers",
  timeline: "timeline",
  assistant: "assistant",
  "self-reports": "self-reports",
  "deep-search": "deep-search",
  "second-opinion": "second-opinion",
  "molecular-tumor-board": "molecular-tumor-board",
};

const PRIMARY_TAB_COUNT = 5;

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
      "documents",
      "self-reports",
      "timeline",
      "biomarkers",
      "guidelines",
      "second-opinion",
      "deep-search",
      "molecular-tumor-board",
      "trials",
      "assistant",
      "tasks",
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
  const primaryTabs = tabs.slice(0, PRIMARY_TAB_COUNT);
  const overflowTabs = tabs.slice(PRIMARY_TAB_COUNT);
  const overflowActive = overflowTabs.includes(currentTab);
  const moreLabel = translations.common.actions.more;
  const overflowTriggerLabel = overflowActive
    ? tabLabels[currentTab]
    : moreLabel;

  const handleTabChange = useCallback(
    (nextTab: string) => {
      if (nextTab === currentTab) return;
      navigate(buildTabPath(patient.id, nextTab as PatientWorkspaceTab));
    },
    [currentTab, navigate, patient.id],
  );

  const context: PatientWorkspaceContext = loaderData;

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-6">
      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          <MobileBackButton
            fallbackPath="/dashboard/caregiver"
            label={t.backToPatients}
          />

          <Card className="border-border/70 bg-background/90 shadow-sm">
            <CardHeader className="gap-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:gap-4">
                <div className="min-w-0 flex-1 space-y-1">
                  <CardTitle
                    asChild
                    className="break-words font-semibold text-2xl leading-snug"
                  >
                    <h1>{displayName}</h1>
                  </CardTitle>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {t.overviewDescription}
                  </p>
                </div>
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <Badge
                    variant="secondary"
                    className="max-w-full truncate text-xs"
                  >
                    {formatTranslation(t.idLabelTemplate, { id: patient.id })}
                  </Badge>
                  {patient.diagnosis ? (
                    <Badge
                      variant="outline"
                      className="max-w-[260px] truncate text-xs"
                    >
                      {patient.diagnosis}
                    </Badge>
                  ) : null}
                </div>
              </div>
            </CardHeader>
            <Separator />
            <CardContent className="space-y-4 text-sm">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
                  <p className="font-medium text-muted-foreground text-xs">
                    {t.preferredNameLabel}
                  </p>
                  <p className="break-words font-medium">
                    {patient.preferredName ?? t.preferredNameFallback}
                  </p>
                </div>
                <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
                  <p className="font-medium text-muted-foreground text-xs">
                    {t.signedInAsLabel}
                  </p>
                  <p className="break-words font-medium">
                    {caregiver.name ?? t.signedInAsFallback}
                  </p>
                </div>
                <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
                  <p className="font-medium text-muted-foreground text-xs">
                    {t.primaryDiagnosisLabel}
                  </p>
                  <p className="break-words font-medium">
                    {patient.diagnosis ?? t.primaryDiagnosisFallback}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-muted-foreground">{t.contextPrompt}</span>
                <Link
                  to={buildTabPath(patient.id, "access")}
                  className="font-medium text-primary underline underline-offset-4"
                >
                  {t.manageSupportTeam}
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:self-start">
          <CardHeader className="space-y-2">
            <CardTitle className="text-lg">{t.shortcuts.title}</CardTitle>
            <p className="text-muted-foreground text-sm">
              {t.shortcuts.description}
            </p>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            <Button asChild size="sm" className="w-full justify-start">
              <Link to={buildTabPath(patient.id, "summary")}>
                {tabLabels.summary}
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant="secondary"
              className="w-full justify-start"
            >
              <Link to={buildTabPath(patient.id, "documents")}>
                {tabLabels.documents}
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant="secondary"
              className="w-full justify-start"
            >
              <Link to={buildTabPath(patient.id, "self-reports")}>
                {tabLabels["self-reports"]}
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="w-full justify-start"
            >
              <Link to={buildTabPath(patient.id, "timeline")}>
                {tabLabels.timeline}
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="w-full justify-start"
            >
              <Link to={buildTabPath(patient.id, "tasks")}>
                {tabLabels.tasks}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Tabs
        value={currentTab}
        onValueChange={handleTabChange}
        className="flex min-h-0 min-w-0 flex-1 flex-col"
      >
        <div className="flex min-w-0 items-center gap-2 rounded-md bg-muted p-1 text-muted-foreground">
          <div className="min-w-0 flex-1 overflow-x-auto">
            <TabsList className="h-auto min-w-max flex-nowrap justify-start gap-2 bg-transparent p-0 text-inherit">
              {primaryTabs.map((tab) => (
                <TabsTrigger
                  key={tab}
                  value={tab}
                  className="shrink-0 whitespace-nowrap capitalize"
                >
                  {tabLabels[tab]}
                </TabsTrigger>
              ))}
              {overflowTabs.map((tab) => (
                <TabsTrigger
                  key={tab}
                  value={tab}
                  className="hidden shrink-0 whitespace-nowrap capitalize xl:inline-flex"
                >
                  {tabLabels[tab]}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {overflowTabs.length > 0 ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-sm px-4 py-2 font-medium text-base ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:px-3 md:py-1.5 md:text-sm xl:hidden",
                    overflowActive
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  aria-label={moreLabel}
                >
                  <span className="max-w-[10rem] truncate">
                    {overflowTriggerLabel}
                  </span>
                  <ChevronDownIcon className="ml-2 size-4" aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[12rem]">
                {overflowTabs.map((tab) => (
                  <DropdownMenuItem
                    key={tab}
                    asChild
                    className={cn(
                      tab === currentTab && "bg-accent text-accent-foreground",
                    )}
                  >
                    <Link to={buildTabPath(patient.id, tab)} prefetch="intent">
                      {tabLabels[tab]}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
        <TabsContent
          value={currentTab}
          className="mt-4 flex min-h-0 min-w-0 flex-1 flex-col"
        >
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
  const caregiverIndex = segments.indexOf("caregiver");
  const patientIndex = caregiverIndex >= 0 ? caregiverIndex + 1 : -1;
  const tabIndex = patientIndex >= 0 ? patientIndex + 1 : -1;
  const tabSegment =
    tabIndex >= 0 && tabIndex < segments.length ? segments[tabIndex] : null;

  const match = (
    Object.entries(TAB_SEGMENTS) as Array<[PatientWorkspaceTab, string | null]>
  ).find(([, segment]) => segment && segment === tabSegment);

  return match?.[0] ?? "summary";
}

function buildTabPath(patientId: string, tab: PatientWorkspaceTab) {
  const segment = TAB_SEGMENTS[tab];
  if (!segment) {
    return `/dashboard/caregiver/${patientId}`;
  }
  return `/dashboard/caregiver/${patientId}/${segment}`;
}
