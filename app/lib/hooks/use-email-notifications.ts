import type { NotificationPreference } from "~/lib/services/email-notifications.server";
import { useSmartMutation, useSmartQuery } from "./use-query";

// Hook for managing notification preferences
export function useNotificationPreferences() {
  const {
    data: preferences,
    isLoading,
    error,
    refetch,
  } = useSmartQuery<NotificationPreference>({
    key: ["notification-preferences"],
    fetcher: async () => {
      const response = await fetch("/api/notifications/preferences");
      if (!response.ok) {
        throw new Error(response.statusText || String(response.status));
      }
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  const updatePreferences = useSmartMutation<
    NotificationPreference,
    NotificationPreference
  >({
    mutationFn: async (newPreferences) => {
      const response = await fetch("/api/notifications/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPreferences),
      });

      if (!response.ok) {
        throw new Error(response.statusText || String(response.status));
      }
      return response.json();
    },
    onSuccess: () => {
      refetch();
    },
  });

  return {
    preferences,
    isLoading,
    error,
    updatePreferences,
    refetch,
  };
}

// Hook for email notification history
export function useEmailNotifications(options?: {
  status?: "sent" | "failed" | "pending" | "cancelled";
  limit?: number;
  offset?: number;
}) {
  const queryParams = new URLSearchParams();
  if (options?.status) queryParams.set("status", options.status);
  if (options?.limit) queryParams.set("limit", String(options.limit));
  if (options?.offset) queryParams.set("offset", String(options.offset));

  return useSmartQuery<{
    notifications: EmailNotification[];
    total: number;
  }>({
    key: ["email-notifications", queryParams.toString()],
    fetcher: async () => {
      const response = await fetch(`/api/notifications?${queryParams}`);
      if (!response.ok) {
        throw new Error(response.statusText || String(response.status));
      }
      return response.json();
    },
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

// Hook for testing email notifications
export function useTestEmail() {
  return useSmartMutation<
    void,
    {
      template: string;
      data: Record<string, unknown>;
    }
  >({
    mutationFn: async ({ template, data }) => {
      const response = await fetch("/api/notifications/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template, data }),
      });

      if (!response.ok) {
        throw new Error(response.statusText || String(response.status));
      }
    },
  });
}

// Types
export interface EmailNotification {
  id: string;
  to: string;
  subject: string;
  template: string;
  status: "sent" | "failed" | "pending" | "cancelled";
  sentAt?: string;
  createdAt: string;
  lastError?: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  description: string;
  category: "transactional" | "marketing" | "alert";
  variables: Array<{
    name: string;
    description: string;
    required: boolean;
  }>;
}

// Hook for getting available email templates
export function useEmailTemplates() {
  return useSmartQuery<EmailTemplate[]>({
    key: ["email-templates"],
    fetcher: async () => {
      const response = await fetch("/api/notifications/templates");
      if (!response.ok) {
        throw new Error(response.statusText || String(response.status));
      }
      return response.json();
    },
    staleTime: 30 * 60 * 1000, // 30 minutes
  });
}

// Hook for notification statistics
export function useNotificationStats() {
  return useSmartQuery<{
    sent: number;
    failed: number;
    pending: number;
    delivered: number;
    total: number;
    recentActivity: Array<{
      date: string;
      sent: number;
      failed: number;
    }>;
  }>({
    key: ["notification-stats"],
    fetcher: async () => {
      const response = await fetch("/api/notifications/stats");
      if (!response.ok) {
        throw new Error(response.statusText || String(response.status));
      }
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
