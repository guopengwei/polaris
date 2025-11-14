import { format, parseISO } from "date-fns";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  ClockIcon,
  MailIcon,
  XCircleIcon,
} from "lucide-react";
import { useState } from "react";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { useEmailNotifications } from "~/lib/hooks/use-email-notifications";
import { useI18n, useTranslations } from "~/lib/i18n/context";

interface NotificationHistoryProps {
  userId: string;
  className?: string;
}

type HistoryStatusFilter = "all" | "sent" | "failed" | "pending" | "cancelled";

export function NotificationHistory({
  userId: _userId,
  className,
}: NotificationHistoryProps) {
  const { language } = useI18n();
  const [statusFilter, setStatusFilter] = useState<HistoryStatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const t =
    useTranslations().dashboard.settings?.pages.notifications?.components
      ?.history;

  const { data, isLoading, error } = useEmailNotifications({
    status: statusFilter === "all" ? undefined : statusFilter,
    limit: 50,
  });

  const filteredNotifications =
    data?.notifications?.filter(
      (notification) =>
        notification.subject
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        notification.to.toLowerCase().includes(searchQuery.toLowerCase()),
    ) || [];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "sent":
        return <CheckCircleIcon className="h-4 w-4 text-green-600" />;
      case "failed":
        return <XCircleIcon className="h-4 w-4 text-red-600" />;
      case "pending":
        return <ClockIcon className="h-4 w-4 text-yellow-600" />;
      default:
        return <AlertCircleIcon className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      sent: "default" as const,
      failed: "destructive" as const,
      pending: "secondary" as const,
      cancelled: "outline" as const,
    };

    const label =
      status === "sent"
        ? t?.filterSent ?? "Sent"
        : status === "failed"
          ? t?.filterFailed ?? "Failed"
          : status === "pending"
            ? t?.filterPending ?? "Pending"
            : status === "cancelled"
              ? t?.filterCancelled ?? "Cancelled"
              : status.charAt(0).toUpperCase() + status.slice(1);

    return (
      <Badge variant={variants[status as keyof typeof variants] || "outline"}>
        {label}
      </Badge>
    );
  };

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
            {t?.errorDescription ?? "Failed to load notification history."}
          </p>
        </CardContent>
      </Card>
    );
  }

  const localeTag =
    language === "en"
      ? "en-US"
      : language === "zh"
        ? "zh-CN"
        : language === "fr"
          ? "fr-FR"
          : language === "de"
            ? "de-DE"
            : language === "ja"
              ? "ja-JP"
              : language === "ko"
                ? "ko-KR"
                : language === "id"
                  ? "id-ID"
                  : language === "ms"
                    ? "ms-MY"
                    : language === "th"
                      ? "th-TH"
                      : language === "vi"
                        ? "vi-VN"
                        : language === "ar"
                          ? "ar-SA"
                          : "en-US";

  const fmtDateTime = (date: Date) =>
    new Intl.DateTimeFormat(localeTag, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MailIcon className="h-5 w-5" />
              {t?.headerTitle ?? "Email History"}
            </CardTitle>
            <CardDescription>
              {t?.headerDescription ??
                "View your email notification history and delivery status"}
            </CardDescription>
          </div>
          <div className="text-muted-foreground text-sm">
            {(t?.totalTemplate ?? "{count} total notifications").replace(
              "{count}",
              String(data?.total || 0),
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <Input
              placeholder={t?.searchPlaceholder ?? "Search notifications..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(value) =>
              setStatusFilter(value as HistoryStatusFilter)
            }
          >
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue
                placeholder={t?.statusPlaceholder ?? "Filter by status"}
              />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t?.filterAll ?? "All Status"}</SelectItem>
              <SelectItem value="sent">{t?.filterSent ?? "Sent"}</SelectItem>
              <SelectItem value="failed">{t?.filterFailed ?? "Failed"}</SelectItem>
              <SelectItem value="pending">
                {t?.filterPending ?? "Pending"}
              </SelectItem>
              <SelectItem value="cancelled">
                {t?.filterCancelled ?? "Cancelled"}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Notification List */}
        {isLoading ? (
          <div className="space-y-3">
            {[
              "skeleton-1",
              "skeleton-2",
              "skeleton-3",
              "skeleton-4",
              "skeleton-5",
            ].map((key) => (
              <div
                key={key}
                className="h-20 w-full animate-pulse rounded bg-muted"
              />
            ))}
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground">
            <MailIcon className="mx-auto mb-4 h-12 w-12 opacity-50" />
            <p>{t?.emptyTitle ?? "No notifications found"}</p>
            <p className="text-sm">
              {searchQuery || statusFilter !== "all"
                ? t?.emptyAdjustFilters ?? "Try adjusting your filters"
                : t?.emptyWillAppear ??
                  "You'll see your email notifications here once they're sent"}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredNotifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                getStatusIcon={getStatusIcon}
                getStatusBadge={getStatusBadge}
              />
            ))}
          </div>
        )}

        {/* Load More */}
        {data && data.notifications.length < data.total && (
          <div className="pt-4 text-center">
            <Button variant="outline" disabled>
              {t?.loadMore ?? "Load More (Coming Soon)"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface NotificationItemProps {
  notification: {
    id: string;
    to: string;
    subject: string;
    status: string;
    sentAt?: string;
    createdAt: string;
    lastError?: string;
  };
  getStatusIcon: (status: string) => React.ReactNode;
  getStatusBadge: (status: string) => React.ReactNode;
}

function NotificationItem({
  notification,
  getStatusIcon,
  getStatusBadge,
}: NotificationItemProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const t =
    useTranslations().dashboard.settings?.pages.notifications?.components
      ?.history;
  const { language } = useI18n();

  const localeTag =
    language === "en"
      ? "en-US"
      : language === "zh"
        ? "zh-CN"
        : language === "fr"
          ? "fr-FR"
          : language === "de"
            ? "de-DE"
            : language === "ja"
              ? "ja-JP"
              : language === "ko"
                ? "ko-KR"
                : language === "id"
                  ? "id-ID"
                  : language === "ms"
                    ? "ms-MY"
                    : language === "th"
                      ? "th-TH"
                      : language === "vi"
                        ? "vi-VN"
                        : language === "ar"
                          ? "ar-SA"
                          : "en-US";

  const formatDate = (dateString: string) => {
    try {
      return new Intl.DateTimeFormat(localeTag, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(parseISO(dateString));
    } catch {
      return dateString;
    }
  };

  return (
    <div className="space-y-3 rounded-lg border p-4 transition-colors hover:bg-muted/50">
      <div className="flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-center gap-2">
            {getStatusIcon(notification.status)}
            <h3 className="truncate font-medium">{notification.subject}</h3>
            {getStatusBadge(notification.status)}
          </div>
          <div className="flex flex-col gap-2 text-muted-foreground text-sm sm:flex-row sm:items-center">
            <span>
              {(t?.item.toPrefix ?? "To: ") + notification.to}
            </span>
            <span>•</span>
            <span>
              {notification.sentAt
                ? (t?.item.sentTemplate ?? "Sent {date}").replace(
                    "{date}",
                    formatDate(notification.sentAt),
                  )
                : (t?.item.createdTemplate ?? "Created {date}").replace(
                    "{date}",
                    formatDate(notification.createdAt),
                  )}
            </span>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded
            ? t?.item.showLess ?? "Show Less"
            : t?.item.showMore ?? "Show More"}
        </Button>
      </div>

      {isExpanded && (
        <div className="space-y-2 border-t pt-3">
          <div className="text-sm">
            <strong>{t?.item.idLabel ?? "Notification ID:"}</strong>{" "}
            {notification.id}
          </div>
          {notification.lastError && (
            <div className="text-red-600 text-sm">
              <strong>{t?.item.errorLabel ?? "Error:"}</strong>{" "}
              {notification.lastError}
            </div>
          )}
          <div className="text-muted-foreground text-sm">
            <strong>{t?.item.templateLabel ?? "Template:"}</strong>{" "}
            {notification.id.split("-")[0]}
          </div>
        </div>
      )}
    </div>
  );
}
