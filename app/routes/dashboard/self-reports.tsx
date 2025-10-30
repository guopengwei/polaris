import { format, parseISO } from "date-fns";
import { NotebookPenIcon } from "lucide-react";
import { Suspense, useMemo, useState } from "react";
import { Await, data, href } from "react-router";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Skeleton } from "~/components/ui/skeleton";
import {
  getPatientSelfReports,
  type PatientSelfReport,
} from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/self-reports";

export const meta: Route.MetaFunction = () => [{ title: "Self reports" }];

export const handle = {
  breadcrumb: () => ({
    label: "Self reports",
    to: href("/dashboard/self-reports"),
  }),
};

export async function loader(_: Route.LoaderArgs) {
  const { user } = requireUser();
  return data({
    reportsPromise: getPatientSelfReports(user.id, { limit: 100 }),
  });
}

export default function SelfReportsRoute({
  loaderData: { reportsPromise },
}: Route.ComponentProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <NotebookPenIcon className="size-5" /> Self-reported notes
        </CardTitle>
        <CardDescription>
          Daily symptoms, wellbeing updates, and patient-entered notes.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<ReportsSkeleton />}>
          <Await resolve={reportsPromise}>
            {(reports: PatientSelfReport[]) => (
              <ReportsList reports={reports} />
            )}
          </Await>
        </Suspense>
      </CardContent>
    </Card>
  );
}

function ReportsList({ reports }: { reports: PatientSelfReport[] }) {
  const [category, setCategory] = useState<string>("all");
  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const report of reports) {
      set.add(report.category);
    }
    return Array.from(set).sort();
  }, [reports]);

  const filtered =
    category === "all"
      ? reports
      : reports.filter((report) => report.category === category);

  return (
    <div className="space-y-4">
      <Select value={category} onValueChange={setCategory}>
        <SelectTrigger className="w-52">
          <SelectValue placeholder="Filter by category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All categories</SelectItem>
          {categories.map((cat) => (
            <SelectItem key={cat} value={cat}>
              {cat}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {filtered.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No self reports available for this filter.
        </p>
      ) : (
        <ul className="space-y-3">
          {filtered.map((report) => (
            <li
              key={report.id}
              className="rounded-lg border border-border/60 bg-muted/40 p-4"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-sm">{report.category}</p>
                  {report.symptom && (
                    <p className="text-muted-foreground text-xs">
                      Symptom: {report.symptom}
                    </p>
                  )}
                </div>
                <time className="text-muted-foreground text-xs">
                  {format(parseISO(`${report.recordedAt}T00:00:00Z`), "PPP")}
                </time>
              </div>
              {report.notes && (
                <p className="mt-3 text-foreground text-sm leading-relaxed">
                  {report.notes}
                </p>
              )}
              {report.severity && (
                <p className="mt-2 text-muted-foreground text-xs">
                  Severity: {report.severity}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ReportsSkeleton() {
  const placeholders = ["report-1", "report-2", "report-3", "report-4"];
  return (
    <div className="space-y-3">
      {placeholders.map((key) => (
        <Skeleton key={key} className="h-16 w-full" />
      ))}
    </div>
  );
}
