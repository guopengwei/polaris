import {
  ClockIcon,
  DatabaseIcon,
  FileTextIcon,
  HardDriveIcon,
  LayersIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react";
import { type ComponentType, type ReactNode, useEffect, useRef } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import { data, useFetcher, useLoaderData, useRevalidator } from "react-router";
import { toast } from "sonner";
import { PageHeader } from "~/components/layout/page-header";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
import { Badge } from "~/components/ui/badge";
import { Button, buttonVariants } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { formatBytes } from "~/hooks/use-file-upload";
import { useIsMobile } from "~/hooks/use-mobile";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  getLlmCacheStats,
  purgeAllLlmCacheEntries,
  purgeExpiredLlmCacheEntries,
  purgeLlmCacheNamespace,
} from "~/lib/services/admin-cache.server";
import { ensureFreshSession, requireUser } from "~/middlewares/auth-guard";

type CacheNamespace = {
  namespace: string;
  entryCount: number;
  expiredCount: number;
  totalBytes: number;
  lastUpdatedAt: string | null;
  nextExpiryAt: string | null;
};

type LoaderData = {
  namespaces: CacheNamespace[];
  totals: {
    entryCount: number;
    expiredCount: number;
    totalBytes: number;
    namespaceCount: number;
  };
};

type CacheActionIntent = "purge-namespace" | "purge-expired" | "purge-all";

type CacheActionResponse =
  | {
      status: "success";
      intent: CacheActionIntent;
      removed: number;
    }
  | {
      status: "error";
      intent: CacheActionIntent | "unknown";
      message: string;
    };

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("admin.nav.cache"),
    to: "/admin/cache",
  }),
};

export const meta: MetaFunction = ({ matches }) => {
  const t = getMetaDictionary(matches);
  return [{ title: t.admin.nav.cache }];
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (user.role !== "admin") {
    throw data({ error: "forbidden" }, { status: 403 });
  }

  const { namespaces, totals } = await getLlmCacheStats();

  return data<LoaderData>({
    totals,
    namespaces: namespaces.map((entry) => ({
      namespace: entry.namespace,
      entryCount: entry.entryCount,
      expiredCount: entry.expiredCount,
      totalBytes: entry.totalBytes,
      lastUpdatedAt: entry.lastUpdatedAt?.toISOString() ?? null,
      nextExpiryAt: entry.nextExpiryAt?.toISOString() ?? null,
    })),
  });
}

