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

const TAB_LABELS: Record<PatientWorkspaceTab, string> = {
  summary: "Summary",
  documents: "Documents",
  messages: "Messages",
  tasks: "Tasks",
  access: "Access",
  marketplace: "Marketplace",
  guidelines: "Guidelines",
  trials: "Trials",
  biomarkers: "Biomarkers",
  timeline: "Timeline",
  assistant: "Assistant",
  "self-reports": "Self Reports",
  "deep-search": "Deep Search",
  "second-opinion": "Second Opinion",
};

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

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const suffix = data?.patient?.name
    ? ` – ${data.patient.name}`
    : data?.patient?.id
      ? ` – ${data.patient.id}`
      : "";
  return [{ title: `Patient Workspace${suffix}` }];
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response("Patient ID is required", { status: 400 });
  }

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
    throw new Response("Patient not found", { status: 404 });
  }

  return data<LoaderData>({
    patient: {
      id: patient.id,
      name: patient.name ?? patient.email ?? "Patient",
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
            label="Back to patients"
          />

          <Card className="border-border/70 bg-background/90 shadow-sm">
            <CardHeader className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <CardTitle className="font-semibold text-2xl">
                    {displayName}
                  </CardTitle>
                  <p className="text-muted-foreground text-sm">
                    Workspace overview and collaboration hub for this patient.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary" className="text-xs">
                    ID · {patient.id}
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
                    Preferred name
                  </p>
                  <p className="font-medium">
                    {patient.preferredName ?? "Not set"}
                  </p>
                </div>
                <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
                  <p className="text-muted-foreground text-xs uppercase">
                    Signed in as
                  </p>
                  <p className="font-medium">
                    {caregiver.name ?? "Support Team"}
                  </p>
                </div>
                <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
                  <p className="text-muted-foreground text-xs uppercase">
                    Primary diagnosis
                  </p>
                  <p className="font-medium">
                    {patient.diagnosis ?? "Not captured"}
                  </p>
                </div>
              </div>
            </CardHeader>
            <Separator />
            <CardContent className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">Need more context?</span>
              <Link
                to="/dashboard/caregivers"
                className="text-primary underline underline-offset-4"
              >
                Manage caregivers
              </Link>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:w-[320px]">
          <CardHeader className="space-y-2">
            <CardTitle className="text-lg">Workspace shortcuts</CardTitle>
            <p className="text-muted-foreground text-sm">
              Jump directly to frequent tabs and tools.
            </p>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button asChild size="sm">
              <Link to={buildTabPath(patient.id, "summary")}>Summary</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to={buildTabPath(patient.id, "documents")}>Documents</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to={buildTabPath(patient.id, "messages")}>Messages</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to={buildTabPath(patient.id, "tasks")}>Tasks</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to={buildTabPath(patient.id, "guidelines")}>
                Guidelines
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
                {TAB_LABELS[tab]}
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
