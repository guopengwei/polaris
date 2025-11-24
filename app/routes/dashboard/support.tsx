import { useCallback, useEffect, useMemo } from "react";
import {
  data,
  Form,
  Link,
  type LoaderFunctionArgs,
  type MetaFunction,
  useLoaderData,
  useLocation,
  useNavigate,
  useRevalidator,
} from "react-router";
import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { PatientCard } from "~/components/support/patient-card";
import { Button } from "~/components/ui/button";
import { Card, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Separator } from "~/components/ui/separator";
import { isCaregiverRole } from "~/lib/constants/roles";
import {
  getSupportQueue,
  type SupportQueueQuickFilterValue,
} from "~/lib/services/support-queue.server";
import { reportError } from "~/lib/utils/error-reporting.server";
import { requireUser } from "~/middlewares/auth-guard";

export const meta: MetaFunction = () => [{ title: "Support Workspace" }];

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request.headers);

  if (!isCaregiverRole(user.role) && user.role !== "admin") {
    throw new Response("Not Found", { status: 404 });
  }

  const url = new URL(request.url);
  const filterParam = (url.searchParams.get("filter") ??
    "all") as SupportQueueQuickFilterValue;
  const search = url.searchParams.get("q")?.trim() ?? "";
  const page = Number.parseInt(url.searchParams.get("page") ?? "1", 10);

  try {
    const queueResult = await getSupportQueue({
      caregiverId: user.id,
      filter: filterParam,
      search,
      page: Number.isNaN(page) ? 1 : page,
      pageSize: 25,
    });

    return data({
      caregiver: {
        id: user.id,
        name: user.name ?? null,
      },
      queue: queueResult.items,
      quickFilters: queueResult.filters,
      activeFilter: queueResult.activeFilter,
      pagination: {
        page: queueResult.page,
        pageSize: queueResult.pageSize,
        total: queueResult.total,
      },
      search,
    });
  } catch (error) {
    reportError("support_queue_loader_failed", error, {
      caregiverId: user.id,
    });
    throw error;
  }
}