export async function action({ request }: ActionFunctionArgs) {
  const { user } = await ensureFreshSession(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const errorT = uiCopy.common.messages;

  if (user.role !== "admin") {
    return data<CacheActionResponse>(
      {
        status: "error",
        intent: "unknown",
        message: errorT.forbidden,
      },
      { status: 403 },
    );
  }

  if (request.method !== "POST") {
    return data<CacheActionResponse>(
      {
        status: "error",
        intent: "unknown",
        message: errorT.methodNotAllowed,
      },
      { status: 405 },
    );
  }

  const formData = await request.formData();
  const intentValue = formData.get("intent");
  if (typeof intentValue !== "string") {
    return data<CacheActionResponse>(
      {
        status: "error",
        intent: "unknown",
        message: errorT.invalidIntent,
      },
      { status: 400 },
    );
  }

  const now = new Date();

  try {
    switch (intentValue) {
      case "purge-namespace": {
        const namespace = formData.get("namespace");
        if (typeof namespace !== "string" || namespace.length === 0) {
          return data<CacheActionResponse>(
            {
              status: "error",
              intent: "purge-namespace",
              message: errorT.invalidRequest,
            },
            { status: 400 },
          );
        }

        const removed = await purgeLlmCacheNamespace(namespace);
        return data<CacheActionResponse>(
          {
            status: "success",
            intent: "purge-namespace",
            removed,
          },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
      case "purge-expired": {
        const removed = await purgeExpiredLlmCacheEntries(now);
        return data<CacheActionResponse>(
          {
            status: "success",
            intent: "purge-expired",
            removed,
          },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
      case "purge-all": {
        const removed = await purgeAllLlmCacheEntries();
        return data<CacheActionResponse>(
          {
            status: "success",
            intent: "purge-all",
            removed,
          },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
      default:
        return data<CacheActionResponse>(
          {
            status: "error",
            intent: "unknown",
            message: errorT.invalidIntent,
          },
          { status: 400 },
        );
    }
  } catch (error) {
    console.error("Admin cache management action failed", error);
    return data<CacheActionResponse>(
      {
        status: "error",
        intent: "unknown",
        message: errorT.internalServerError,
      },
      { status: 500 },
    );
  }
}

export default function AdminCacheRoute() {
  const { totals, namespaces } = useLoaderData<typeof loader>();
  const { language } = useI18n();
  const translations = useTranslations();
  const commonT = translations.common;
  const adminNavT = translations.admin.nav;
  const cacheT = translations.admin.cache;
  const revalidator = useRevalidator();
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const fetcher = useFetcher<CacheActionResponse>();
  const lastDataRef = useRef(fetcher.data);
  const isBusy = fetcher.state !== "idle" || revalidator.state !== "idle";
  const isMobile = useIsMobile();
  const localeTag = getIntlLocaleTag(language);
  const formattedTotalBytes = formatBytes(totals.totalBytes, {
    locale: localeTag,
  });

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) {
      return;
    }
    if (fetcher.data === lastDataRef.current) {
      return;
    }
    lastDataRef.current = fetcher.data;

    if (fetcher.data.status === "success") {
      toast.success(commonT.status.cleared);
      revalidator.revalidate();
      return;
    }

    toast.error(fetcher.data.message || commonT.messages.pleaseTryAgain);
  }, [
    fetcher.state,
    fetcher.data,
    revalidator,
    commonT.messages.pleaseTryAgain,
    commonT.status.cleared,
  ]);

  const submitIntent = (intent: CacheActionIntent, extra?: FormData) => {
    const formData = extra ?? new FormData();
    formData.set("intent", intent);
    fetcher.submit(formData, { method: "post" });
  };

  const handleClearNamespace = (namespace: string) => {
    const formData = new FormData();
    formData.set("namespace", namespace);
    submitIntent("purge-namespace", formData);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        size="lg"
        title={adminNavT.cache}
        description={cacheT.description}
        actions={
          <div className="grid w-full gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-end">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 w-full px-4 md:min-h-9 md:w-auto md:px-3"
              onClick={() => revalidator.revalidate()}
              disabled={isBusy}
            >
              <RefreshCwIcon
                className={`mr-2 size-4 ${revalidator.state !== "idle" ? "animate-spin" : ""}`}
              />
              {cacheT.actions.refresh}
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11 w-full px-4 md:min-h-9 md:w-auto md:px-3"
                  disabled={isBusy}
                >
                  {cacheT.actions.clearExpired}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {cacheT.dialogs.clearExpired.title}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {cacheT.dialogs.clearExpired.description}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>
                    {commonT.actions.cancel}
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => submitIntent("purge-expired")}
                  >
                    {commonT.actions.clear}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="destructive"
                  size="sm"
                  className="min-h-11 w-full px-4 md:min-h-9 md:w-auto md:px-3"
                  disabled={isBusy}
                >
                  <Trash2Icon className="mr-2 size-4" />
                  {cacheT.actions.clearAll}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {cacheT.dialogs.clearAll.title}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {cacheT.dialogs.clearAll.description}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>
                    {commonT.actions.cancel}
                  </AlertDialogCancel>
                  <AlertDialogAction
                    className={buttonVariants({ variant: "destructive" })}
                    onClick={() => submitIntent("purge-all")}
                  >
                    {commonT.actions.clear}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title={cacheT.metrics.namespaces}
          value={totals.namespaceCount.toLocaleString(language)}
          icon={LayersIcon}
        />
        <MetricCard
          title={cacheT.metrics.totalEntries}
          value={totals.entryCount.toLocaleString(language)}
          icon={FileTextIcon}
        />
        <MetricCard
          title={cacheT.metrics.expiredEntries}
          value={totals.expiredCount.toLocaleString(language)}
          icon={ClockIcon}
          trend={totals.expiredCount > 0 ? "destructive" : "neutral"}
        />
        <MetricCard
          title={cacheT.metrics.totalSize}
          value={formattedTotalBytes}
          icon={HardDriveIcon}
        />
      </div>

      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DatabaseIcon className="size-4 text-muted-foreground" />
            {cacheT.table.title}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {isMobile ? (
            namespaces.length === 0 ? (
              <div className="rounded-xl border border-border/60 px-4 py-10 text-center text-muted-foreground text-sm">
                {cacheT.table.empty}
              </div>
            ) : (
              <div className="space-y-3 pb-1">
                {namespaces.map((entry) => {
                  const lastUpdatedValue = entry.lastUpdatedAt
                    ? formatRelativeTime(entry.lastUpdatedAt)
                    : "";
                  const lastUpdated = lastUpdatedValue || "—";
                  const nextExpiryValue = entry.nextExpiryAt
                    ? formatRelativeTime(entry.nextExpiryAt)
                    : "";
                  const nextExpiry = nextExpiryValue || "—";
                  const size = formatBytes(entry.totalBytes, {
                    locale: localeTag,
                  });

                  return (
                    <Card
                      key={entry.namespace}
                      className="border-border/60 bg-muted/20 shadow-sm"
                    >
                      <CardContent className="space-y-3 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <code className="block max-w-[60vw] truncate rounded-md bg-muted px-2 py-1 font-mono text-[11px]">
                            {entry.namespace}
                          </code>
                          <ClearNamespaceDialog
                            namespace={entry.namespace}
                            isBusy={isBusy}
                            title={cacheT.dialogs.clearNamespace.title}
                            descriptionTemplate={
                              cacheT.dialogs.clearNamespace.descriptionTemplate
                            }
                            clearLabel={commonT.actions.clear}
                            cancelLabel={commonT.actions.cancel}
                            onConfirm={handleClearNamespace}
                            buttonClassName="min-h-11 px-4 md:min-h-9 md:px-3"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div>
                            <p className="text-muted-foreground text-xs">
                              {cacheT.table.headers.entries}
                            </p>
                            <p className="font-medium">
                              {entry.entryCount.toLocaleString(language)}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground text-xs">
                              {cacheT.table.headers.expired}
                            </p>
                            {entry.expiredCount > 0 ? (
                              <Badge variant="destructive" className="h-6 px-2">
                                {entry.expiredCount.toLocaleString(language)}
                              </Badge>
                            ) : (
                              <p className="font-medium text-muted-foreground">
                                {entry.expiredCount.toLocaleString(language)}
                              </p>
                            )}
                          </div>
                          <div>
                            <p className="text-muted-foreground text-xs">
                              {cacheT.table.headers.size}
                            </p>
                            <p className="font-medium">{size}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground text-xs">
                              {cacheT.table.headers.lastUpdated}
                            </p>
                            <p className="font-medium">{lastUpdated}</p>
                          </div>
                          <div className="col-span-2">
                            <p className="text-muted-foreground text-xs">
                              {cacheT.table.headers.nextExpiry}
                            </p>
                            <p className="font-medium">{nextExpiry}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )
          ) : (
            <div className="overflow-hidden rounded-xl border border-border/60">
              <div className="overflow-x-auto">
                <Table className="min-w-[980px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="h-11 bg-muted/40 md:h-9">
                        {cacheT.table.headers.namespace}
                      </TableHead>
                      <TableHead className="h-11 bg-muted/40 text-right md:h-9">
                        {cacheT.table.headers.entries}
                      </TableHead>
                      <TableHead className="h-11 bg-muted/40 text-right md:h-9">
                        {cacheT.table.headers.expired}
                      </TableHead>
                      <TableHead className="h-11 bg-muted/40 text-right md:h-9">
                        {cacheT.table.headers.size}
                      </TableHead>
                      <TableHead className="h-11 bg-muted/40 md:h-9">
                        {cacheT.table.headers.lastUpdated}
                      </TableHead>
                      <TableHead className="h-11 bg-muted/40 md:h-9">
                        {cacheT.table.headers.nextExpiry}
                      </TableHead>
                      <TableHead className="h-11 bg-muted/40 text-right md:h-9">
                        {cacheT.table.headers.actions}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {namespaces.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="h-24 text-center">
                          <p className="text-muted-foreground text-sm">
                            {cacheT.table.empty}
                          </p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      namespaces.map((entry) => {
                        const lastUpdatedValue = entry.lastUpdatedAt
                          ? formatRelativeTime(entry.lastUpdatedAt)
                          : "";
                        const lastUpdated = lastUpdatedValue || "—";
                        const nextExpiryValue = entry.nextExpiryAt
                          ? formatRelativeTime(entry.nextExpiryAt)
                          : "";
                        const nextExpiry = nextExpiryValue || "—";
                        const size = formatBytes(entry.totalBytes, {
                          locale: localeTag,
                        });

                        return (
                          <TableRow
                            key={entry.namespace}
                            className="hover:bg-accent/40"
                          >
                            <TableCell className="max-w-[320px] font-mono text-xs">
                              {entry.namespace}
                            </TableCell>
                            <TableCell className="text-right">
                              {entry.entryCount.toLocaleString(language)}
                            </TableCell>
                            <TableCell className="text-right">
                              {entry.expiredCount > 0 ? (
                                <Badge
                                  variant="destructive"
                                  className="h-6 px-2"
                                >
                                  {entry.expiredCount.toLocaleString(language)}
                                </Badge>
                              ) : (
                                <span className="text-muted-foreground">
                                  {entry.expiredCount.toLocaleString(language)}
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="text-right text-muted-foreground">
                              {size}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {lastUpdated}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {nextExpiry}
                            </TableCell>
                            <TableCell className="text-right">
                              <ClearNamespaceDialog
                                namespace={entry.namespace}
                                isBusy={isBusy}
                                title={cacheT.dialogs.clearNamespace.title}
                                descriptionTemplate={
                                  cacheT.dialogs.clearNamespace
                                    .descriptionTemplate
                                }
                                clearLabel={commonT.actions.clear}
                                cancelLabel={commonT.actions.cancel}
                                onConfirm={handleClearNamespace}
                                buttonClassName="min-h-11 px-4 md:min-h-9 md:px-3"
                              />
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({
  title,
  value,
  icon: Icon,
  trend = "neutral",
}: {
  title: string;
  value: string;
  icon: ComponentType<{ className?: string }>;
  trend?: "neutral" | "destructive" | "success";
}) {
  return (
    <Card className="border-border/60 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="font-medium text-sm">{title}</CardTitle>
        <div className="rounded-md bg-muted p-1.5">
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent>
        <div
          className={`font-bold text-2xl sm:text-3xl ${trend === "destructive" ? "text-destructive" : ""}`}
        >
          {value}
        </div>
      </CardContent>
    </Card>
  );
}

function ClearNamespaceDialog({
  namespace,
  isBusy,
  title,
  descriptionTemplate,
  clearLabel,
  cancelLabel,
  onConfirm,
  buttonClassName,
}: {
  namespace: string;
  isBusy: boolean;
  title: string;
  descriptionTemplate: string;
  clearLabel: string;
  cancelLabel: string;
  onConfirm: (namespace: string) => void;
  buttonClassName?: string;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          className={buttonClassName ?? "min-h-11 px-4 md:min-h-9 md:px-3"}
          disabled={isBusy}
        >
          {clearLabel}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>
            {renderNamespaceDescription(descriptionTemplate, namespace)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction onClick={() => onConfirm(namespace)}>
            {clearLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function renderNamespaceDescription(
  template: string,
  namespace: string,
): ReactNode {
  const parts = template.split("{namespace}");
  if (parts.length !== 2) {
    return template.replace("{namespace}", namespace);
  }

  return (
    <>
      {parts[0]}
      <span className="font-mono">{namespace}</span>
      {parts[1]}
    </>
  );
}
