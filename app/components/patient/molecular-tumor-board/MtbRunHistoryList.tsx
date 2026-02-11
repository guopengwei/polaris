import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { ScrollArea } from "~/components/ui/scroll-area";
import { StatusBadge } from "~/components/ui/status-badge";
import { cn } from "~/lib/utils";

type MtbRunHistoryStatus = "queued" | "processing" | "failed" | "completed";

export type MtbRunHistoryTask = {
  taskId: string;
  status: MtbRunHistoryStatus;
  queuedAt: string;
  reportMarkdown: string | null;
};

export function MtbRunHistoryList({
  title,
  description,
  emptyLabel,
  readyLabel,
  tasks,
  selectedTaskId,
  statusLabels,
  resolveRunLabel,
  onSelectTask,
}: {
  title: string;
  description: string;
  emptyLabel: string;
  readyLabel: string;
  tasks: MtbRunHistoryTask[];
  selectedTaskId: string | null;
  statusLabels: {
    queued: string;
    processing: string;
    failed: string;
    completed: string;
  };
  resolveRunLabel: (task: MtbRunHistoryTask) => string;
  onSelectTask: (taskId: string) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {tasks.length === 0 ? (
          <p className="text-muted-foreground text-sm">{emptyLabel}</p>
        ) : (
          <ScrollArea className="max-h-72">
            <div className="space-y-2 pr-3">
              {tasks.map((task) => {
                const isSelected = selectedTaskId === task.taskId;
                const statusLabel =
                  task.status === "queued"
                    ? statusLabels.queued
                    : task.status === "processing"
                      ? statusLabels.processing
                      : task.status === "failed"
                        ? statusLabels.failed
                        : statusLabels.completed;

                return (
                  <button
                    key={task.taskId}
                    type="button"
                    onClick={() => onSelectTask(task.taskId)}
                    className={cn(
                      "w-full rounded-lg border p-3 text-left transition-colors",
                      isSelected
                        ? "border-primary/40 bg-primary/5"
                        : "border-border bg-background hover:bg-muted/30",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <p className="font-medium text-sm">
                          {resolveRunLabel(task)}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {new Date(task.queuedAt).toLocaleString()}
                        </p>
                      </div>
                      <StatusBadge
                        status={task.status}
                        pulse={
                          task.status === "queued" ||
                          task.status === "processing"
                        }
                      >
                        {statusLabel}
                      </StatusBadge>
                    </div>
                    {task.reportMarkdown ? (
                      <p className="mt-2 text-muted-foreground text-xs">
                        {readyLabel}
                      </p>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
