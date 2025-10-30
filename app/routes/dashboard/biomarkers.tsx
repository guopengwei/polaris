import { format, parseISO } from "date-fns";
import { ActivityIcon, AlertTriangleIcon } from "lucide-react";
import { Suspense, useMemo, useState } from "react";
import { Await, data, href } from "react-router";

import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import {
  getPatientBiomarkers,
  type PatientBiomarkerReading,
} from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/biomarkers";

export const meta: Route.MetaFunction = () => [{ title: "Biomarkers" }];

export const handle = {
  breadcrumb: () => ({
    label: "Biomarkers",
    to: href("/dashboard/biomarkers"),
  }),
};

export async function loader(_: Route.LoaderArgs) {
  const { user } = requireUser();
  return data({
    biomarkersPromise: getPatientBiomarkers(user.id, { limit: 200 }),
  });
}

export default function BiomarkersRoute({
  loaderData: { biomarkersPromise },
}: Route.ComponentProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <ActivityIcon className="size-5" /> Biomarkers
        </CardTitle>
        <CardDescription>
          Track lab metrics, ranges, and any flagged values.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<BiomarkerSkeleton />}>
          <Await resolve={biomarkersPromise}>
            {(readings: PatientBiomarkerReading[]) => (
              <BiomarkersTable readings={readings} />
            )}
          </Await>
        </Suspense>
      </CardContent>
    </Card>
  );
}

function BiomarkersTable({
  readings,
}: {
  readings: PatientBiomarkerReading[];
}) {
  const [showFlaggedOnly, setShowFlaggedOnly] = useState(false);
  const grouped = useMemo(() => groupByBiomarker(readings), [readings]);

  const biomarkerKeys = Object.keys(grouped).sort();
  const filteredKeys = (
    showFlaggedOnly
      ? biomarkerKeys.filter((key) =>
          grouped[key]?.some((reading) => reading.isFlagged),
        )
      : biomarkerKeys
  ).filter((key) => (grouped[key]?.length ?? 0) > 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-muted-foreground text-sm">
          Showing {filteredKeys.length} biomarker
          {filteredKeys.length === 1 ? "" : "s"}.
        </p>
        <Button
          variant={showFlaggedOnly ? "default" : "outline"}
          size="sm"
          onClick={() => setShowFlaggedOnly((current) => !current)}
        >
          <AlertTriangleIcon className="mr-2 size-4" aria-hidden />
          {showFlaggedOnly ? "Show all" : "Flagged only"}
        </Button>
      </div>

      {filteredKeys.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No biomarker readings match this filter.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Biomarker</TableHead>
              <TableHead>Latest value</TableHead>
              <TableHead>Reference range</TableHead>
              <TableHead>Observed</TableHead>
              <TableHead>Flags</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredKeys.map((key) => {
              const history = (grouped[key] ?? [])
                .slice()
                .sort((a, b) => (a.observedAt < b.observedAt ? 1 : -1));
              if (history.length === 0) {
                return null;
              }
              const latest = history[0];
              if (!latest) {
                return null;
              }
              return (
                <TableRow key={key}>
                  <TableCell className="font-medium text-sm">{key}</TableCell>
                  <TableCell className="text-sm">
                    {latest.value} {latest.unit}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {renderRange(latest.referenceMin, latest.referenceMax)}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {format(parseISO(`${latest.observedAt}T00:00:00Z`), "PPP")}
                  </TableCell>
                  <TableCell className="text-xs">
                    {latest.isFlagged ? (
                      <span className="rounded-full bg-rose-100 px-2 py-1 text-rose-900">
                        Alert
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

function groupByBiomarker(readings: PatientBiomarkerReading[]) {
  return readings.reduce<Record<string, PatientBiomarkerReading[]>>(
    (acc, reading) => {
      let list = acc[reading.biomarker];
      if (!list) {
        list = [];
        acc[reading.biomarker] = list;
      }
      list.push(reading);
      return acc;
    },
    {},
  );
}

function renderRange(min: number | null, max: number | null) {
  if (min == null && max == null) return "—";
  return `${min ?? "?"} – ${max ?? "?"}`;
}

function BiomarkerSkeleton() {
  const placeholders = [
    "biomarker-1",
    "biomarker-2",
    "biomarker-3",
    "biomarker-4",
    "biomarker-5",
  ];
  return (
    <div className="space-y-3">
      {placeholders.map((key) => (
        <Skeleton key={key} className="h-12 w-full" />
      ))}
    </div>
  );
}
