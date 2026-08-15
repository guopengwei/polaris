import { ClockIcon, GripVerticalIcon, PlusIcon } from "lucide-react";
import type { KeyboardEvent } from "react";
import { useEffect, useId, useMemo, useState } from "react";
import { useFetcher } from "react-router";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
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
import { useTranslations } from "~/lib/i18n/context";
import type { TranslationDictionary } from "~/lib/i18n/types";
import { supportPatientRoutes } from "~/lib/routes";
import type {
  SupportTaskBoard,
  SupportTaskColumn,
  SupportTaskColumnValue,
  SupportTaskItem,
} from "~/lib/types/support";
import {
  SUPPORT_TASK_COLUMNS,
  SUPPORT_TASK_PRIORITIES,
} from "~/lib/types/support";
import type { TaskActivityLoaderData } from "~/routes/dashboard/support.patients.$patientId/tasks.$taskId.activity";

type SupportTaskBoardProps = {
  columns: SupportTaskBoard;
  canManage: boolean;
  patientId?: string;
};

type TaskBoardTranslations =
  TranslationDictionary["dashboard"]["support"]["taskBoard"];

export function SupportTaskBoardView({
  columns,
  canManage,
  patientId,
}: SupportTaskBoardProps) {
  const translations = useTranslations();
  const t: TaskBoardTranslations = translations.dashboard.support.taskBoard;

  const priorityLabels = useMemo(
    () => ({
      low: t.priority.low,
      normal: t.priority.normal,
      high: t.priority.high,
      urgent: t.priority.urgent,
    }),
    [t],
  );

  const moveFetcher = useFetcher<{ status?: string; error?: string }>();
  const [dragState, setDragState] = useState<{
    taskId: string;
    columnId: SupportTaskColumnValue;
  } | null>(null);
  const [detailTask, setDetailTask] = useState<{
    task: SupportTaskItem;
    columnId: SupportTaskColumnValue;
    columnTitle: string;
  } | null>(null);

  const handleDrop = (
    columnId: SupportTaskColumnValue,
    beforeTaskId: string | null,
  ) => {
    if (!dragState || dragState.taskId === beforeTaskId) {
      return;
    }
    moveFetcher.submit(
      {
        _intent: "move-task",
        taskId: dragState.taskId,
        column: columnId,
        beforeTaskId: beforeTaskId ?? "",
      },
      { method: "post" },
    );
    setDragState(null);
  };

  const getFirstTaskId = (columnId: SupportTaskColumnValue) =>
    columns.find((column) => column.id === columnId)?.tasks.at(0)?.id ?? null;

  const openDetails = (
    task: SupportTaskItem,
    columnId: SupportTaskColumnValue,
    columnTitle: string,
  ) => {
    setDetailTask({ task, columnId, columnTitle });
  };

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {columns.map((column, columnIndex) => {
          const previousColumnId =
            SUPPORT_TASK_COLUMNS[columnIndex - 1] ?? null;
          const nextColumnId = SUPPORT_TASK_COLUMNS[columnIndex + 1] ?? null;
          return (
            <TaskColumn
              key={column.id}
              column={column}
              canManage={canManage}
              onDragStart={(taskId) =>
                setDragState({ taskId, columnId: column.id })
              }
              onDragEnd={() => setDragState(null)}
              onDrop={handleDrop}
              isDragging={dragState?.taskId ?? null}
              previousColumnId={previousColumnId}
              nextColumnId={nextColumnId}
              getFirstTaskId={getFirstTaskId}
              onViewDetails={(task) =>
                openDetails(task, column.id, column.title)
              }
              t={t}
              priorityLabels={priorityLabels}
            />
          );
        })}
      </div>
      <TaskDetailSheet
        detail={detailTask}
        canManage={canManage}
        patientId={patientId}
        onClose={() => setDetailTask(null)}
        t={t}
        priorityLabels={priorityLabels}
      />
    </>
  );
}

