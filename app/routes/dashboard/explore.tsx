import {
  BookOpenCheckIcon,
  FlaskConicalIcon,
  MessageSquareIcon,
  MicroscopeIcon,
  NotebookPenIcon,
  SearchIcon,
  StethoscopeIcon,
} from "lucide-react";
import { useEffect } from "react";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { href, Link, redirect } from "react-router";

import { PageHeader } from "~/components/layout/page-header";
import { PageFeedback } from "~/components/patient/page-feedback";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "~/components/ui/card";
import { isPatientRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { trackUxEvent } from "~/lib/ux-analytics/client";
import { requireUser } from "~/middlewares/auth-guard";

const EXPLORE_ROUTE = "/dashboard/explore" as const;

export const meta: MetaFunction = ({ matches }) => [
  { title: getMetaDictionary(matches).dashboard.explore.breadcrumb },
];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.explore.breadcrumb"),
    to: EXPLORE_ROUTE,
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver/overview");
  }

  return null;
}

export default function ExploreRoute() {
  const translations = useTranslations();
  const t = translations.dashboard.explore;
  const sidebar = translations.dashboard.sidebar.items;

  useEffect(() => {
    void trackUxEvent("explore_opened");
  }, []);

  const tools = [
    {
      id: "guidelines",
      title: sidebar.guidelines,
      description: t.tools.guidelines.description,
      to: href("/dashboard/guidelines"),
      icon: BookOpenCheckIcon,
    },
    {
      id: "secondOpinion",
      title: translations.dashboard.getSecondOpinion,
      description: t.tools.secondOpinion.description,
      to: href("/dashboard/second-opinion"),
      icon: StethoscopeIcon,
    },
    {
      id: "deepSearch",
      title: sidebar.deepSearch,
      description: t.tools.deepSearch.description,
      to: href("/dashboard/deep-search"),
      icon: SearchIcon,
    },
    {
      id: "trials",
      title: sidebar.trials,
      description: t.tools.trials.description,
      to: href("/dashboard/trials"),
      icon: FlaskConicalIcon,
    },
    {
      id: "molecularTumorBoard",
      title: sidebar.molecularTumorBoard,
      description: t.tools.molecularTumorBoard.description,
      to: href("/dashboard/molecular-tumor-board"),
      icon: MicroscopeIcon,
    },
    {
      id: "selfReports",
      title: sidebar.selfReports,
      description: t.tools.selfReports.description,
      to: href("/dashboard/self-reports"),
      icon: NotebookPenIcon,
    },
    {
      id: "messages",
      title: translations.dashboard.messages.breadcrumb,
      description: t.tools.messages.description,
      to: href("/dashboard/messages"),
      icon: MessageSquareIcon,
    },
    {
      id: "marketplace",
      title: sidebar.marketplace,
      description: t.tools.marketplace.description,
      to: href("/dashboard/rnd-contribution"),
      icon: MicroscopeIcon,
    },
  ] as const;

  return (
    <div className="space-y-6">
      <PageHeader
        size="lg"
        title={t.pageTitle}
        description={t.pageDescription}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <Card key={tool.id} className="h-full">
            <CardHeader>
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
                  <tool.icon className="size-4" aria-hidden />
                </div>
                <div className="space-y-1">
                  <h2 className="font-semibold leading-tight">{tool.title}</h2>
                  <CardDescription className="text-sm leading-relaxed">
                    {tool.description}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Button variant="outline" size="sm" asChild>
                <Link to={tool.to} prefetch="intent">
                  {t.openTool}
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <PageFeedback page="dashboard_explore" />
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
