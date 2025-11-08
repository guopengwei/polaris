import { useState, useMemo } from "react";
import { format, parseISO, isWithinInterval, differenceInDays } from "date-fns";
import { motion } from "framer-motion";
import {
  CalendarIcon,
  FileTextIcon,
  ActivityIcon,
  AlertCircleIcon,
  CheckCircleIcon,
  ClockIcon,
  FilterIcon,
  DownloadIcon,
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { cn } from "~/lib/utils";
import { staggerContainer, staggerItem } from "~/lib/motion/patterns";

export interface TimelineEvent {
  id: string;
  date: string;
  title: string;
  description?: string;
  type: "milestone" | "document" | "biomarker" | "appointment" | "treatment" | "alert" | "medication";
  status?: "completed" | "pending" | "cancelled" | "upcoming";
  metadata?: {
    value?: string | number;
    unit?: string;
    trend?: "up" | "down" | "stable";
    documentId?: string;
    appointmentId?: string;
    severity?: "low" | "medium" | "high";
  };
}

interface TimelineVisualizationProps {
  events: TimelineEvent[];
  className?: string;
  onEventClick?: (event: TimelineEvent) => void;
  initialFilter?: string[];
  showFilters?: boolean;
  exportable?: boolean;
}

export function TimelineVisualization({
  events,
  className,
  onEventClick,
  initialFilter = [],
  showFilters = true,
  exportable = true,
}: TimelineVisualizationProps) {
  const [selectedTypes, setSelectedTypes] = useState<string[]>(initialFilter);
  const [dateRange, setDateRange] = useState<"all" | "3m" | "6m" | "1y">("all");

  // Filter events based on selected types and date range
  const filteredEvents = useMemo(() => {
    let filtered = events;

    // Filter by type
    if (selectedTypes.length > 0) {
      filtered = filtered.filter(event => selectedTypes.includes(event.type));
    }

    // Filter by date range
    if (dateRange !== "all") {
      const now = new Date();
      const startDate = new Date();

      switch (dateRange) {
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

      filtered = filtered.filter(event => {
        const eventDate = parseISO(event.date);
        return isWithinInterval(eventDate, { start: startDate, end: now });
      });
    }

    // Sort by date (newest first)
    return filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [events, selectedTypes, dateRange]);

  // Event type configurations
  const eventTypes = {
    milestone: { icon: CalendarIcon, color: "bg-blue-100 text-blue-800 border-blue-200" },
    document: { icon: FileTextIcon, color: "bg-green-100 text-green-800 border-green-200" },
    biomarker: { icon: ActivityIcon, color: "bg-purple-100 text-purple-800 border-purple-200" },
    appointment: { icon: ClockIcon, color: "bg-yellow-100 text-yellow-800 border-yellow-200" },
    treatment: { icon: CheckCircleIcon, color: "bg-teal-100 text-teal-800 border-teal-200" },
    alert: { icon: AlertCircleIcon, color: "bg-red-100 text-red-800 border-red-200" },
    medication: { icon: FileTextIcon, color: "bg-indigo-100 text-indigo-800 border-indigo-200" },
  };

  // Get available event types from data
  const availableTypes = useMemo(() => {
    const types = new Set(events.map(event => event.type));
    return Array.from(types);
  }, [events]);

  // Export timeline data
  const exportTimeline = () => {
    const csvContent = [
      ["Date", "Type", "Title", "Description", "Status"],
      ...filteredEvents.map(event => [
        format(parseISO(event.date), "yyyy-MM-dd"),
        event.type,
        event.title,
        event.description || "",
        event.status || "",
      ]),
    ].map(row => row.join(",")).join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `patient-timeline-${format(new Date(), "yyyy-MM-dd")}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Patient Journey Timeline</CardTitle>
          <div className="flex items-center gap-2">
            {showFilters && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2">
                    <FilterIcon className="h-4 w-4" />
                    Filter ({selectedTypes.length || "All"})
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {availableTypes.map(type => (
                    <DropdownMenuItem
                      key={type}
                      onClick={() => {
                        setSelectedTypes(prev =>
                          prev.includes(type)
                            ? prev.filter(t => t !== type)
                            : [...prev, type]
                        );
                      }}
                      className="gap-2"
                    >
                      <div className={cn(
                        "w-4 h-4 rounded",
                        selectedTypes.includes(type) ? "bg-primary" : "bg-muted"
                      )} />
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  {dateRange === "all" ? "All Time" : dateRange}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => setDateRange("all")}>All Time</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDateRange("3m")}>Last 3 Months</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDateRange("6m")}>Last 6 Months</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDateRange("1y")}>Last Year</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {exportable && (
              <Button variant="outline" size="sm" onClick={exportTimeline} className="gap-2">
                <DownloadIcon className="h-4 w-4" />
                Export
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {filteredEvents.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <CalendarIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No timeline events found for the selected filters.</p>
          </div>
        ) : (
          <div className="relative">
            {/* Timeline line - animated */}
            <motion.div
              className="absolute left-6 top-0 bottom-0 w-0.5 bg-border"
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              style={{ transformOrigin: "top" }}
            />

            {/* Timeline events */}
            <motion.div
              className="space-y-6"
              variants={staggerContainer({ staggerChildren: 0.1, delayChildren: 0.3 })}
              initial="hidden"
              animate="show"
            >
              {filteredEvents.map((event, index) => {
                const eventConfig = eventTypes[event.type];
                const Icon = eventConfig.icon;
                const eventDate = parseISO(event.date);
                const daysAgo = differenceInDays(new Date(), eventDate);

                return (
                  <motion.div
                    key={event.id}
                    className="relative flex items-start gap-4 group"
                    variants={staggerItem}
                  >
                    {/* Timeline dot - animated */}
                    <motion.div
                      className={cn(
                        "relative z-10 flex items-center justify-center w-12 h-12 rounded-full border-2 bg-background transition-colors",
                        eventConfig.color
                      )}
                      whileHover={{ scale: 1.1 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    >
                      <Icon className="h-5 w-5" />
                    </motion.div>

                    {/* Event content */}
                    <div className="flex-1 min-w-0 pb-6">
                      <motion.div
                        className={cn(
                          "flex items-start justify-between p-4 rounded-lg border transition-colors cursor-pointer",
                          "hover:bg-muted/50",
                          event.status === "cancelled" && "opacity-60",
                          event.status === "upcoming" && "border-dashed"
                        )}
                        onClick={() => onEventClick?.(event)}
                        whileHover={{
                          y: -4,
                          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)"
                        }}
                        whileTap={{ scale: 0.98 }}
                        transition={{ type: "spring", stiffness: 300, damping: 24 }}
                      >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold truncate">{event.title}</h3>
                          {event.status && (
                            <Badge variant={event.status === "completed" ? "default" : "secondary"}>
                              {event.status}
                            </Badge>
                          )}
                        </div>

                        {event.description && (
                          <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                            {event.description}
                          </p>
                        )}

                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <CalendarIcon className="h-3 w-3" />
                            {format(eventDate, "MMM d, yyyy")}
                          </span>
                          <span>{daysAgo === 0 ? "Today" : `${daysAgo} days ago`}</span>

                          {event.metadata?.value && (
                            <span className="flex items-center gap-1">
                              <ActivityIcon className="h-3 w-3" />
                              {event.metadata.value} {event.metadata.unit}
                              {event.metadata.trend && (
                                <span className={cn(
                                  "ml-1",
                                  event.metadata.trend === "up" && "text-green-600",
                                  event.metadata.trend === "down" && "text-red-600"
                                )}>
                                  {event.metadata.trend === "up" ? "↑" : event.metadata.trend === "down" ? "↓" : "→"}
                                </span>
                              )}
                            </span>
                          )}

                          {event.metadata?.severity && (
                            <Badge variant={event.metadata.severity === "high" ? "destructive" : "secondary"} className="text-xs">
                              {event.metadata.severity}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </motion.div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Compact timeline version for dashboards
interface CompactTimelineProps {
  events: TimelineEvent[];
  maxItems?: number;
  className?: string;
}

export function CompactTimeline({ events, maxItems = 5, className }: CompactTimelineProps) {
  const sortedEvents = events
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, maxItems);

  const eventTypes = {
    milestone: { icon: CalendarIcon, color: "text-blue-600" },
    document: { icon: FileTextIcon, color: "text-green-600" },
    biomarker: { icon: ActivityIcon, color: "text-purple-600" },
    appointment: { icon: ClockIcon, color: "text-yellow-600" },
    treatment: { icon: CheckCircleIcon, color: "text-teal-600" },
    alert: { icon: AlertCircleIcon, color: "text-red-600" },
    medication: { icon: FileTextIcon, color: "text-indigo-600" },
  };

  return (
    <div className={cn("space-y-3", className)}>
      {sortedEvents.map((event) => {
        const eventConfig = eventTypes[event.type];
        const Icon = eventConfig.icon;
        const eventDate = parseISO(event.date);

        return (
          <div key={event.id} className="flex items-start gap-3">
            <Icon className={cn("h-4 w-4 mt-0.5 flex-shrink-0", eventConfig.color)} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{event.title}</p>
              <p className="text-xs text-muted-foreground">
                {format(eventDate, "MMM d, yyyy")}
              </p>
            </div>
          </div>
        );
      })}

      {events.length > maxItems && (
        <p className="text-xs text-muted-foreground text-center pt-2">
          +{events.length - maxItems} more events
        </p>
      )}
    </div>
  );
}