function TaskColumn({
  column,
  canManage,
  onDragStart,
  onDragEnd,
  onDrop,
  isDragging,
  previousColumnId,
  nextColumnId,
  getFirstTaskId,
  onViewDetails,
  t,
  priorityLabels,
}: {
  column: SupportTaskColumn;
  canManage: boolean;
  onDragStart: (taskId: string) => void;
  onDragEnd: () => void;
  onDrop: (
    columnId: SupportTaskColumnValue,
    beforeTaskId: string | null,
  ) => void;
  isDragging: string | null | undefined;
  previousColumnId: SupportTaskColumnValue | null;
  nextColumnId: SupportTaskColumnValue | null;
  getFirstTaskId: (columnId: SupportTaskColumnValue) => string | null;
  onViewDetails: (task: SupportTaskItem) => void;
  t: TaskBoardTranslations;
  priorityLabels: Record<SupportTaskItem["priority"], string>;
}) {
  const fetcher = useFetcher<{ error?: string; status?: string }>();
  const [isAdding, setIsAdding] = useState(false);
  const isSubmitting = fetcher.state !== "idle";
  const { common } = useTranslations();

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.status === "success") {
      setIsAdding(false);
    }
  }, [fetcher.state, fetcher.data]);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="font-semibold text-base">
            {column.title}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{column.tasks.length}</Badge>
            <Button
              size="icon"
              variant="ghost"
              disabled={!canManage || isSubmitting}
              title={canManage ? t.addTask : t.addTaskDisabled}
              aria-label={canManage ? t.addTask : t.addTaskDisabled}
              aria-pressed={isAdding}
              onClick={() => setIsAdding((value) => !value)}
            >
              <PlusIcon className="size-4" />
            </Button>
          </div>
        </div>
        <p className="text-muted-foreground text-xs">{column.description}</p>
        {canManage && isAdding ? (
          <fetcher.Form method="post" className="space-y-2">
            <input type="hidden" name="_intent" value="create-task" />
            <input type="hidden" name="column" value={column.id} />
            <Input
              name="title"
              placeholder={t.addPlaceholder.replace("{column}", column.title)}
              required
              disabled={isSubmitting}
            />
            {fetcher.data?.error ? (
              <p className="text-destructive text-xs">
                {translateError(fetcher.data.error, t)}
              </p>
            ) : null}
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={isSubmitting}>
                {isSubmitting ? t.adding : t.add}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setIsAdding(false)}
                disabled={isSubmitting}
              >
                {common.actions.cancel}
              </Button>
            </div>
          </fetcher.Form>
        ) : null}
      </CardHeader>
      <CardContent
        className="flex flex-1 flex-col gap-3 overflow-y-auto"
        onDragOver={(event) => {
          if (!canManage) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
        }}
        onDrop={(event) => {
          if (!canManage) return;
          event.preventDefault();
          onDrop(column.id, null);
        }}
      >
        {column.tasks.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {canManage ? t.empty.manage : t.empty.view}
          </p>
        ) : (
          column.tasks.map((task, index) => {
            const previousTaskId = column.tasks[index - 1]?.id ?? null;
            const nextTaskId = column.tasks[index + 1]?.id ?? null;
            const afterNextTaskId = column.tasks[index + 2]?.id ?? null;
            return (
              <TaskCard
                key={task.id}
                task={task}
                canManage={canManage}
                columnId={column.id}
                onDragStart={onDragStart}
                onDragEnd={onDragEnd}
                onDrop={onDrop}
                isDragging={isDragging === task.id}
                previousTaskId={previousTaskId}
                nextTaskId={nextTaskId}
                afterNextTaskId={afterNextTaskId}
                previousColumnId={previousColumnId}
                nextColumnId={nextColumnId}
                getFirstTaskId={getFirstTaskId}
                onViewDetails={onViewDetails}
                t={t}
                priorityLabels={priorityLabels}
              />
            );
          })
        )}
      </CardContent>
    </Card>
  );
}

