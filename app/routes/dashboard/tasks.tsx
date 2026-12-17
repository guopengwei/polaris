import { parseWithZod } from "@conform-to/zod/v3";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import {
  data,
  redirect,
  useActionData,
  useLoaderData,
  useSearchParams,
} from "react-router";
import { PageHeader } from "~/components/layout/page-header";
import { TodoFilters } from "~/components/todos/todo-filters";
import { TodoForm } from "~/components/todos/todo-form";
import { TodoItem } from "~/components/todos/todo-item";
import { Button } from "~/components/ui/button";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "~/components/ui/responsive-dialog";
import { db } from "~/lib/database/db.server";
import {
  careTeamMembers,
  patientCaregivers,
  type SelectTodo,
  todo,
  user,
} from "~/lib/database/schema";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { patientRoutes, supportRoutes, withQuery } from "~/lib/routes";
import {
  type PatientWorkspaceCapability,
  resolvePatientWorkspaceAccess,
} from "~/lib/services/patient-workspace-access-request.server";
import { queueCreatedTask } from "~/lib/services/task-mail.server";
import { matchesTaskReceipt, readTaskOperationId } from "~/lib/task-state";
import {
  activeTask,
  taskStateForColumn,
  taskStateForCompletion,
} from "~/lib/task-state.server";
import { formatDate, parseTodoDueDate } from "~/lib/utils";
import { createTodoSchema } from "~/lib/validations/todo";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/tasks";

type DashboardTodo = SelectTodo & { patientName?: string };
type PatientOption = { id: string; name: string };

function isSameLocalDay(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function endOfCurrentWeek(date: Date) {
  const weekEnd = new Date(date);
  const daysUntilSaturday = (6 - weekEnd.getDay() + 7) % 7;
  weekEnd.setDate(weekEnd.getDate() + daysUntilSaturday);
  weekEnd.setHours(23, 59, 59, 999);
  return weekEnd;
}

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.todos?.title, " · ");

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("todos.title"),
    to: patientRoutes.tasks(),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user: currentUser } = await requireUser(request);
  redirectAggregateTaskAlias(request, currentUser.role);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const patientFallbackName = uiCopy.common.labels.patient;
  const selfFallbackName = uiCopy.common.labels.you;

  const isPatient = currentUser.role === "patient";
  const [patientAccessMap, writablePatientMap] = await Promise.all([
    getAccessiblePatientMap(request, currentUser, "task.read", {
      patientFallbackName,
      selfFallbackName,
    }),
    getAccessiblePatientMap(request, currentUser, "task.write", {
      patientFallbackName,
      selfFallbackName,
    }),
  ]);
  const accessiblePatientIds = Array.from(patientAccessMap.keys());

  let todos: DashboardTodo[] = [];
  if (accessiblePatientIds.length > 0) {
    const rows = await db
      .select()
      .from(todo)
      .where(
        and(
          sql`${todo.patientId} IN (SELECT value FROM json_each(${JSON.stringify(accessiblePatientIds)}))`,
          activeTask,
        ),
      )
      .orderBy(desc(todo.createdAt));

    todos = isPatient
      ? rows
      : rows.map((row) => ({
          ...row,
          patientName:
            patientAccessMap.get(row.patientId) ?? patientFallbackName,
        }));
  }

  const patientOptions: PatientOption[] = isPatient
    ? []
    : Array.from(writablePatientMap.keys()).map((id) => ({
        id,
        name: writablePatientMap.get(id) ?? patientFallbackName,
      }));

  return data({
    todos,
    currentUserId: currentUser.id,
    isPatient,
    patientOptions,
  });
}

