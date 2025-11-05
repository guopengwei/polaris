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

interface NotificationHistoryProps {
  userId: string;
  className?: string;
}

type HistoryStatusFilter = "all" | "sent" | "failed" | "pending" | "cancelled";

export function NotificationHistory({
  userId: _userId,
  className,
}: NotificationHistoryProps) {
  const [statusFilter, setStatusFilter] = useState<HistoryStatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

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

    return (
      <Badge variant={variants[status as keyof typeof variants] || "outline"}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  if (error) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-red-600">Error</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Failed to load notification history.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MailIcon className="h-5 w-5" />
              Email History
            </CardTitle>
            <CardDescription>
              View your email notification history and delivery status
            </CardDescription>
          </div>
          <div className="text-muted-foreground text-sm">
            {data?.total || 0} total notifications
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <Input
              placeholder="Search notifications..."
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
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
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
            <p>No notifications found</p>
            <p className="text-sm">
              {searchQuery || statusFilter !== "all"
                ? "Try adjusting your filters"
                : "You'll see your email notifications here once they're sent"}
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
              Load More (Coming Soon)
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

  const formatDate = (dateString: string) => {
    try {
      return format(parseISO(dateString), "MMM d, yyyy 'at' h:mm a");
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
            <span>To: {notification.to}</span>
            <span>•</span>
            <span>
              {notification.sentAt
                ? `Sent ${formatDate(notification.sentAt)}`
                : `Created ${formatDate(notification.createdAt)}`}
            </span>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? "Show Less" : "Show More"}
        </Button>
      </div>

      {isExpanded && (
        <div className="space-y-2 border-t pt-3">
          <div className="text-sm">
            <strong>Notification ID:</strong> {notification.id}
          </div>
          {notification.lastError && (
            <div className="text-red-600 text-sm">
              <strong>Error:</strong> {notification.lastError}
            </div>
          )}
          <div className="text-muted-foreground text-sm">
            <strong>Template:</strong> {notification.id.split("-")[0]}
          </div>
        </div>
      )}
    </div>
  );
}
