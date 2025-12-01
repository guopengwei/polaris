import type { SecondOpinionPayload } from "@workers/second-opinion/shared";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
import type { LoaderFunctionArgs } from "react-router";
import { data, Link, useLoaderData } from "react-router";
import { Streamdown } from "streamdown";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { isCaregiverRole } from "~/lib/constants/roles";
import { normalizeSecondOpinionReport } from "~/lib/second-opinion/report";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import {
  getSupportPatientSummary,
  type SupportPatientSummary,
} from "~/lib/services/support-patient-summary.server";
import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";

type LoaderData = {
  summary: SupportPatientSummary;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response("Patient ID is required", { status: 400 });
  }

  const user = await requireSupportWorkspaceUser(request, patientId);
  const caregiverId = isCaregiverRole(user.role) ? user.id : null;

  const summary = await getSupportPatientSummary({
    patientId,
    caregiverId,
  });

  // Log workspace view
  await logWorkspaceView({
    actorId: user.id,
    patientId,
    tab: "summary",
  });

  return data<LoaderData>({ summary });
}

export default function SupportPatientSummaryRoute() {
  const { summary } = useLoaderData<typeof loader>();
  return <SummaryTab summary={summary} />;
}

function SummaryTab({ summary }: { summary: SupportPatientSummary }) {
  const {
    patient,
    guidelineSummary,
    secondOpinionSummary,
    recentDocuments,
    openTasks,
    unreadMessages,
    recentMessages,
  } = summary;
  const supportBase = `/dashboard/support/${patient.id}`;
  const secondOpinionDescription = secondOpinionSummary?.report
    ? extractSecondOpinionSummary(secondOpinionSummary.report)
    : "No second opinion report has been produced for this patient.";

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-muted-foreground text-xs uppercase">
              Patient overview
            </p>
            <h2 className="font-semibold text-2xl">
              {patient.preferredName ?? patient.name}
            </h2>
            {patient.diagnosis ? (
              <p className="text-muted-foreground text-sm">
                Primary diagnosis: {patient.diagnosis}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="secondary">
              <Link to={`${supportBase}/documents`}>Documents</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to={`${supportBase}/tasks`}>Tasks</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to={`${supportBase}/messages`}>Messages</Link>
            </Button>
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <InsightCard
          title="Guideline insights"
          description={
            guidelineSummary?.summary ??
            "No guideline analysis has been generated yet for this patient."
          }
          timestamp={guidelineSummary?.generatedAt}
          ctaLabel="View guidelines"
          ctaHref={`${supportBase}/guidelines`}
        />
        <InsightCard
          title="Second opinion"
          description={secondOpinionDescription}
          timestamp={secondOpinionSummary?.generatedAt}
          ctaLabel="Review report"
          ctaHref={`${supportBase}/second-opinion`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent documents</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {recentDocuments.length === 0 ? (
              <p className="text-muted-foreground">
                No documents uploaded yet.
              </p>
            ) : (
              recentDocuments.map((doc) => (
                <div key={doc.id} className="flex flex-col">
                  <span className="font-medium">{doc.title}</span>
                  <span className="text-muted-foreground text-xs">
                    {doc.status.replace("_", " ")} •{" "}
                    {formatRelative(doc.uploadedAt)}
                  </span>
                </div>
              ))
            )}
            <Link
              to={`${supportBase}/documents`}
              className="text-primary text-xs underline underline-offset-4"
            >
              View all documents
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Open tasks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {openTasks.length === 0 ? (
              <p className="text-muted-foreground">No open support tasks.</p>
            ) : (
              openTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between"
                >
                  <div className="flex flex-col">
                    <span className="font-medium">{task.title}</span>
                    <span className="text-muted-foreground text-xs">
                      {task.dueDate
                        ? `Due ${formatRelative(task.dueDate)}`
                        : "No due date"}
                    </span>
                  </div>
                  <span className="text-muted-foreground text-xs uppercase">
                    {task.priority}
                  </span>
                </div>
              ))
            )}
            <Link
              to={`${supportBase}/tasks`}
              className="text-primary text-xs underline underline-offset-4"
            >
              Review all tasks
            </Link>
          </CardContent>
          <div className="border-border/60 border-t p-4">
            <Button asChild size="sm" variant="secondary">
              <Link to={`${supportBase}/messages`}>Open messages</Link>
            </Button>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Messages</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {unreadMessages > 0 ? (
            <p>
              {unreadMessages} unread message{unreadMessages === 1 ? "" : "s"}{" "}
              awaiting your response.
            </p>
          ) : (
            <p className="text-muted-foreground">
              All caught up—no unread messages.
            </p>
          )}
          {recentMessages.length > 0 ? (
            recentMessages.slice(0, 3).map((message) => (
              <div
                key={message.id}
                className="border-t pt-2 first:border-t-0 first:pt-0"
              >
                <p className="font-medium">
                  {message.senderRole === "patient" ? "Patient" : "You"}
                </p>
                <p className="line-clamp-2 text-muted-foreground text-sm">
                  {message.content}
                </p>
                <p className="text-muted-foreground text-xs">
                  {formatRelative(message.createdAt)}
                </p>
              </div>
            ))
          ) : (
            <p className="text-muted-foreground text-xs">
              No conversations yet. Start a thread from the Messages tab.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function InsightCard({
  title,
  description,
  timestamp,
  ctaHref,
  ctaLabel,
}: {
  title: string;
  description: string;
  timestamp: string | null | undefined;
  ctaHref: string;
  ctaLabel: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="line-clamp-8 break-words text-muted-foreground leading-relaxed [p]:mb-0">
          <Streamdown>{description}</Streamdown>
        </div>
        <div className="flex items-center justify-between text-muted-foreground text-xs">
          <span>
            {timestamp ? `Updated ${formatRelative(timestamp)}` : "No activity"}
          </span>
          <Link
            to={ctaHref}
            className="text-primary underline underline-offset-4"
          >
            {ctaLabel}
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

function formatRelative(value: string | null | undefined) {
  if (!value) return "unknown";
  try {
    return formatDistanceToNowStrict(parseISO(value), { addSuffix: true });
  } catch {
    return "recently";
  }
}

function extractSecondOpinionSummary(raw: string): string {
  try {
    const parsed = JSON.parse(raw) as SecondOpinionPayload | null;
    return normalizeSecondOpinionReport(parsed).executiveSummary;
  } catch {
    return raw;
  }
}
