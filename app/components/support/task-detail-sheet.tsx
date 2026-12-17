import { ClockIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Separator } from "~/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "~/components/ui/sheet";
import { Textarea } from "~/components/ui/textarea";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTaskTimeZone } from "~/lib/hooks/use-task-time-zone";
import { supportPatientRoutes } from "~/lib/routes";
import { formatTaskDueDateInput } from "~/lib/task-due-date";
import { matchesTaskReceipt, type TaskMutationReceipt } from "~/lib/task-state";
import type {
  SupportTaskColumnValue,
  SupportTaskItem,
} from "~/lib/types/support";
import { SUPPORT_TASK_PRIORITIES } from "~/lib/types/support";
import type { TaskActivityLoaderData } from "~/routes/dashboard/support.patients.$patientId/tasks.$taskId.activity";
import {
  priorityVariant,
  type TaskBoardTranslations,
  translateError,
} from "./task-board-presentation";

type TaskDetailSheetProps = {
  detail: {
    task: SupportTaskItem;
    columnId: SupportTaskColumnValue;
    columnTitle: string;
  } | null;
  canManage: boolean;
  patientId?: string;
  onClose: () => void;
};

export function TaskDetailSheet({
  detail,
  canManage,
  patientId,
  onClose,
  t,
  priorityLabels,
}: TaskDetailSheetProps & {
  t: TaskBoardTranslations;
  priorityLabels: Record<SupportTaskItem["priority"], string>;
}) {
  const fetcher = useFetcher<{
    receipt?: TaskMutationReceipt;
    error?: string;
  }>();
  const [operationId, setOperationId] = useState<string | null>(null);
  const activityFetcher = useFetcher<TaskActivityLoaderData>();
  const task = detail?.task ?? null;
  const isOpen = Boolean(task);
  const timeZone = useTaskTimeZone();
  const dueDateInput = formatTaskDueDateInput(task?.dueDate ?? null, timeZone);
  const isSaving = fetcher.state !== "idle";
  const formatRelativeTime = useRelativeTimeFormatter();

  const formatRelative = (value: string) => {
    const timestamp = Date.parse(value);
    if (Number.isNaN(timestamp)) {
      return t.relativeFallback;
    }
    return formatRelativeTime(value);
  };

  // Load activity when task changes
  useEffect(() => {
    if (task && patientId) {
      activityFetcher.load(
        supportPatientRoutes.taskActivity(patientId, task.id),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task?.id, patientId, activityFetcher.load, task]);

  useEffect(() => {
    const receipt = fetcher.data?.receipt;
    if (
      fetcher.state === "idle" &&
      patientId &&
      task &&
      matchesTaskReceipt(receipt, {
        intent: "update-task",
        operationId,
        patientId,
        taskId: task.id,
      })
    ) {
      setOperationId(null);
      onClose();
    }
  }, [fetcher.state, fetcher.data, onClose, operationId, patientId, task]);

  const summary = task ? (
    <div className="rounded-xl border border-border/60 bg-muted/30 p-3 text-sm">
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">{t.summary.lane}</span>
        <span className="font-semibold">
          {detail?.columnTitle ?? t.lanes.tasks}
        </span>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-muted-foreground">{t.summary.assignee}</span>
        <span className="font-medium">
          {task.assignee?.name ?? t.unassigned}
        </span>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-muted-foreground">{t.summary.dueDate}</span>
        <span className="font-medium">
          {task.dueDate ? formatRelative(task.dueDate) : t.summary.notSet}
        </span>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-muted-foreground">{t.summary.priority}</span>
        <Badge variant={priorityVariant[task.priority]}>
          {priorityLabels[task.priority]}
        </Badge>
      </div>
    </div>
  ) : null;

  const titleFieldId = task ? `${task.id}-detail-title` : "";
  const priorityFieldId = task ? `${task.id}-detail-priority` : "";
  const dueDateFieldId = task ? `${task.id}-detail-due` : "";
  const descriptionFieldId = task ? `${task.id}-detail-description` : "";

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="flex h-full flex-col gap-0 sm:max-w-lg"
      >
        {task ? (
          <>
            <SheetHeader className="gap-1 border-border/60 border-b pb-4">
              <SheetTitle>{task.title}</SheetTitle>
              <SheetDescription>
                {detail?.columnTitle
                  ? t.form.currentlyIn.replace("{column}", detail.columnTitle)
                  : t.form.title}
              </SheetDescription>
            </SheetHeader>
            <div className="flex flex-1 flex-col overflow-hidden">
              {canManage ? (
                <fetcher.Form
                  method="post"
                  className="flex flex-1 flex-col"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (isSaving) return;
                    const id = crypto.randomUUID();
                    const formData = new FormData(event.currentTarget);
                    formData.set("operationId", id);
                    const editedDueDate = formData.get("dueDate");
                    if (
                      typeof editedDueDate === "string" &&
                      editedDueDate !== dueDateInput
                    ) {
                      formData.set(
                        "dueDateAction",
                        editedDueDate ? "set" : "clear",
                      );
                      formData.set("dueDateZone", timeZone);
                    } else {
                      // A title/priority edit must not rewrite the saved instant,
                      // including old seconds or a minute in a DST fold.
                      formData.delete("dueDate");
                    }
                    setOperationId(id);
                    void fetcher.submit(formData, { method: "post" });
                  }}
                >
                  <input type="hidden" name="_intent" value="update-task" />
                  <input type="hidden" name="taskId" value={task.id} />
                  <div className="space-y-4 overflow-y-auto p-4">
                    {summary}
                    <div className="space-y-2">
                      <Label htmlFor={titleFieldId}>{t.form.titleLabel}</Label>
                      <Input
                        id={titleFieldId}
                        name="title"
                        defaultValue={task.title}
                        required
                        disabled={isSaving}
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor={priorityFieldId}>
                          {t.form.priorityLabel}
                        </Label>
                        <Select
                          name="priority"
                          defaultValue={task.priority}
                          disabled={isSaving}
                        >
                          <SelectTrigger id={priorityFieldId}>
                            <SelectValue
                              placeholder={t.form.selectPriorityPlaceholder}
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {SUPPORT_TASK_PRIORITIES.map((value) => (
                              <SelectItem key={value} value={value}>
                                {priorityLabels[value]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={dueDateFieldId}>
                          {t.form.dueDateLabel}
                        </Label>
                        <Input
                          id={dueDateFieldId}
                          key={`${task.id}:${timeZone}:${task.dueDate ?? ""}`}
                          type="datetime-local"
                          name="dueDate"
                          defaultValue={dueDateInput}
                          disabled={!timeZone || isSaving}
                          aria-describedby={
                            timeZone ? `${dueDateFieldId}-zone` : undefined
                          }
                        />
                        {timeZone ? (
                          <p
                            id={`${dueDateFieldId}-zone`}
                            className="text-muted-foreground text-xs"
                          >
                            {timeZone}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={descriptionFieldId}>
                        {t.form.descriptionLabel}
                      </Label>
                      <Textarea
                        id={descriptionFieldId}
                        name="description"
                        placeholder={t.form.descriptionPlaceholder}
                        defaultValue={task.description ?? ""}
                        rows={5}
                        disabled={isSaving}
                      />
                    </div>

                    <Separator className="my-4" />

                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <ClockIcon className="size-4 text-muted-foreground" />
                        <Label className="font-semibold text-sm">
                          {t.activity.title}
                        </Label>
                      </div>
                      {activityFetcher.state === "loading" ? (
                        <p className="text-muted-foreground text-sm">
                          {t.activity.loading}
                        </p>
                      ) : activityFetcher.data?.activities &&
                        activityFetcher.data.activities.length > 0 ? (
                        <div className="space-y-3">
                          {activityFetcher.data.activities.map((activity) => (
                            <div
                              key={activity.id}
                              className="border-border border-l-2 pl-3"
                            >
                              <p className="text-sm">
                                {activity.formattedMessage}
                              </p>
                              <p className="text-muted-foreground text-xs">
                                {formatRelative(
                                  activity.createdAt instanceof Date
                                    ? activity.createdAt.toISOString()
                                    : String(activity.createdAt),
                                )}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-muted-foreground text-sm">
                          {t.activity.empty}
                        </p>
                      )}
                    </div>
                  </div>
                  {fetcher.data?.error ? (
                    <p className="px-4 text-destructive text-sm">
                      {translateError(fetcher.data.error, t)}
                    </p>
                  ) : null}
                  <SheetFooter className="border-border/60 border-t bg-background p-4">
                    <Button type="submit" disabled={isSaving}>
                      {isSaving ? t.form.saving : t.form.saveChanges}
                    </Button>
                  </SheetFooter>
                </fetcher.Form>
              ) : (
                <div className="flex flex-1 flex-col">
                  <div className="space-y-4 overflow-y-auto p-4">
                    {summary}
                    <div className="space-y-1">
                      <Label className="text-muted-foreground text-xs uppercase">
                        {t.readOnly.titleLabel}
                      </Label>
                      <p className="font-medium text-sm">{task.title}</p>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-muted-foreground text-xs uppercase">
                        {t.readOnly.descriptionLabel}
                      </Label>
                      <p className="whitespace-pre-wrap text-muted-foreground text-sm">
                        {task.description ?? t.readOnly.noDetails}
                      </p>
                    </div>

                    <Separator className="my-4" />

                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <ClockIcon className="size-4 text-muted-foreground" />
                        <Label className="font-semibold text-sm">
                          {t.activity.title}
                        </Label>
                      </div>
                      {activityFetcher.state === "loading" ? (
                        <p className="text-muted-foreground text-sm">
                          {t.activity.loading}
                        </p>
                      ) : activityFetcher.data?.activities &&
                        activityFetcher.data.activities.length > 0 ? (
                        <div className="space-y-3">
                          {activityFetcher.data.activities.map((activity) => (
                            <div
                              key={activity.id}
                              className="border-border border-l-2 pl-3"
                            >
                              <p className="text-sm">
                                {activity.formattedMessage}
                              </p>
                              <p className="text-muted-foreground text-xs">
                                {formatRelative(
                                  activity.createdAt instanceof Date
                                    ? activity.createdAt.toISOString()
                                    : String(activity.createdAt),
                                )}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-muted-foreground text-sm">
                          {t.activity.empty}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="border-border/60 border-t bg-muted/30 p-4 text-muted-foreground text-sm">
                    {t.readOnly.notice}
                  </div>
                </div>
              )}
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