export async function action({ request, context: _context }: Route.ActionArgs) {
  const { user: currentUser } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const errorsT = uiCopy.todos.errors;
  const patientFallbackName = uiCopy.common.labels.patient;
  const selfFallbackName = uiCopy.common.labels.you;
  const patientAccessMap = await getAccessiblePatientMap(
    request,
    currentUser,
    "task.write",
    {
      patientFallbackName,
      selfFallbackName,
    },
  );

  const formData = await request.formData();
  const operationId = readTaskOperationId(formData);
  const submission = parseWithZod(formData, {
    schema: createTodoSchema(uiCopy),
  });

  if (submission.status !== "success") {
    return data({ ...submission.reply(), operationId }, { status: 400 });
  }

  const now = new Date();

  const isPatient = currentUser.role === "patient";

  switch (submission.value.intent) {
    case "create": {
      const todoId = crypto.randomUUID();
      const patientId = isPatient ? currentUser.id : submission.value.patientId;

      if (!patientId) {
        return data(
          submission.reply({
            formErrors: [errorsT.patientRequired],
          }),
          { status: 400 },
        );
      }
      ensurePatientAccess(patientAccessMap, patientId, errorsT.accessDenied);

      const dueDateValue = submission.value.dueDate ?? null;

      await db.insert(todo).values({
        id: todoId,
        title: submission.value.title,
        userId: patientId,
        patientId,
        createdBy: currentUser.id,
        dueDate: dueDateValue,
        priority: submission.value.priority || "normal",
        category: submission.value.category || "other",
        notes: submission.value.notes || null,
        ...taskStateForColumn("todo"),
        createdAt: now,
        updatedAt: now,
      });

      await queueCreatedTask(patientId, todoId);
      return data({
        ...submission.reply({ resetForm: true }),
        operationId,
        receipt: operationId
          ? ({
              status: "success",
              operationId,
              patientId: patientId,
              taskId: todoId,
              intent: "create",
            } as const)
          : null,
      });
    }
    case "delete": {
      const ownership = await getTodoOwnership(submission.value.id);
      if (!ownership) {
        return data(
          submission.reply({
            formErrors: [errorsT.todoNotFound],
          }),
          { status: 404 },
        );
      }
      ensurePatientAccess(
        patientAccessMap,
        ownership.patientId,
        errorsT.accessDenied,
      );

      await db
        .update(todo)
        .set({
          deletedAt: now,
          updatedAt: now,
        })
        .where(
          and(
            eq(todo.id, submission.value.id),
            eq(todo.patientId, ownership.patientId),
            activeTask,
          ),
        );
      break;
    }
    case "toggle": {
      const ownership = await getTodoOwnership(submission.value.id);
      if (!ownership) {
        return data(
          submission.reply({
            formErrors: [errorsT.todoNotFound],
          }),
          { status: 404 },
        );
      }
      ensurePatientAccess(
        patientAccessMap,
        ownership.patientId,
        errorsT.accessDenied,
      );

      await db
        .update(todo)
        .set({
          ...taskStateForCompletion(
            formData.has("completed")
              ? formData.get("completed") === "true"
              : null,
          ),
          updatedAt: now,
        })
        .where(
          and(
            eq(todo.id, submission.value.id),
            eq(todo.patientId, ownership.patientId),
            activeTask,
          ),
        );
      break;
    }
  }

  return data({
    ...submission.reply({ resetForm: true }),
    operationId,
    receipt: null,
  });
}

