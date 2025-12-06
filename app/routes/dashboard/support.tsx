import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Separator } from "~/components/ui/separator";
import { isCaregiverRole } from "~/lib/constants/roles";
import {
  getSupportQueue,
  type SupportQueueQuickFilterValue,
} from "~/lib/services/support-queue.server";
import { reportError } from "~/lib/utils/error-reporting.server";
import { requireUser } from "~/middlewares/auth-guard";

const QUEUE_PREF_KEY = "support_queue_preferences";

type QueuePreferences = {
  filter: SupportQueueQuickFilterValue;
  search: string;
};

type QueueSortOption = "attention" | "severity" | "unread" | "name";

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
  const [searchValue, setSearchValue] = useState(search);
  const [sortBy, setSortBy] = useState<QueueSortOption>("attention");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const hasAppliedPrefsRef = useRef(false);
  const isRevalidating = revalidator.state !== "idle";

  useRealtimeQueueFeed(() => revalidator.revalidate());

  const subtitle = useMemo(() => {
    if (pagination.total === 0) {
      return "You're all caught up.";
    }
    return `Tracking ${pagination.total} patients who need attention.`;
  }, [pagination.total]);

  const trackInteraction = useQueueAnalytics();
  const persistPreferences = useCallback(
    (filter: SupportQueueQuickFilterValue, nextSearch: string) => {
      if (typeof window === "undefined") return;
      const payload: QueuePreferences = {
        filter,
        search: nextSearch,
      };
      window.localStorage.setItem(QUEUE_PREF_KEY, JSON.stringify(payload));
    },
    [],
  );

  useEffect(() => {
    setSearchValue(search);
  }, [search]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (hasAppliedPrefsRef.current) return;
    if (location.search && location.search.length > 0) return;
    const saved = window.localStorage.getItem(QUEUE_PREF_KEY);
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved) as Partial<QueuePreferences> | null;
      const params = new URLSearchParams();
      const savedFilter =
        parsed?.filter && parsed.filter !== "all"
          ? parsed.filter
          : activeFilter;
      const savedSearch = parsed?.search ?? "";
      if (savedFilter && savedFilter !== "all") {
        params.set("filter", savedFilter);
      }
      if (savedSearch) {
        params.set("q", savedSearch);
      }
      const query = params.toString();
      if (!query) return;
      hasAppliedPrefsRef.current = true;
      navigate(`/dashboard/support?${query}`, { replace: true });
    } catch {
      // ignore bad stored values
    }
  }, [activeFilter, location.search, navigate]);

  useEffect(() => {
    if (!isRevalidating) {
      setIsRefreshing(false);
    }
  }, [isRevalidating]);

  const handleSelect = useCallback(
    (patientId: string) => {
      trackInteraction("patient_opened", { patientId });
    },
    [trackInteraction],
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
      persistPreferences(value, searchValue);
    },
    [persistPreferences, searchValue, trackInteraction],
  );

  const handleRefresh = useCallback(() => {
    trackInteraction("manual_refresh", { source: "queue_refresh" });
    setIsRefreshing(true);
    revalidator.revalidate();
  }, [revalidator, trackInteraction]);

  const handleConfigureAlerts = useCallback(() => {
    trackInteraction("configure_alerts_clicked", {});
  }, [trackInteraction]);

  const sortedQueue = useMemo(() => {
    if (sortBy === "attention") return queue;
    const severityScore: Record<string, number> = {
      low: 1,
      medium: 2,
      high: 3,
      critical: 4,
    };
    const copy = [...queue];
    if (sortBy === "severity") {
      return copy.sort(
        (a, b) =>
          (severityScore[b.attention.severity] ?? 0) -
          (severityScore[a.attention.severity] ?? 0),
      );
    }
    if (sortBy === "unread") {
      return copy.sort(
        (a, b) =>
          b.unreadCounts.messages +
          b.unreadCounts.tasks +
          b.unreadCounts.documents -
          (a.unreadCounts.messages +
            a.unreadCounts.tasks +
            a.unreadCounts.documents),
      );
    }
    return copy.sort((a, b) => a.displayName.localeCompare(b.displayName));
  }, [queue, sortBy]);

  const highSeverityCount = queue.filter((item) =>
    ["high", "critical"].includes(item.attention.severity),
  ).length;
  const unreadMessageCount = queue.filter((item) =>
    item.attention.reasons.includes("unread_message"),
  ).length;
  const pendingInviteCount = queue.filter((item) =>
    item.attention.reasons.includes("pending_invite"),
  ).length;

  return (
    <div className="flex flex-col gap-6">
      <Card className="border-primary/40 bg-primary/5">
        <CardHeader className="space-y-4">
          <div className="space-y-2">
            <CardTitle className="text-xl">
              Welcome back, {caregiver.name ?? "Support Team"}
            </CardTitle>
            <p className="text-muted-foreground text-sm">{subtitle}</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <QueueStat
              label="Patients in view"
              value={pagination.total}
              helpText="Matches your filters"
            />
            <QueueStat
              label="High priority"
              value={highSeverityCount}
              helpText="High or critical alerts"
            />
            <QueueStat
              label="Unread messages"
              value={unreadMessageCount}
              helpText="Threads waiting on you"
            />
            <QueueStat
              label="Pending invites"
              value={pendingInviteCount}
              helpText="Access changes to follow up"
            />
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader className="space-y-2">
          <CardTitle className="text-lg">Queue controls</CardTitle>
          <p className="text-muted-foreground text-sm">
            Adjust filters, search for patients, and refresh your view.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {quickFilters.map((filter) => {
              const isActive = activeFilter === filter.value;
              return (
                <Button
                  key={filter.value}
                  asChild
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  type="button"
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
          <Separator />
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <Form
              method="get"
              className="flex w-full flex-1 gap-2"
              role="search"
            >
              {activeFilter !== "all" ? (
                <input type="hidden" name="filter" value={activeFilter} />
              ) : null}
              <Input
                type="search"
                name="q"
                placeholder="Search patients"
                value={searchValue}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setSearchValue(value);
                  persistPreferences(activeFilter, value);
                }}
                aria-label="Search patients"
              />
              <Button type="submit" variant="secondary">
                Search
              </Button>
            </Form>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={sortBy}
                onValueChange={(value) => setSortBy(value as QueueSortOption)}
              >
                <SelectTrigger className="w-[180px]" aria-label="Sort queue">
                  <SelectValue placeholder="Sort queue" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="attention">Default ordering</SelectItem>
                  <SelectItem value="severity">Highest severity</SelectItem>
                  <SelectItem value="unread">Most unread items</SelectItem>
                  <SelectItem value="name">Name A–Z</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="secondary" size="sm" onClick={handleRefresh}>
                {isRefreshing || isRevalidating
                  ? "Refreshing..."
                  : "Refresh queue"}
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
          </div>
        </CardContent>
      </Card>

      {queue.length === 0 ? (
        <WorkspaceActionCard
          title="No patients need attention"
          description="When new messages, tasks, or documents arrive, they will appear here automatically."
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {sortedQueue.map((patient) => (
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

function QueueStat({
  label,
  value,
  helpText,
}: {
  label: string;
  value: number;
  helpText: string;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-background/70 px-3 py-2">
      <p className="text-muted-foreground text-xs uppercase tracking-wide">
        {label}
      </p>
      <p className="font-semibold text-lg">{value}</p>
      <p className="text-muted-foreground text-xs">{helpText}</p>
    </div>
  );
}

function useRealtimeQueueFeed(onUpdate: () => void) {
  const lastUpdateRef = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleUpdate = useCallback(() => {
    const now = Date.now();
    if (now - lastUpdateRef.current > 1500) {
      lastUpdateRef.current = now;
      onUpdate();
      return;
    }
    if (timeoutRef.current) return;
    timeoutRef.current = setTimeout(() => {
      timeoutRef.current = null;
      lastUpdateRef.current = Date.now();
      onUpdate();
    }, 800);
  }, [onUpdate]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof EventSource === "undefined") {
      return;
    }
    const stream = new EventSource("/api/support/queue/stream");
    stream.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload?.type === "queue:update") {
          scheduleUpdate();
        }
      } catch (error) {
        console.warn("support_queue_stream_parse_failed", error);
      }
    };
    stream.onerror = () => {
      stream.close();
    };
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      stream.close();
    };
  }, [scheduleUpdate]);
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
