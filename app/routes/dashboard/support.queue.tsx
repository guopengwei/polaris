import { AlertTriangle, Mail, MessageSquare, Users } from "lucide-react";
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
import { DASHBOARD_COMPACT_FILTER_CLASS_NAME } from "~/components/layout/dashboard-shell";
import { PageHeader } from "~/components/layout/page-header";
import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { PatientQueueCard } from "~/components/support/patient-queue-card";
import { SeverityQueueGroup } from "~/components/support/severity-queue-group";
import { Button } from "~/components/ui/button";
import { Card, CardHeader } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { MetricCard } from "~/components/ui/metric-card";
import { MetricStrip } from "~/components/ui/metric-strip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import type { AttentionSeverity } from "~/lib/constants/attention";
import { isCaregiverRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { supportRoutes, withQuery } from "~/lib/routes";
import {
  getSupportQueue,
  type QueueSortOption,
  type SupportQueueQuickFilterValue,
} from "~/lib/services/support-queue.server";
import { reportError } from "~/lib/utils/error-reporting.server";
import { requireUser } from "~/middlewares/auth-guard";

const QUEUE_PREF_KEY = "support_queue_preferences";

type QueuePreferences = {
  filter: SupportQueueQuickFilterValue;
  search: string;
  sort: QueueSortOption;
};

export const meta: MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.supportWorkspace?.queue?.metaTitle);

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("supportWorkspace.queue.metaTitle"),
    to: supportRoutes.queue(),
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);

  if (!isCaregiverRole(user.role) && user.role !== "admin") {
    const { language } = await resolveRequestLanguage(request);
    throw new Response(getMergedDictionary(language).notFound.title, {
      status: 404,
    });
  }

  const url = new URL(request.url);
  const filterParam = (url.searchParams.get("filter") ??
    "all") as SupportQueueQuickFilterValue;
  const search = url.searchParams.get("q")?.trim() ?? "";
  const page = Number.parseInt(url.searchParams.get("page") ?? "1", 10);
  const sort = (url.searchParams.get("sort") ?? "attention") as QueueSortOption;

  try {
    const queueResult = await getSupportQueue({
      caregiverId: user.id,
      filter: filterParam,
      search,
      sort,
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
      sort: queueResult.sort,
      metrics: queueResult.metrics,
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
  const {
    caregiver,
    queue,
    quickFilters,
    activeFilter,
    pagination,
    search,
    sort,
    metrics,
  } = loaderData;
  const translations = useTranslations();
  const t = translations.supportWorkspace.queue;
  const navigate = useNavigate();
  const location = useLocation();
  const revalidator = useRevalidator();
  // Initialize from URL param but don't sync (controlled input for immediate feedback)
  const [searchValue, setSearchValue] = useState(search);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const hasAppliedPrefsRef = useRef(false);
  const isRevalidating = revalidator.state !== "idle";

  useRealtimeQueueFeed(() => revalidator.revalidate());

  const subtitle =
    pagination.total === 0
      ? t.subtitle.caughtUp
      : formatTranslation(t.subtitle.trackingTemplate, {
          count: pagination.total,
        });

  const trackInteraction = useQueueAnalytics();
  const persistPreferences = useCallback(
    (
      filter: SupportQueueQuickFilterValue,
      nextSearch: string,
      nextSort: QueueSortOption,
    ) => {
      if (typeof window === "undefined") return;
      const payload: QueuePreferences = {
        filter,
        search: nextSearch,
        sort: nextSort,
      };
      window.localStorage.setItem(QUEUE_PREF_KEY, JSON.stringify(payload));
    },
    [],
  );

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
      const savedSort = parsed?.sort ?? "attention";
      if (savedFilter && savedFilter !== "all") {
        params.set("filter", savedFilter);
      }
      if (savedSearch) {
        params.set("q", savedSearch);
      }
      if (savedSort !== "attention") {
        params.set("sort", savedSort);
      }
      const query = params.toString();
      if (!query) return;
      hasAppliedPrefsRef.current = true;
      navigate(withQuery(supportRoutes.queue(), query), { replace: true });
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
      return withQuery(supportRoutes.queue(), query);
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
      navigate(withQuery(supportRoutes.queue(), query), {
        replace: false,
      });
    },
    [location.search, navigate],
  );

  const handleFilterClick = useCallback(
    (value: SupportQueueQuickFilterValue) => {
      trackInteraction("filter_change", { filter: value });
      persistPreferences(value, searchValue, sort);
      navigate(buildFilterLink(value));
    },
    [
      buildFilterLink,
      navigate,
      persistPreferences,
      searchValue,
      sort,
      trackInteraction,
    ],
  );

  const handleRefresh = useCallback(() => {
    trackInteraction("manual_refresh", { source: "queue_refresh" });
    setIsRefreshing(true);
    revalidator.revalidate();
  }, [revalidator, trackInteraction]);

  const handleConfigureAlerts = useCallback(() => {
    trackInteraction("configure_alerts_clicked", {});
    navigate("/settings/notifications?source=support-queue#email-categories");
  }, [navigate, trackInteraction]);

  const handleSortChange = useCallback(
    (nextSort: QueueSortOption) => {
      const params = new URLSearchParams(location.search);
      if (nextSort === "attention") params.delete("sort");
      else params.set("sort", nextSort);
      params.delete("page");
      persistPreferences(activeFilter, searchValue, nextSort);
      navigate(withQuery(supportRoutes.queue(), params.toString()));
    },
    [activeFilter, location.search, navigate, persistPreferences, searchValue],
  );

  const groupedQueue = useMemo(() => {
    const groups: Record<AttentionSeverity, typeof queue> = {
      critical: [],
      high: [],
      medium: [],
      low: [],
    };
    for (const item of queue) {
      groups[item.attention.severity].push(item);
    }
    return groups;
  }, [queue]);

  return (
    <div className="flex flex-col gap-6">
      <Card className="border-primary/40 bg-primary/5">
        <CardHeader className="space-y-4">
          <PageHeader
            size="lg"
            title={formatTranslation(t.welcomeTemplate, {
              name: caregiver.name ?? t.welcomeFallbackName,
            })}
            description={subtitle}
          />
          <MetricStrip>
            <MetricCard
              title={t.stats.patientsInView.label}
              value={metrics.total}
              icon={Users}
              onClick={() => handleFilterClick("all")}
              className={activeFilter === "all" ? "ring-2 ring-primary" : ""}
            />
            <MetricCard
              title={t.stats.highPriority.label}
              value={metrics.highPriority}
              icon={AlertTriangle}
              onClick={() => handleFilterClick("high")}
              className={activeFilter === "high" ? "ring-2 ring-primary" : ""}
            />
            <MetricCard
              title={t.stats.unreadMessages.label}
              value={metrics.unreadMessages}
              icon={MessageSquare}
              onClick={() => handleFilterClick("unread")}
              className={activeFilter === "unread" ? "ring-2 ring-primary" : ""}
            />
            <MetricCard
              title={t.stats.pendingInvites.label}
              value={metrics.pendingInvites}
              icon={Mail}
              onClick={() => handleFilterClick("pending-invite")}
              className={
                activeFilter === "pending-invite" ? "ring-2 ring-primary" : ""
              }
            />
          </MetricStrip>
        </CardHeader>
      </Card>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {quickFilters.map((filter) => {
            const isActive = activeFilter === filter.value;
            const label = t.filters.labels[filter.value] ?? filter.label;
            const description =
              t.filters.descriptions[filter.value] ?? filter.description;
            return (
              <Button
                key={filter.value}
                asChild
                variant={isActive ? "default" : "outline"}
                size="sm"
                type="button"
                className="rounded-full"
                onClick={() => handleFilterClick(filter.value)}
              >
                <Link
                  to={buildFilterLink(filter.value)}
                  prefetch="intent"
                  aria-label={description}
                >
                  {label}
                </Link>
              </Button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Form
            method="get"
            className="flex w-full flex-1 items-center gap-2 sm:w-auto"
            role="search"
          >
            {activeFilter !== "all" ? (
              <input type="hidden" name="filter" value={activeFilter} />
            ) : null}
            {sort !== "attention" ? (
              <input type="hidden" name="sort" value={sort} />
            ) : null}
            <div
              className={`${DASHBOARD_COMPACT_FILTER_CLASS_NAME} relative flex-1`}
            >
              <Input
                type="search"
                name="q"
                placeholder={t.controls.searchPlaceholder}
                value={searchValue}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setSearchValue(value);
                  persistPreferences(activeFilter, value, sort);
                }}
                className="h-9"
                aria-label={t.controls.searchAriaLabel}
              />
            </div>
            <Button type="submit" variant="ghost" size="sm" className="sr-only">
              {t.controls.searchButton}
            </Button>
          </Form>
          <div className="flex items-center gap-2">
            <Select
              value={sort}
              onValueChange={(value) =>
                handleSortChange(value as QueueSortOption)
              }
            >
              <SelectTrigger
                className={`h-9 ${DASHBOARD_COMPACT_FILTER_CLASS_NAME}`}
                aria-label={t.controls.sortAriaLabel}
              >
                <SelectValue placeholder={t.controls.sortPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="attention">
                  {t.controls.sortOptions.attention}
                </SelectItem>
                <SelectItem value="severity">
                  {t.controls.sortOptions.severity}
                </SelectItem>
                <SelectItem value="unread">
                  {t.controls.sortOptions.unread}
                </SelectItem>
                <SelectItem value="name">
                  {t.controls.sortOptions.name}
                </SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="secondary"
              size="sm"
              className="h-9"
              onClick={handleRefresh}
            >
              {isRefreshing || isRevalidating
                ? t.controls.refreshing
                : t.controls.refresh}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-9"
              type="button"
              onClick={handleConfigureAlerts}
            >
              {translations.dashboard.settings.menu.notifications}
            </Button>
          </div>
        </div>
      </div>

      {queue.length === 0 ? (
        <WorkspaceActionCard
          title={t.empty.title}
          description={t.empty.description}
        />
      ) : (
        <>
          <div className="flex flex-col gap-6">
            <SeverityQueueGroup
              severity="critical"
              label={t.severities.critical}
              count={groupedQueue.critical.length}
              defaultOpen={true}
            >
              {groupedQueue.critical.map((patient) => (
                <PatientQueueCard
                  key={patient.patientId}
                  item={patient}
                  onSelect={handleSelect}
                />
              ))}
            </SeverityQueueGroup>

            <SeverityQueueGroup
              severity="high"
              label={t.severities.high}
              count={groupedQueue.high.length}
              defaultOpen={true}
            >
              {groupedQueue.high.map((patient) => (
                <PatientQueueCard
                  key={patient.patientId}
                  item={patient}
                  onSelect={handleSelect}
                />
              ))}
            </SeverityQueueGroup>

            <SeverityQueueGroup
              severity="medium"
              label={t.severities.medium}
              count={groupedQueue.medium.length}
              defaultOpen={groupedQueue.medium.length <= 5}
            >
              {groupedQueue.medium.map((patient) => (
                <PatientQueueCard
                  key={patient.patientId}
                  item={patient}
                  onSelect={handleSelect}
                />
              ))}
            </SeverityQueueGroup>

            <SeverityQueueGroup
              severity="low"
              label={t.severities.low}
              count={groupedQueue.low.length}
              defaultOpen={false}
            >
              {groupedQueue.low.map((patient) => (
                <PatientQueueCard
                  key={patient.patientId}
                  item={patient}
                  onSelect={handleSelect}
                />
              ))}
            </SeverityQueueGroup>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-muted-foreground text-sm">
            <span>
              {formatTranslation(t.pagination.template, {
                page: pagination.page,
                totalPages,
                total: pagination.total,
                unit:
                  pagination.total === 1
                    ? t.pagination.unitSingular
                    : t.pagination.unitPlural,
              })}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={pagination.page <= 1}
                onClick={() => handlePageChange(pagination.page - 1)}
              >
                {t.pagination.previous}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={pagination.page >= totalPages}
                onClick={() => handlePageChange(pagination.page + 1)}
              >
                {t.pagination.next}
              </Button>
            </div>
          </div>
        </>
      )}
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
    const stream = new EventSource("/api/caregiver/queue/stream");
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
    const endpoint = "/api/caregiver/queue/analytics";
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