export default function TodosRoute() {
  const { todos, currentUserId, isPatient, patientOptions } =
    useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const { language } = useI18n();
  const { todos: t } = useTranslations();
  const [searchParams, setSearchParams] = useSearchParams();
  const [createOperation, setCreateOperation] = useState<{
    id: string;
    scope: string;
  } | null>(null);
  const operationId =
    createOperation?.scope === currentUserId ? createOperation.id : null;
  const canCreateTask = isPatient || patientOptions.length > 0;

  useEffect(() => {
    if (!actionData || !("receipt" in actionData) || !actionData.receipt)
      return;
    const receipt = actionData.receipt;
    setCreateOperation((current) =>
      current?.scope === currentUserId &&
      matchesTaskReceipt(receipt, {
        intent: "create",
        operationId: current.id,
        patientId: isPatient ? currentUserId : undefined,
      })
        ? null
        : current,
    );
  }, [actionData, currentUserId, isPatient]);

  const filter =
    (searchParams.get("filter") as
      | "all"
      | "overdue"
      | "today"
      | "week"
      | "completed") || "all";
  const priority = searchParams.get("priority") || undefined;
  const category = searchParams.get("category") || undefined;

  // Filter todos based on current filter
  const filteredTodos = todos.filter((todoItem: DashboardTodo) => {
    // Apply completion filter
    switch (filter) {
      case "completed":
        if (!todoItem.completed) return false;
        break;
      case "overdue":
      case "today":
      case "week":
        if (todoItem.completed) return false;
        break;
    }

    // Apply date filter
    if (todoItem.dueDate) {
      const dueDate = parseTodoDueDate(todoItem.dueDate);
      if (!dueDate) {
        return false;
      }
      switch (filter) {
        case "overdue":
          if (dueDate.getTime() >= Date.now()) return false;
          break;
        case "today":
          if (!isSameLocalDay(dueDate, new Date())) return false;
          break;
        case "week": {
          const weekEnd = endOfCurrentWeek(new Date());
          if (dueDate > weekEnd) return false;
          break;
        }
      }
    } else if (
      filter === "overdue" ||
      filter === "today" ||
      filter === "week"
    ) {
      return false; // No due date, so can't match these filters
    }

    // Apply priority filter
    if (priority && todoItem.priority !== priority) return false;

    // Apply category filter
    if (category && todoItem.category !== category) return false;

    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        size="lg"
        title={t.title}
        description={formatDate(new Date(), "MMMM d, yyyy", language)}
        actions={
          <ResponsiveDialog
            open={operationId !== null}
            onOpenChange={(open) =>
              setCreateOperation(
                open ? { id: crypto.randomUUID(), scope: currentUserId } : null,
              )
            }
          >
            <ResponsiveDialogTrigger asChild>
              <Button size="sm" disabled={!canCreateTask}>
                <Plus className="me-2 h-4 w-4" />
                {t.addTask}
              </Button>
            </ResponsiveDialogTrigger>
            <ResponsiveDialogContent className="sm:max-w-[500px]">
              <ResponsiveDialogHeader>
                <ResponsiveDialogTitle>
                  {t.createTaskTitle}
                </ResponsiveDialogTitle>
                <ResponsiveDialogDescription>
                  {t.createTaskDescription}
                </ResponsiveDialogDescription>
              </ResponsiveDialogHeader>
              {operationId && (
                <TodoForm
                  key={operationId}
                  patientId={currentUserId}
                  patientOptions={patientOptions}
                  isPatient={isPatient}
                  operationId={operationId}
                  actionData={
                    actionData &&
                    "operationId" in actionData &&
                    actionData.operationId === operationId
                      ? actionData
                      : undefined
                  }
                />
              )}
            </ResponsiveDialogContent>
          </ResponsiveDialog>
        }
      />

      {!canCreateTask ? (
        <p className="text-muted-foreground text-xs">
          {t.assignedPatientRequired}
        </p>
      ) : null}

      <TodoFilters
        currentFilter={filter}
        onFilterChange={(newFilter) => {
          const newParams = new URLSearchParams(searchParams);
          newParams.set("filter", newFilter);
          setSearchParams(newParams);
        }}
        currentPriority={priority}
        onPriorityChange={(newPriority) => {
          const newParams = new URLSearchParams(searchParams);
          if (newPriority) {
            newParams.set("priority", newPriority);
          } else {
            newParams.delete("priority");
          }
          setSearchParams(newParams);
        }}
        currentCategory={category}
        onCategoryChange={(newCategory) => {
          const newParams = new URLSearchParams(searchParams);
          if (newCategory) {
            newParams.set("category", newCategory);
          } else {
            newParams.delete("category");
          }
          setSearchParams(newParams);
        }}
      />

      {filteredTodos.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
          <p className="text-muted-foreground text-sm">{t.noTasksFound}</p>
          <p className="text-muted-foreground text-xs">
            {t.noTasksFoundDetail}
          </p>
        </div>
      ) : (
        <ul className="grid gap-1 md:gap-0 md:divide-y md:overflow-hidden md:rounded-lg md:border md:shadow-xs">
          {filteredTodos.map((t: DashboardTodo) => (
            <TodoItem key={t.id} todo={t} />
          ))}
        </ul>
      )}
    </div>
  );
}