export default function SupportQueueRoute() {
  const loaderData = useLoaderData<typeof loader>();
  const { caregiver, queue, quickFilters, activeFilter, pagination, search } =
    loaderData;
  const navigate = useNavigate();
  const location = useLocation();
  const revalidator = useRevalidator();

  useRealtimeQueueFeed(() => revalidator.revalidate());

  const subtitle = useMemo(() => {
    if (pagination.total === 0) {
      return "You're all caught up.";
    }
    return `Tracking ${pagination.total} patients who need attention.`;
  }, [pagination.total]);

  const trackInteraction = useQueueAnalytics();

  const handleSelect = useCallback(
    (patientId: string) => {
      trackInteraction("patient_opened", { patientId });
      navigate(`/dashboard/support/${patientId}`);
    },
    [navigate, trackInteraction],
  );

  const buildFilterLink = useCallback(
    (value: SupportQueueQuickFilterValue) => {
      const params = new URLSearchParams(location.search);
      if (value === "all") {
        params.delete("filter");
      } else {
        params.set("filter", value);
      }
      params.delete("page");
      if (search) {
        params.set("q", search);
      } else {
        params.delete("q");
      }
      const query = params.toString();
      return `/dashboard/support${query ? `?${query}` : ""}`;
    },
    [location.search, search],
  );

  const totalPages =
    pagination.total === 0
      ? 1
      : Math.max(1, Math.ceil(pagination.total / pagination.pageSize));

  const handlePageChange = useCallback(
    (nextPage: number) => {
      const params = new URLSearchParams(location.search);
      if (nextPage <= 1) {
        params.delete("page");
      } else {
        params.set("page", String(nextPage));
      }
      const query = params.toString();
      navigate(`/dashboard/support${query ? `?${query}` : ""}`, {
        replace: false,
      });
    },
    [location.search, navigate],
  );

  const handleFilterClick = useCallback(
    (value: SupportQueueQuickFilterValue) => {
      trackInteraction("filter_change", { filter: value });
    },
    [trackInteraction],
  );

  const handleRefresh = useCallback(() => {
    trackInteraction("manual_refresh", { source: "queue_refresh" });
    revalidator.revalidate();
  }, [revalidator, trackInteraction]);

  const handleConfigureAlerts = useCallback(() => {
    trackInteraction("configure_alerts_clicked", {});
  }, [trackInteraction]);

  return (
    <div className="flex flex-col gap-6">
      <Card className="border-primary/40 bg-primary/5">
        <CardHeader className="space-y-2">
          <CardTitle className="text-xl">
            Welcome back, {caregiver.name ?? "Support Team"}
          </CardTitle>
          <p className="text-muted-foreground text-sm">{subtitle}</p>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3">
            <CardTitle className="text-lg">Quick Filters</CardTitle>
            <div className="flex flex-wrap gap-2">
              {quickFilters.map((filter) => {
                const isActive = activeFilter === filter.value;
                return (
                  <Button
                    key={filter.value}
                    asChild
                    variant={isActive ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleFilterClick(filter.value)}
                  >
                    <Link
                      to={buildFilterLink(filter.value)}
                      prefetch="intent"
                      aria-label={filter.description}
                    >
                      {filter.label}
                    </Link>
                  </Button>
                );
              })}
            </div>
          </div>
          <Separator />
          <div className="flex flex-wrap items-center gap-3">
            <Form method="get" className="flex flex-1 gap-2">
              {activeFilter !== "all" ? (
                <input type="hidden" name="filter" value={activeFilter} />
              ) : null}
              <Input
                type="search"
                name="q"
                placeholder="Search patients"
                defaultValue={search}
                aria-label="Search patients"
              />
              <Button type="submit" variant="secondary">
                Search
              </Button>
            </Form>
            <Button variant="secondary" size="sm" onClick={handleRefresh}>
              Refresh queue
            </Button>
            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={handleConfigureAlerts}
            >
              Configure alerts
            </Button>
          </div>
        </CardHeader>
      </Card>

      {queue.length === 0 ? (
        <WorkspaceActionCard
          title="No patients need attention"
          description="When new messages, tasks, or documents arrive, they will appear here automatically."
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {queue.map((patient) => (
              <PatientCard
                key={patient.patientId}
                item={patient}
                onSelect={handleSelect}
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-muted-foreground text-sm">
            <span>
              Page {pagination.page} of {totalPages} · {pagination.total}{" "}
              {pagination.total === 1 ? "patient" : "patients"}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={pagination.page <= 1}
                onClick={() => handlePageChange(pagination.page - 1)}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={pagination.page >= totalPages}
                onClick={() => handlePageChange(pagination.page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function useRealtimeQueueFeed(onUpdate: () => void) {
  useEffect(() => {
    if (typeof window === "undefined" || typeof EventSource === "undefined") {
      return;
    }
    const stream = new EventSource("/api/support/queue/stream");
    stream.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload?.type === "queue:update") {
          onUpdate();
        }
      } catch (error) {
        console.warn("support_queue_stream_parse_failed", error);
      }
    };
    stream.onerror = () => {
      stream.close();
    };
    return () => {
      stream.close();
    };
  }, [onUpdate]);
}

function useQueueAnalytics() {
  return useCallback((event: string, payload: Record<string, unknown>) => {
    if (typeof window === "undefined") return;
    const endpoint = "/api/support/queue/analytics";
    if (navigator?.sendBeacon) {
      const body = JSON.stringify({
        event,
        payload,
        ts: Date.now(),
      });
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon(endpoint, blob);
      return;
    }
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event,
        payload,
        ts: Date.now(),
      }),
      keepalive: true,
    }).catch((error) => {
      console.info("[support-queue]", event, payload, error);
    });
  }, []);
}
