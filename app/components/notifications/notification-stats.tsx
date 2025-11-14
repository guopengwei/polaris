import {
  BarChart3Icon,
  CheckCircleIcon,
  ClockIcon,
  MailIcon,
  TrendingUpIcon,
  XCircleIcon,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Progress } from "~/components/ui/progress";
import { useNotificationStats } from "~/lib/hooks/use-email-notifications";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

interface NotificationStatsProps {
  userId: string;
  className?: string;
}

export function NotificationStats({
  userId: _userId,
  className,
}: NotificationStatsProps) {
  const { data: stats, isLoading, error } = useNotificationStats();
  const t =
    useTranslations().dashboard.settings?.pages.notifications?.components
      ?.stats;

  if (error) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-red-600">
            {t?.errorTitle ?? "Error"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            {t?.errorDescription ?? "Failed to load notification statistics."}
          </p>
        </CardContent>
      </Card>
    );
  }

  const successRate = stats ? (stats.delivered / stats.total) * 100 : 0;
  const failureRate = stats ? (stats.failed / stats.total) * 100 : 0;

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4",
        className,
      )}
    >
      {/* Total Sent */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="font-medium text-sm">
            {t?.cards.totalTitle ?? "Total Sent"}
          </CardTitle>
          <MailIcon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="font-bold text-2xl">{stats?.total || 0}</div>
          <p className="text-muted-foreground text-xs">
            {t?.cards.totalSubtitle ?? "All time email notifications"}
          </p>
        </CardContent>
      </Card>

      {/* Successfully Delivered */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="font-medium text-sm">
            {t?.cards.deliveredTitle ?? "Delivered"}
          </CardTitle>
          <CheckCircleIcon className="h-4 w-4 text-green-600" />
        </CardHeader>
        <CardContent>
          <div className="font-bold text-2xl text-green-600">
            {stats?.delivered || 0}
          </div>
          <p className="text-muted-foreground text-xs">
            {(t?.cards.deliveredSubtitle ?? "{rate}% success rate").replace(
              "{rate}",
              successRate.toFixed(1),
            )}
          </p>
          <Progress value={successRate} className="mt-2" />
        </CardContent>
      </Card>

      {/* Failed */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="font-medium text-sm">
            {t?.cards.failedTitle ?? "Failed"}
          </CardTitle>
          <XCircleIcon className="h-4 w-4 text-red-600" />
        </CardHeader>
        <CardContent>
          <div className="font-bold text-2xl text-red-600">
            {stats?.failed || 0}
          </div>
          <p className="text-muted-foreground text-xs">
            {(t?.cards.failedSubtitle ?? "{rate}% failure rate").replace(
              "{rate}",
              failureRate.toFixed(1),
            )}
          </p>
          <Progress
            value={failureRate}
            className="mt-2"
            indicatorColor="bg-red-500"
          />
        </CardContent>
      </Card>

      {/* Pending */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="font-medium text-sm">
            {t?.cards.pendingTitle ?? "Pending"}
          </CardTitle>
          <ClockIcon className="h-4 w-4 text-yellow-600" />
        </CardHeader>
        <CardContent>
          <div className="font-bold text-2xl text-yellow-600">
            {stats?.pending || 0}
          </div>
          <p className="text-muted-foreground text-xs">
            {t?.cards.pendingSubtitle ?? "Awaiting delivery"}
          </p>
        </CardContent>
      </Card>

      {/* Recent Activity Chart */}
      <Card className="md:col-span-2 lg:col-span-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3Icon className="h-5 w-5" />
            {t?.activity.title ?? "Recent Activity"}
          </CardTitle>
          <CardDescription>
            {t?.activity.description ??
              "Email notification activity over the last 7 days"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="h-64 w-full animate-pulse rounded bg-muted" />
          ) : stats?.recentActivity && stats.recentActivity.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  {t?.activity.legendDaily ?? "Daily Activity"}
                </span>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <div className="h-3 w-3 rounded-full bg-green-500" />
                    <span>{t?.activity.legendSent ?? "Sent"}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="h-3 w-3 rounded-full bg-red-500" />
                    <span>{t?.activity.legendFailed ?? "Failed"}</span>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                {stats.recentActivity.map((activity) => {
                  const total = activity.sent + activity.failed;
                  const successPercentage =
                    total > 0 ? (activity.sent / total) * 100 : 0;

                  return (
                    <div
                      key={`${activity.date}-${activity.sent}-${activity.failed}`}
                      className="flex items-center gap-4"
                    >
                      <div className="w-20 text-muted-foreground text-sm">
                        {new Date(activity.date).toLocaleDateString()}
                      </div>
                      <div className="flex-1">
                        <div className="mb-1 flex items-center gap-2">
                          <Progress
                            value={successPercentage}
                            className="flex-1"
                          />
                          <span className="min-w-12 text-muted-foreground text-sm">
                            {total}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1 text-green-600 text-xs">
                            <CheckCircleIcon className="h-3 w-3" />
                            {activity.sent}
                          </div>
                          {activity.failed > 0 && (
                            <div className="flex items-center gap-1 text-red-600 text-xs">
                              <XCircleIcon className="h-3 w-3" />
                              {activity.failed}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-muted-foreground">
              <div className="text-center">
                <BarChart3Icon className="mx-auto mb-4 h-12 w-12 opacity-50" />
                <p>{t?.activity.emptyTitle ?? "No recent activity"}</p>
                <p className="text-sm">
                  {t?.activity.emptySubtitle ??
                    "Your notification activity will appear here"}
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <Card className="md:col-span-2 lg:col-span-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUpIcon className="h-5 w-5" />
            {t?.quick.title ?? "Performance Metrics"}
          </CardTitle>
          <CardDescription>
            {t?.quick.description ?? "Email delivery performance indicators"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="text-center">
              <div className="font-bold text-2xl text-green-600">
                {successRate.toFixed(1)}%
              </div>
              <p className="text-muted-foreground text-sm">
                {t?.quick.successRate ?? "Delivery Success Rate"}
              </p>
            </div>
            <div className="text-center">
              <div className="font-bold text-2xl text-blue-600">
                {stats?.delivered && stats?.total
                  ? Math.round(
                      (stats.delivered /
                        Math.max(
                          ...stats.recentActivity.map((d) => d.sent + d.failed),
                        )) *
                        10,
                    ) / 10
                  : 0}
                {t?.quick.perDaySuffix ?? "/day"}
              </div>
              <p className="text-muted-foreground text-sm">
                {t?.quick.avgDaily ?? "Average Daily Emails"}
              </p>
            </div>
            <div className="text-center">
              <div className="font-bold text-2xl text-purple-600">
                {failureRate > 0
                  ? (t?.quick.healthNeedsAttention ?? "Needs Attention")
                  : (t?.quick.healthGood ?? "Good")}
              </div>
              <p className="text-muted-foreground text-sm">
                {t?.quick.systemHealth ?? "System Health"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
