import { parseWithZod } from "@conform-to/zod/v3";
import { and, desc, eq } from "drizzle-orm";
import { data } from "react-router";
import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { type SelectTodo, todo } from "~/lib/database/schema";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { readTaskOperationId } from "~/lib/task-state";
import {
  activeTask,
  taskStateForColumn,
  taskStateForCompletion,
} from "~/lib/task-state.server";
import { createTodoSchema } from "~/lib/validations/todo";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/tasks";

type DashboardTodo = SelectTodo & { patientName?: string };

type PatientOption = { id: string; name: string };

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.todos?.title, " · ");

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw new Response("forbidden", { status: 403 });
  }
  const proxyPatientId = params.proxyPatientId;
  if (!proxyPatientId) {
    throw new Response("proxy_patient_id_required", { status: 400 });
  }

  const { proxyPatient } = await resolveProxyContext(user.id, proxyPatientId);
  const patientId = proxyPatient.id;
  const todos: DashboardTodo[] = await db.query.todo.findMany({
    where: and(eq(todo.patientId, patientId), activeTask),
    orderBy: [desc(todo.createdAt)],
  });

  const patientOptions: PatientOption[] = [];

  return data({
    todos,
    currentUserId: patientId,
    isPatient: true,
    patientOptions,
  });
}

export async function action({ request, params }: Route.ActionArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const errorsT = uiCopy.todos.errors;

  const proxyPatientId = params.proxyPatientId;
  if (!proxyPatientId) {
    throw new Response("proxy_patient_id_required", { status: 400 });
  }

  const { proxyPatient } = await resolveProxyContext(user.id, proxyPatientId);

  const formData = await request.formData();
  const operationId = readTaskOperationId(formData);
  const submission = parseWithZod(formData, {
    schema: createTodoSchema(uiCopy),
  });

  if (submission.status !== "success") {
    return data({ ...submission.reply(), operationId }, { status: 400 });
  }

  const now = new Date();

  switch (submission.value.intent) {
    case "create": {
      const todoId = crypto.randomUUID();
      const dueDateValue = submission.value.dueDate ?? null;

      await db.insert(todo).values({
        id: todoId,
        title: submission.value.title,
        userId: proxyPatient.id,
        patientId: proxyPatient.id,
        createdBy: user.id,
        dueDate: dueDateValue,
        priority: submission.value.priority || "normal",
        category: submission.value.category || "other",
        notes: submission.value.notes || null,
        ...taskStateForColumn("todo"),
        createdAt: now,
        updatedAt: now,
      });
      return data({
        ...submission.reply({ resetForm: true }),
        operationId,
        receipt: operationId
          ? ({
              status: "success",
              operationId,
              patientId: proxyPatient.id,
              taskId: todoId,
              intent: "create",
            } as const)
          : null,
      });
    }

    case "delete": {
      const ownership = await getTodoOwnership(submission.value.id);
      if (!ownership || ownership.patientId !== proxyPatient.id) {
        return data(
          submission.reply({
            formErrors: [errorsT.todoNotFound],
          }),
          { status: 404 },
        );
      }

      await db
        .update(todo)
        .set({
          deletedAt: now,
          updatedAt: now,
        })
        .where(
          and(
            eq(todo.id, submission.value.id),
            eq(todo.patientId, proxyPatient.id),
            activeTask,
          ),
        );
      break;
    }

    case "toggle": {
      const ownership = await getTodoOwnership(submission.value.id);
      if (!ownership || ownership.patientId !== proxyPatient.id) {
        return data(
          submission.reply({
            formErrors: [errorsT.todoNotFound],
          }),
          { status: 404 },
        );
      }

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
            eq(todo.patientId, proxyPatient.id),
            activeTask,
          ),
        );
      break;
    }

    default: {
      return data(
        submission.reply({
          formErrors: [uiCopy.common.messages.invalidAction],
        }),
        { status: 400 },
      );
    }
  }

  return data({
    ...submission.reply({ resetForm: true }),
    operationId,
    receipt: null,
  });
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

export { default } from "~/routes/dashboard/tasks";