function TaskCard({
  task,
  canManage,
  columnId,
  onDragStart,
  onDragEnd,
  onDrop,
  isDragging,
  previousTaskId,
  nextTaskId,
  afterNextTaskId,
  previousColumnId,
  nextColumnId,
  getFirstTaskId,
  onViewDetails,
  t,
  priorityLabels,
}: {
  task: SupportTaskItem;
  canManage: boolean;
  columnId: SupportTaskColumnValue;
  onDragStart: (taskId: string) => void;
  onDragEnd: () => void;
  onDrop: (
    columnId: SupportTaskColumnValue,
    beforeTaskId: string | null,
  ) => void;
  isDragging: boolean;
  previousTaskId: string | null;
  nextTaskId: string | null;
  afterNextTaskId: string | null;
  previousColumnId: SupportTaskColumnValue | null;
  nextColumnId: SupportTaskColumnValue | null;
  getFirstTaskId: (columnId: SupportTaskColumnValue) => string | null;
  onViewDetails: (task: SupportTaskItem) => void;
  t: TaskBoardTranslations;
  priorityLabels: Record<SupportTaskItem["priority"], string>;
}) {
  const updateFetcher = useFetcher<{ status?: string; error?: string }>();
  const isUpdating = updateFetcher.state !== "idle";
  const [keyboardHandleActive, setKeyboardHandleActive] = useState(false);
  const formatRelativeTime = useRelativeTimeFormatter();
  const dragHandleId = useId();
  const handleInstructionsId = `${dragHandleId}-instructions`;

  const formatRelative = (value: string) => {
    const timestamp = Date.parse(value);
    if (Number.isNaN(timestamp)) {
      return t.relativeFallback;
    }
    return formatRelativeTime(value);
  };
  const titleId = `${dragHandleId}-title`;
  const moveDownTargetId = afterNextTaskId ?? null;
  const previousColumnFirstTaskId = previousColumnId
    ? getFirstTaskId(previousColumnId)
    : null;

  useEffect(() => {
    if (!canManage) {
      setKeyboardHandleActive(false);
    }
  }, [canManage]);

  useEffect(() => {
    if (!isDragging) {
      setKeyboardHandleActive(false);
    }
  }, [isDragging]);

  const startKeyboardDrag = () => {
    if (keyboardHandleActive) return;
    onDragStart(task.id);
    setKeyboardHandleActive(true);
  };

  const stopKeyboardDrag = () => {
    if (!keyboardHandleActive) return;
    setKeyboardHandleActive(false);
    onDragEnd();
  };

  const handleKeyboardMove = (
    targetColumn: SupportTaskColumnValue,
    beforeTaskId: string | null,
  ) => {
    onDrop(targetColumn, beforeTaskId);
  };

  const handleHandleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!canManage) return;

    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (keyboardHandleActive) {
        stopKeyboardDrag();
      } else {
        startKeyboardDrag();
      }
      return;
    }

    if (event.key === "Escape") {
      if (keyboardHandleActive) {
        event.preventDefault();
        stopKeyboardDrag();
      }
      return;
    }

    if (!keyboardHandleActive) return;

    if (event.key === "ArrowUp" && previousTaskId) {
      event.preventDefault();
      handleKeyboardMove(columnId, previousTaskId);
    } else if (event.key === "ArrowDown" && nextTaskId) {
      event.preventDefault();
      handleKeyboardMove(columnId, moveDownTargetId);
    } else if (event.key === "ArrowLeft" && previousColumnId) {
      event.preventDefault();
      handleKeyboardMove(previousColumnId, previousColumnFirstTaskId);
    } else if (event.key === "ArrowRight" && nextColumnId) {
      event.preventDefault();
      handleKeyboardMove(nextColumnId, null);
    }
  };

  const isGrabbed = isDragging || keyboardHandleActive;

  return (
    <section
      aria-labelledby={titleId}
      className={`rounded-xl border border-border/60 bg-muted/20 p-3 ${
        isGrabbed ? "opacity-50" : ""
      }`}
      draggable={canManage}
      aria-grabbed={isGrabbed}
      onDragStart={(event) => {
        if (!canManage) return;
        event.dataTransfer.effectAllowed = "move";
        onDragStart(task.id);
      }}
      onDragEnd={() => {
        if (!canManage) return;
        onDragEnd();
      }}
      onDragOver={(event) => {
        if (!canManage) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
      }}
      onDrop={(event) => {
        if (!canManage) return;
        event.preventDefault();
        onDrop(columnId, task.id);
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-1 items-center gap-2">
          {canManage ? (
            <Button
              size="icon"
              variant="ghost"
              className="cursor-grab p-1 text-muted-foreground data-[pressed=true]:cursor-grabbing"
              aria-label={t.reorderAriaLabel.replace("{title}", task.title)}
              aria-describedby={handleInstructionsId}
              aria-pressed={keyboardHandleActive}
              aria-roledescription={t.dragHandleDescription}
              data-pressed={keyboardHandleActive}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                if (event.detail === 0) {
                  return;
                }
                if (keyboardHandleActive) {
                  stopKeyboardDrag();
                } else {
                  startKeyboardDrag();
                }
              }}
              onKeyDown={handleHandleKeyDown}
              onBlur={stopKeyboardDrag}
            >
              <GripVerticalIcon className="size-4" aria-hidden="true" />
            </Button>
          ) : null}
          <p id={titleId} className="font-medium text-sm">
            {task.title}
          </p>
        </div>
        <Badge variant={priorityVariant[task.priority]}>
          {priorityLabels[task.priority]}
        </Badge>
      </div>
      {canManage ? (
        <p id={handleInstructionsId} className="sr-only">
          {keyboardHandleActive
            ? t.keyboardInstructions.grabbed
            : t.keyboardInstructions.grab}
        </p>
      ) : null}
      {task.description ? (
        <p className="mt-1 line-clamp-2 text-muted-foreground text-xs">
          {task.description}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-3 text-muted-foreground text-xs">
        {task.dueDate ? (
          <span>{t.due.replace("{date}", formatRelative(task.dueDate))}</span>
        ) : (
          <span>{t.noDueDate}</span>
        )}
        {task.assignee ? (
          <>
            <span>•</span>
            <span>{task.assignee.name ?? t.caregiver}</span>
          </>
        ) : null}
      </div>
      <div className="mt-2">
        <Button
          size="sm"
          variant="ghost"
          className="px-0 text-muted-foreground hover:text-foreground"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onViewDetails(task);
          }}
        >
          {t.viewDetails}
        </Button>
      </div>
      {canManage ? (
        <div className="mt-3 space-y-2 text-xs">
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={!previousTaskId}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                if (previousTaskId) {
                  handleKeyboardMove(columnId, previousTaskId);
                }
              }}
            >
              {t.moveUp}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!nextTaskId}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                if (nextTaskId) {
                  handleKeyboardMove(columnId, moveDownTargetId);
                }
              }}
            >
              {t.moveDown}
            </Button>
            {previousColumnId ? (
              <Button
                size="sm"
                variant="outline"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  handleKeyboardMove(
                    previousColumnId,
                    previousColumnFirstTaskId,
                  );
                }}
              >
                {t.toPreviousColumn}
              </Button>
            ) : null}
            {nextColumnId ? (
              <Button
                size="sm"
                variant="outline"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  handleKeyboardMove(nextColumnId, null);
                }}
              >
                {t.toNextColumn}
              </Button>
            ) : null}
          </div>
          <updateFetcher.Form method="post" className="grid gap-2">
            <input type="hidden" name="_intent" value="update-task" />
            <input type="hidden" name="taskId" value={task.id} />
            <Label htmlFor={`task-${task.id}-due-date`}>
              {t.form.dueDateLabel}
            </Label>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                id={`task-${task.id}-due-date`}
                type="date"
                name="dueDate"
                defaultValue={toDateInputValue(task.dueDate)}
                className="h-9 w-40"
              />
              <Button type="submit" size="sm" disabled={isUpdating}>
                {isUpdating ? t.form.savingDueDate : t.form.saveDueDate}
              </Button>
              <Button
                type="submit"
                size="sm"
                variant="ghost"
                disabled={isUpdating}
                name="dueDate"
                value=""
              >
                {t.form.clearDueDate}
              </Button>
            </div>
          </updateFetcher.Form>
          <div className="flex flex-wrap gap-2">
            <updateFetcher.Form method="post">
              <input type="hidden" name="_intent" value="update-task" />
              <input type="hidden" name="taskId" value={task.id} />
              <input type="hidden" name="assign" value="self" />
              <Button
                type="submit"
                size="sm"
                variant="secondary"
                disabled={isUpdating}
              >
                {t.assignSelf}
              </Button>
            </updateFetcher.Form>
            {task.assignee ? (
              <updateFetcher.Form method="post">
                <input type="hidden" name="_intent" value="update-task" />
                <input type="hidden" name="taskId" value={task.id} />
                <input type="hidden" name="assign" value="clear" />
                <Button
                  type="submit"
                  size="sm"
                  variant="ghost"
                  disabled={isUpdating}
                >
                  {t.clearAssignee}
                </Button>
              </updateFetcher.Form>
            ) : null}
          </div>
          {updateFetcher.data?.error ? (
            <p className="text-destructive">
              {translateError(updateFetcher.data.error, t)}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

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

function TaskDetailSheet({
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
  const fetcher = useFetcher<{ status?: string; error?: string }>();
  const activityFetcher = useFetcher<TaskActivityLoaderData>();
  const task = detail?.task ?? null;
  const isOpen = Boolean(task);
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
    if (fetcher.state === "idle" && fetcher.data?.status === "success") {
      onClose();
    }
  }, [fetcher.state, fetcher.data, onClose]);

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
                <fetcher.Form method="post" className="flex flex-1 flex-col">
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
                          type="date"
                          name="dueDate"
                          defaultValue={toDateInputValue(task.dueDate)}
                          disabled={isSaving}
                        />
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

const priorityVariant: Record<
  SupportTaskItem["priority"],
  "secondary" | "default" | "outline" | "destructive"
> = {
  low: "secondary",
  normal: "outline",
  high: "default",
  urgent: "destructive",
};

function toDateInputValue(value: string | null) {
  if (!value) return "";

  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(value);
  if (match) {
    return value;
  }

  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) {
    return "";
  }

  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function translateError(
  code: string | undefined,
  t: TaskBoardTranslations,
): string {
  if (!code) return "";
  const map = t.errors as Record<string, string | undefined>;
  return map?.[code] ?? code;
}