async function getAccessiblePatientMap(
  request: Request,
  userAccount: {
    id: string;
    role: string;
    email: string | null;
    name?: string | null;
  },
  capability: PatientWorkspaceCapability,
  options: {
    patientFallbackName: string;
    selfFallbackName: string;
  },
) {
  const { patientFallbackName, selfFallbackName } = options;
  if (userAccount.role === "patient") {
    return new Map([
      [
        userAccount.id,
        userAccount.name ?? userAccount.email ?? selfFallbackName,
      ],
    ]);
  }

  const caregiverRelationships = await db
    .select({ patientId: patientCaregivers.patientId })
    .from(patientCaregivers)
    .where(
      and(
        eq(patientCaregivers.caregiverId, userAccount.id),
        eq(patientCaregivers.status, "accepted"),
        isNull(patientCaregivers.revokedAt),
        isNull(patientCaregivers.deletedAt),
      ),
    );

  const careTeamRelationships = userAccount.email
    ? await db
        .select({ patientId: careTeamMembers.patientId })
        .from(careTeamMembers)
        .where(
          and(
            eq(careTeamMembers.memberEmail, userAccount.email),
            eq(careTeamMembers.status, "active"),
          ),
        )
    : [];

  const proxyPatients = await db
    .select({ patientId: user.id })
    .from(user)
    .where(eq(user.proxyOwnerId, userAccount.id));

  const uniquePatientIds = Array.from(
    new Set([
      ...caregiverRelationships.map((entry) => entry.patientId),
      ...careTeamRelationships.map((entry) => entry.patientId),
      ...proxyPatients.map((entry) => entry.patientId),
    ]),
  );

  if (uniquePatientIds.length === 0) {
    return new Map<string, string>();
  }

  const accessResults = await Promise.all(
    uniquePatientIds.map(async (patientId) => {
      const access = await resolvePatientWorkspaceAccess(request, patientId);
      return access.capabilities[capability] ? patientId : null;
    }),
  );
  const permittedPatientIds = accessResults.filter(
    (patientId): patientId is string => patientId !== null,
  );

  if (permittedPatientIds.length === 0) {
    return new Map<string, string>();
  }

  const patientRecords = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
    })
    .from(user)
    .where(
      sql`${user.id} IN (SELECT value FROM json_each(${JSON.stringify(permittedPatientIds)}))`,
    );

  const map = new Map<string, string>();
  for (const record of patientRecords) {
    map.set(record.id, record.name ?? record.email ?? patientFallbackName);
  }
  for (const patientId of permittedPatientIds) {
    if (!map.has(patientId)) {
      map.set(patientId, patientFallbackName);
    }
  }
  return map;
}

function redirectAggregateTaskAlias(request: Request, role: string) {
  const url = new URL(request.url);
  const isAggregateAlias =
    url.pathname === patientRoutes.tasks() ||
    url.pathname === supportRoutes.tasks();
  if (!isAggregateAlias) return;

  const canonicalRoute =
    role === "patient" ? patientRoutes.tasks() : supportRoutes.tasks();
  if (url.pathname !== canonicalRoute) {
    throw redirect(withQuery(canonicalRoute, url.searchParams));
  }
}

function ensurePatientAccess(
  accessMap: Map<string, string>,
  patientId: string,
  accessDeniedMessage: string,
) {
  if (!accessMap.has(patientId)) {
    throw new Response(accessDeniedMessage, {
      status: 403,
    });
  }
}

async function getTodoOwnership(todoId: string) {
  const record = await db
    .select({
      id: todo.id,
      patientId: todo.patientId,
    })
    .from(todo)
    .where(and(eq(todo.id, todoId), activeTask))
    .limit(1);

  return record.at(0) ?? null;
}
