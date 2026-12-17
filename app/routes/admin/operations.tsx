import { getRuntimeEnv } from "@workers/shared/bindings";
import { Form, href, Link, redirect } from "react-router";
import { PageHeader } from "~/components/layout/page-header";
import { Badge } from "~/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { getAdminOperationsHealth } from "~/lib/services/admin-operations-health.server";
import { startCaseRefreshHistoryBackfill } from "~/lib/services/case-refresh-backfill.server";
import {
  getCaseRefreshOperations,
  operateCaseRefresh,
} from "~/lib/services/case-refresh-operations.server";
import { activateReleaseSet } from "~/lib/services/case-refresh-release.server";
import {
  getFailedCaseRefreshItems,
  retryFailedCaseRefreshItem,
} from "~/lib/services/case-refresh-retry.server";
import { resolveClinicalReview } from "~/lib/services/patient-action-legacy-review.server";
import { formatDateTime } from "~/lib/utils";
import { ensureFreshSession, requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/operations";

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.admin?.nav?.operations);

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("admin.nav.operations"),
    to: href("/admin/operations"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (user.role !== "admin") throw new Response(null, { status: 403 });
  const [health, caseRefresh, failedItems] = await Promise.all([
    getAdminOperationsHealth(),
    getCaseRefreshOperations(),
    getFailedCaseRefreshItems(),
  ]);
  return { health, caseRefresh, failedItems };
}

function requiredFormString(formData: FormData, key: string): string {
  const value = formData.get(key);
  if (typeof value !== "string" || !value.trim()) {
    throw new Response(null, { status: 400 });
  }
  return value.trim();
}

export async function action({ request }: Route.ActionArgs) {
  const { user } = await ensureFreshSession(request);
  if (user.role !== "admin") throw new Response(null, { status: 403 });
  const formData = await request.formData();
  const intent = requiredFormString(formData, "intent");
  const reason = requiredFormString(formData, "reason");
  if (intent === "retry-failed-item") {
    await retryFailedCaseRefreshItem({
      itemId: requiredFormString(formData, "itemId"),
      actorId: user.id,
      expectedRevision: Number(
        requiredFormString(formData, "expectedRevision"),
      ),
      reason,
    });
  } else if (
    intent === "activate-release" ||
    intent === "activate-future-runs"
  ) {
    const expectedActiveReleaseSetId = formData.get(
      "expectedActiveReleaseSetId",
    );
    await activateReleaseSet({
      actorId: user.id,
      activationScope:
        intent === "activate-future-runs"
          ? "future_runs_only"
          : "refresh_existing",
      releaseSetId: requiredFormString(formData, "releaseSetId"),
      expectedActiveReleaseSetId:
        typeof expectedActiveReleaseSetId === "string" &&
        expectedActiveReleaseSetId
          ? expectedActiveReleaseSetId
          : null,
      expectedRevision: Number.parseInt(
        requiredFormString(formData, "expectedRevision"),
        10,
      ),
      reason,
    });
  } else if (intent === "resolve-review" || intent === "exclude-review") {
    await resolveClinicalReview({
      taskId: requiredFormString(formData, "taskId"),
      actorId: user.id,
      expectedRevision: Number.parseInt(
        requiredFormString(formData, "expectedRevision"),
        10,
      ),
      reason,
      action: intent === "resolve-review" ? "resolve" : "exclude",
      freshSession: true,
    });
  } else if (intent === "start-history-backfill") {
    await startCaseRefreshHistoryBackfill({
      env: getRuntimeEnv(),
      adminUserId: user.id,
      reason,
    });
  } else if (
    intent === "pause-refresh" ||
    intent === "resume-refresh" ||
    intent === "cancel-refresh" ||
    intent === "exclude-refresh"
  ) {
    await operateCaseRefresh({
      refreshId: requiredFormString(formData, "refreshId"),
      actorId: user.id,
      action: intent.replace("-refresh", "") as
        | "pause"
        | "resume"
        | "cancel"
        | "exclude",
      expectedRevision: Number.parseInt(
        requiredFormString(formData, "expectedRevision"),
        10,
      ),
      reason,
    });
  } else {
    throw new Response(null, { status: 400 });
  }
  return redirect(href("/admin/operations"));
}

