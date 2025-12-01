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

import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { MobileBackButton } from "~/components/ui/mobile-back-button";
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
  const { patient, tabs } = loaderData;
  const location = useLocation();
  const navigate = useNavigate();

  const currentTab = resolveTabFromPath(location.pathname);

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
      <MobileBackButton
        fallbackPath="/dashboard/support"
        label="Back to patients"
      />

      <Card className="border-border/70 bg-background">
        <CardHeader className="space-y-1">
          <CardTitle className="font-semibold text-2xl">
            {patient.name}
          </CardTitle>
          <p className="text-muted-foreground text-sm">
            Overview of guideline insights, key documents, and open follow-ups.
          </p>
        </CardHeader>
        <CardContent className="text-sm">
          Need more context? Manage caregivers on{" "}
          <Link
            to="/dashboard/caregivers"
            className="text-primary underline underline-offset-4"
          >
            the caregiver page
          </Link>
          .
        </CardContent>
      </Card>

      <Tabs value={currentTab} onValueChange={handleTabChange}>
        <TabsList className="w-full justify-start">
          {tabs.map((tab) => (
            <TabsTrigger key={tab} value={tab} className="capitalize">
              {TAB_LABELS[tab]}
            </TabsTrigger>
          ))}
        </TabsList>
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
