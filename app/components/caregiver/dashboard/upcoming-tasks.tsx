import { CalendarIcon, ClockIcon } from "lucide-react";
import { Link } from "react-router";
import { Badge } from "~/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTranslations } from "~/lib/i18n/context";
import { supportPatientRoutes } from "~/lib/routes";
import type { SupportTaskItem } from "~/lib/types/support";

type TaskWithPatient = SupportTaskItem & {
  patientId: string;
  patientName: string;
};

export function UpcomingTasks({ tasks }: { tasks: TaskWithPatient[] }) {
  const translations = useTranslations();
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const t = translations.dashboard.caregiver.upcomingTasks;

  if (tasks.length === 0) {
    return (
      <Card className="border-border/70">
        <CardHeader>
          <CardTitle className="text-lg">{t.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-4 text-center text-muted-foreground text-sm">
            {t.empty}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/70 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 font-semibold text-lg">
          <CalendarIcon className="size-5 text-primary" />
          {t.title}
        </CardTitle>
        <p className="text-muted-foreground text-sm">{t.description}</p>
      </CardHeader>
      <CardContent className="px-0">
        <div className="divide-y divide-border/50">
          {tasks.map((task) => {
            const isDueToday =
              task.dueDate &&
              new Date(task.dueDate).toDateString() ===
                new Date().toDateString();

            return (
              <div
                key={task.id}
                className="p-4 transition-colors hover:bg-muted/5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-medium text-sm">
                      <Link
                        to={supportPatientRoutes.tasks(task.patientId)}
                        className="hover:underline"
                      >
                        {task.title}
                      </Link>
                    </p>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className="font-normal text-[10px] uppercase"
                      >
                        {task.patientName}
                      </Badge>
                      {task.dueDate && (
                        <span
                          className={`flex items-center gap-1 text-xs ${isDueToday ? "font-medium text-orange-600" : "text-muted-foreground"}`}
                        >
                          <ClockIcon className="size-3" />
                          {isDueToday
                            ? t.dueToday
                            : formatRelativeTime(task.dueDate)}
                        </span>
                      )}
                    </div>
                  </div>
                  <Badge
                    variant={
                      task.priority === "urgent"
                        ? "destructive"
                        : task.priority === "high"
                          ? "default"
                          : "secondary"
                    }
                    className="text-[10px] capitalize"
                  >
                    {task.priority}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