export default function AdminOperationsRoute({
  loaderData: { health, caseRefresh, failedItems },
}: Route.ComponentProps) {
  const { admin, common, dashboard } = useTranslations();
  const { language } = useI18n();
  const operations = admin.operations;
  const metrics = [
    [
      operations.currentReleaseFailures,
      health.currentReleaseFailures,
      "/admin/audit-log",
    ],
    [
      operations.canonicalDivergence,
      health.invariants.canonicalDivergence,
      "/admin/audit-log",
    ],
    [
      operations.missingCurrentProvenance,
      health.invariants.missingCurrentProvenance,
      "/admin/audit-log",
    ],
    [operations.activeJobs, health.activeJobs, "/admin/audit-log"],
    [
      operations.awaitingReportPdfs,
      health.awaitingReportPdfs,
      "/admin/operations",
    ],
    [operations.failedReportPdfs, health.failedReportPdfs, "/admin/operations"],
    [
      operations.pendingDispatches,
      health.pendingDispatches,
      "/admin/audit-log",
    ],
    [operations.historicalFailedJobs, health.failedJobs, "/admin/audit-log"],
    [operations.pendingEmails, health.pendingEmails, "/admin/audit-log"],
    [operations.deadLetters, health.deadLetters, "/admin/audit-log"],
    [operations.activeRuns, health.activeRuns, "/admin/research"],
    [operations.activeRefreshes, health.activeRefreshes, "/admin/operations"],
    [
      operations.openClinicalReviews,
      health.openClinicalReviews,
      "/admin/operations",
    ],
  ] as const;
  const healthSignals = [
    [operations.awaitingReportPdfs, health.awaitingReportPdfs],
    [operations.failedReportPdfs, health.failedReportPdfs],
    [operations.currentReleaseFailures, health.currentReleaseFailures],
    [operations.canonicalDivergence, health.invariants.canonicalDivergence],
    [
      operations.missingCurrentProvenance,
      health.invariants.missingCurrentProvenance,
    ],
    [operations.pendingDispatches, health.pendingDispatches],
    [operations.pendingEmails, health.pendingEmails],
    [operations.deadLetters, health.deadLetters],
    [operations.openClinicalReviews, health.openClinicalReviews],
  ] as const;
  const healthLabel =
    health.status === "healthy"
      ? common.status.success
      : health.status === "warning"
        ? common.status.warning
        : health.status === "critical"
          ? common.status.error
          : operations.unavailable;
  return (
    <div className="space-y-6">
      <PageHeader
        title={admin.nav.operations}
        description={operations.description}
      />
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
        role="status"
      >
        <Badge
          variant={
            health.status === "critical"
              ? "destructive"
              : health.status === "healthy"
                ? "default"
                : "secondary"
          }
        >
          {healthLabel}
        </Badge>
        <p className="flex-1 text-sm">
          {healthSignals
            .filter(([, value]) => value === null || value > 0)
            .map(
              ([label, value]) =>
                `${label}: ${value ?? operations.unavailable}`,
            )
            .join(" · ")}
        </p>
        <span className="text-muted-foreground text-sm">
          {admin.cache.table.headers.lastUpdated}:{" "}
          {formatDateTime(health.refreshedAt, getIntlLocaleTag(language))}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map(([label, value, destination]) => (
          <Card key={label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{label}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 font-semibold text-2xl">
              <p>{value ?? operations.unavailable}</p>
              <Link to={destination} className="text-link text-sm">
                {common.actions.view}
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{operations.releaseState}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Badge
            variant={health.releases.caregiverManage ? "default" : "secondary"}
          >
            {admin.nav.caregivers}:{" "}
            {health.releases.caregiverManage
              ? common.patientContextSnapshot.defaults.yes
              : common.patientContextSnapshot.defaults.no}
          </Badge>
          <Badge
            variant={
              health.releases.professionalWorkflows ? "default" : "secondary"
            }
          >
            {admin.nav.roles}:{" "}
            {health.releases.professionalWorkflows
              ? common.patientContextSnapshot.defaults.yes
              : common.patientContextSnapshot.defaults.no}
          </Badge>
          {health.releases.activeReleaseSetId ? (
            <Badge variant="default">
              {health.releases.activeReleaseSetId}
            </Badge>
          ) : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{operations.failedJobs}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {failedItems.map((item) => (
            <Form
              key={item.id}
              method="post"
              className="flex flex-wrap items-center gap-3 rounded-md border p-3"
            >
              <span className="text-sm">
                {item.workType} · {item.id}
              </span>
              <input type="hidden" name="itemId" value={item.id} />
              <input
                type="hidden"
                name="expectedRevision"
                value={item.revision}
              />
              <label className="text-sm">
                {common.actions.confirm}
                <input
                  name="reason"
                  required
                  className="ml-2 rounded-md border bg-background px-3 py-2"
                />
              </label>
              <button
                name="intent"
                value="retry-failed-item"
                type="submit"
                className="rounded-md border px-3 py-2 text-sm"
              >
                {dashboard.explore.runAll.secondOpinionErrors.retry}
              </button>
            </Form>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{operations.activeRefreshes}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Form method="post" className="flex flex-wrap gap-2">
            <input type="hidden" name="intent" value="start-history-backfill" />
            <label className="flex-1 text-sm">
              {common.actions.confirm}
              <input
                className="mt-1 w-full rounded-md border bg-background px-3 py-2"
                name="reason"
                required
              />
            </label>
            <button
              className="rounded-md border px-3 py-2 text-sm"
              type="submit"
            >
              {common.actions.continue}
            </button>
          </Form>
          {caseRefresh.refreshes.map((refresh) => (
            <div
              key={refresh.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"
            >
              <div className="space-y-1">
                <p className="font-medium">{refresh.id}</p>
                <p className="text-muted-foreground text-sm">
                  {refresh.trigger} · {refresh.itemCount} ·{" "}
                  {refresh.releaseSetId}
                </p>
              </div>
              <Badge variant="secondary">{refresh.status}</Badge>
              {refresh.allowedActions.length > 0 && (
                <Form method="post" className="flex flex-wrap gap-2">
                  <input type="hidden" name="refreshId" value={refresh.id} />
                  <input
                    type="hidden"
                    name="expectedRevision"
                    value={refresh.revision}
                  />
                  <label className="text-sm">
                    {common.actions.confirm}
                    <input
                      className="ml-2 rounded-md border bg-background px-3 py-2"
                      name="reason"
                      required
                    />
                  </label>
                  <button
                    disabled={!refresh.allowedActions.includes("pause")}
                    name="intent"
                    type="submit"
                    value="pause-refresh"
                  >
                    {common.status.pending}
                  </button>
                  <button
                    disabled={!refresh.allowedActions.includes("resume")}
                    name="intent"
                    type="submit"
                    value="resume-refresh"
                  >
                    {common.actions.continue}
                  </button>
                  <button
                    disabled={!refresh.allowedActions.includes("cancel")}
                    name="intent"
                    type="submit"
                    value="cancel-refresh"
                  >
                    {common.actions.cancel}
                  </button>
                  <button
                    disabled={!refresh.allowedActions.includes("exclude")}
                    name="intent"
                    type="submit"
                    value="exclude-refresh"
                  >
                    {common.actions.remove}
                  </button>
                </Form>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{common.status.pending}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {caseRefresh.reviews.map((review) => (
            <div key={review.id} className="space-y-3 rounded-md border p-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{review.patientName}</p>
                  <p className="text-muted-foreground text-sm">{review.kind}</p>
                </div>
                <Badge variant="secondary">{review.status}</Badge>
              </div>
              <Form method="post" className="flex flex-wrap gap-2">
                <input type="hidden" name="taskId" value={review.id} />
                <input
                  type="hidden"
                  name="expectedRevision"
                  value={review.revision}
                />
                <label className="flex-1 text-sm">
                  {common.actions.confirm}
                  <input
                    className="mt-1 w-full rounded-md border bg-background px-3 py-2"
                    name="reason"
                    required
                  />
                </label>
                <button
                  className="rounded-md border px-3 py-2 text-sm"
                  name="intent"
                  type="submit"
                  value="resolve-review"
                >
                  {common.actions.confirm}
                </button>
                <button
                  className="rounded-md border px-3 py-2 text-sm"
                  name="intent"
                  type="submit"
                  value="exclude-review"
                >
                  {common.actions.cancel}
                </button>
              </Form>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{operations.releaseState}</CardTitle>
        </CardHeader>
        <CardContent
          className="space-y-3"
          data-active-release={health.releases.activeReleaseSetId ?? ""}
          data-previous-release={health.releases.previousReleaseSetId ?? ""}
        >
          {caseRefresh.releases.map((release) => (
            <div
              key={release.id}
              data-release-id={release.id}
              data-release-sha={release.gitSha}
              data-release-status={release.status}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"
            >
              <div>
                <p className="font-medium">{release.id}</p>
                <p className="text-muted-foreground text-sm">
                  {release.gitSha} · {release.verifiedCount}/
                  {release.memberCount}
                </p>
              </div>
              {release.status === "prepared" ||
              release.id === health.releases.previousReleaseSetId ? (
                <Form method="post" className="flex flex-wrap gap-2">
                  <input type="hidden" name="releaseSetId" value={release.id} />
                  <input
                    type="hidden"
                    name="expectedActiveReleaseSetId"
                    value={health.releases.activeReleaseSetId ?? ""}
                  />
                  <input
                    type="hidden"
                    name="expectedRevision"
                    value={health.releases.activationRevision}
                  />
                  <label className="text-sm">
                    {operations.activationReason}
                    <input
                      className="ml-2 rounded-md border bg-background px-3 py-2"
                      name="reason"
                      required
                    />
                  </label>
                  <button
                    className="rounded-md border px-3 py-2 text-sm"
                    type="submit"
                    name="intent"
                    value="activate-future-runs"
                  >
                    {operations.activateFutureRuns}
                  </button>
                  <button
                    className="rounded-md border px-3 py-2 text-sm"
                    type="submit"
                    name="intent"
                    value="activate-release"
                  >
                    {release.runtimeMode === "legacy"
                      ? common.actions.confirm
                      : operations.activateRefreshExisting}
                  </button>
                </Form>
              ) : (
                <Badge variant="secondary">{release.status}</Badge>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
