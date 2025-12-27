import { useMemo } from "react";
import type { TimelineEvent } from "~/components/ui/timeline-visualization";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { useSmartQuery } from "./use-query";

// Hook for fetching timeline data
export function useTimelineData(patientId: string) {
  const { language } = useI18n();
  const mockT = useTranslations().dashboard.timeline.mockEvents;
  const mockTimelineEvents = useMemo<TimelineEvent[]>(
    () => [
      {
        id: "1",
        date: "2024-01-15T10:00:00Z",
        title: mockT.initialConsultation.title,
        description: mockT.initialConsultation.description,
        type: "milestone",
        status: "completed",
      },
      {
        id: "2",
        date: "2024-01-20T14:30:00Z",
        title: mockT.bloodWorkResults.title,
        description: mockT.bloodWorkResults.description,
        type: "biomarker",
        status: "completed",
      },
      {
        id: "3",
        date: "2024-02-01T09:00:00Z",
        title: mockT.mriScan.title,
        description: mockT.mriScan.description,
        type: "milestone",
        status: "completed",
      },
      {
        id: "4",
        date: "2024-02-05T16:00:00Z",
        title: mockT.treatmentPlanStarted.title,
        description: mockT.treatmentPlanStarted.description,
        type: "treatment",
        status: "completed",
      },
      {
        id: "5",
        date: "2024-02-15T11:00:00Z",
        title: mockT.progressReview.title,
        description: mockT.progressReview.description,
        type: "appointment",
        status: "completed",
      },
      {
        id: "6",
        date: "2024-03-01T13:30:00Z",
        title: mockT.biomarkerUpdate.title,
        description: mockT.biomarkerUpdate.description,
        type: "biomarker",
        status: "completed",
      },
      {
        id: "7",
        date: "2024-03-15T10:00:00Z",
        title: mockT.medicalDocumentUpload.title,
        description: mockT.medicalDocumentUpload.description,
        type: "document",
        status: "completed",
      },
      {
        id: "8",
        date: "2024-03-20T14:00:00Z",
        title: mockT.medicationInteractionAlert.title,
        description: mockT.medicationInteractionAlert.description,
        type: "alert",
        status: "completed",
      },
      {
        id: "9",
        date: "2024-04-01T09:30:00Z",
        title: mockT.followUpAppointment.title,
        description: mockT.followUpAppointment.description,
        type: "appointment",
        status: "upcoming",
      },
      {
        id: "10",
        date: "2024-04-15T00:00:00Z",
        title: mockT.newPrescription.title,
        description: mockT.newPrescription.description,
        type: "medication",
        status: "pending",
      },
    ],
    [mockT],
  );

  return useSmartQuery<TimelineEvent[]>({
    key: ["timeline", patientId, language],
    fetcher: async () => {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return mockTimelineEvents;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// Hook for filtered timeline data
export function useFilteredTimeline(
  patientId: string,
  filters?: {
    types?: string[];
    dateRange?: "all" | "3m" | "6m" | "1y";
    status?: string[];
  },
) {
  const { data: events = [], isLoading, error } = useTimelineData(patientId);

  const filteredEvents = useMemo(() => {
    let filtered = events;

    // Filter by types
    if (filters?.types && filters.types.length > 0) {
      filtered = filtered.filter((event) =>
        filters.types?.includes(event.type),
      );
    }

    // Filter by status
    if (filters?.status && filters.status.length > 0) {
      filtered = filtered.filter(
        (event) => event.status && filters.status?.includes(event.status),
      );
    }

    // Filter by date range
    if (filters?.dateRange && filters.dateRange !== "all") {
      const now = new Date();
      const startDate = new Date();

      switch (filters.dateRange) {
        case "3m":
          startDate.setMonth(now.getMonth() - 3);
          break;
        case "6m":
          startDate.setMonth(now.getMonth() - 6);
          break;
        case "1y":
          startDate.setFullYear(now.getFullYear() - 1);
          break;
      }

      filtered = filtered.filter((event) => {
        const eventDate = new Date(event.date);
        return eventDate >= startDate && eventDate <= now;
      });
    }

    return filtered.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  }, [events, filters]);

  return {
    events: filteredEvents,
    allEvents: events,
    isLoading,
    error,
  };
}

// Hook for timeline statistics
export function useTimelineStats(patientId: string) {
  const { data: events = [] } = useTimelineData(patientId);

  const stats = useMemo(() => {
    const now = new Date();
    const last30Days = new Date();
    last30Days.setDate(now.getDate() - 30);

    const last90Days = new Date();
    last90Days.setDate(now.getDate() - 90);

    const recentEvents = events.filter(
      (event) => new Date(event.date) >= last30Days,
    );
    const upcomingEvents = events.filter(
      (event) => event.status === "upcoming" && new Date(event.date) > now,
    );

    const eventsByType = events.reduce(
      (acc, event) => {
        acc[event.type] = (acc[event.type] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    const eventsByStatus = events.reduce(
      (acc, event) => {
        if (event.status) {
          acc[event.status] = (acc[event.status] || 0) + 1;
        }
        return acc;
      },
      {} as Record<string, number>,
    );

    const lastEvent = events.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    )[0];

    return {
      totalEvents: events.length,
      recentEvents: recentEvents.length,
      upcomingEvents: upcomingEvents.length,
      eventsByType,
      eventsByStatus,
      lastEvent,
      mostActiveType: Object.entries(eventsByType).sort(
        ([, a], [, b]) => b - a,
      )[0]?.[0],
    };
  }, [events]);

  return stats;
}
