import { format, parseISO } from "date-fns";
import { CalendarIcon, ClockIcon } from "lucide-react";
import { Suspense } from "react";
import { Await, data, href } from "react-router";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";
import {
  getPatientTimeline,
  type PatientTimelineEvent,
} from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/timeline";

export const meta: Route.MetaFunction = () => [{ title: "Timeline" }];

export const handle = {
  breadcrumb: () => ({ label: "Timeline", to: href("/dashboard/timeline") }),
};

export async function loader(_: Route.LoaderArgs) {
  const { user } = requireUser();
  return data({
    timelinePromise: getPatientTimeline(user.id, { limit: 120 }),
  });
}

export default function TimelineRoute({
  loaderData: { timelinePromise },
}: Route.ComponentProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <CalendarIcon className="size-5" /> Timeline
        </CardTitle>
        <CardDescription>
          Clinical events, documents, and milestones in chronological order.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<TimelineSkeleton />}>
          <Await resolve={timelinePromise}>
            {(events: PatientTimelineEvent[]) => (
              <TimelineList events={events} />
            )}
          </Await>
        </Suspense>
      </CardContent>
    </Card>
  );
}

function TimelineList({ events }: { events: PatientTimelineEvent[] }) {
  if (events.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        No events recorded yet. Upload documents or add reports to build your
        care timeline.
      </p>
    );
  }

  return (
    <ol className="relative space-y-6 border-border/60 border-s pl-6">
      {events.map((event) => (
        <li key={event.id} className="group">
          <span className="absolute left-[-0.6rem] mt-1 flex size-3 rounded-full border border-background bg-primary" />
          <div className="rounded-lg border border-border/60 bg-muted/40 p-4 transition group-hover:border-primary/60">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-sm">{event.title}</p>
                <p className="text-muted-foreground text-xs capitalize">
                  {event.eventType}
                </p>
              </div>
              <time className="flex items-center gap-1 text-muted-foreground text-xs">
                <ClockIcon className="size-3" aria-hidden />
                {format(parseISO(`${event.eventDate}T00:00:00Z`), "PPP")}
              </time>
            </div>
            <p className="mt-3 text-muted-foreground text-sm leading-relaxed">
              {event.description}
            </p>
            {event.documentId && (
              <p className="mt-3 text-primary text-xs">
                Linked document · {event.documentId}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

function TimelineSkeleton() {
  const placeholders = [
    "timeline-1",
    "timeline-2",
    "timeline-3",
    "timeline-4",
    "timeline-5",
    "timeline-6",
  ];
  return (
    <div className="space-y-4">
      {placeholders.map((key) => (
        <Skeleton key={key} className="h-20 w-full" />
      ))}
    </div>
  );
}
