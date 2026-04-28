import { and, desc, eq, isNull } from "drizzle-orm";
import { data } from "react-router";
import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { emailNotifications, todo, user } from "~/lib/database/schema";
import { env as appEnv } from "~/lib/env.server";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { managedPatientRoutes, patientRoutes } from "~/lib/routes";
import { hasCaregiverCapability } from "~/lib/services/caregiver-access.server";
import { resolveNotificationRecipientUser } from "~/lib/services/email-notifications.server";
import { assertPatientAccess } from "~/lib/services/patient-access.server";
import { getUserLanguage } from "~/lib/services/user-language.server";
import { createTodoSchema } from "~/lib/validations/todo";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.todos";

export async function loader({
  params,
  request,
  context: _context,
}: Route.LoaderArgs) {
  const { user: currentUser } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const patientId = params.patientId;

  if (!patientId) {
    return data(
      { error: uiCopy.common.messages.patientIdRequired },
      { status: 400 },
    );
  }

  await assertPatientAccess(
    currentUser.id,
    currentUser.role,
    patientId,
    uiCopy.common.messages.forbidden,
  );

  // Get query parameters for filtering
  const url = new URL(request.url);
  const completed = url.searchParams.get("completed");
  const priority = url.searchParams.get("priority");
  const category = url.searchParams.get("category");

  // Build where conditions
  const conditions = [
    eq(todo.patientId, patientId),
    isNull(todo.deletedAt), // Exclude soft-deleted todos
  ];

  if (completed !== null) {
    conditions.push(eq(todo.completed, completed === "true"));
  }

  if (priority) {
    conditions.push(
      eq(todo.priority, priority as "low" | "normal" | "high" | "urgent"),
    );
  }

  if (category) {
    conditions.push(
      eq(
        todo.category,
        category as
          | "medication"
          | "appointment"
          | "exercise"
          | "diet"
          | "lab_work"
          | "other",
      ),
    );
  }

  // Fetch todos with creator information
  const todos = await db
    .select({
      id: todo.id,
      title: todo.title,
      patientId: todo.patientId,
      createdBy: todo.createdBy,
      createdByName: user.name,
      completed: todo.completed,
      dueDate: todo.dueDate,
      priority: todo.priority,
      category: todo.category,
      notes: todo.notes,
      createdAt: todo.createdAt,
      updatedAt: todo.updatedAt,
    })
    .from(todo)
    .leftJoin(user, eq(todo.createdBy, user.id))
    .where(and(...conditions))
    .orderBy(desc(todo.createdAt));

  return data({ todos });
}

export async function action({
  params,
  request,
  context: _context,
}: Route.ActionArgs) {
  const { user: currentUser } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const patientId = params.patientId;

  if (!patientId) {
    return data(
      { error: uiCopy.common.messages.patientIdRequired },
      { status: 400 },
    );
  }

  await assertPatientAccess(
    currentUser.id,
    currentUser.role,
    patientId,
    uiCopy.common.messages.forbidden,
  );

  const method = request.method;

  if (isCaregiverRole(currentUser.role)) {
    const hasEditCapability = await hasCaregiverCapability({
      patientId,
      caregiverId: currentUser.id,
      requiredAccessLevel: "edit",
    });

    if (!hasEditCapability) {
      return data({ error: uiCopy.common.messages.forbidden }, { status: 403 });
    }
  }

  if (method === "POST") {
    return handleCreate(request, patientId, currentUser.id, uiCopy);
  }
  if (method === "PATCH") {
    return handleUpdate(request, patientId, currentUser.id, uiCopy);
  }
  if (method === "DELETE") {
    return handleDelete(request, patientId, currentUser.id, uiCopy);
  }

  return data(
    { error: uiCopy.common.messages.methodNotAllowed },
    { status: 405 },
  );
}

async function handleCreate(
  request: Request,
  patientId: string,
  userId: string,
  uiCopy: ReturnType<typeof getMergedDictionary>,
) {
  const formData = (await request.json()) as Record<string, unknown>;
  const todoSchema = createTodoSchema(uiCopy);

  const validation = todoSchema.safeParse({
    intent: "create",
    ...formData,
    patientId,
  });

  if (!validation.success) {
    return data(
      {
        error: uiCopy.common.messages.validationFailed,
        issues: validation.error.issues,
      },
      { status: 400 },
    );
  }

  if (validation.data.intent !== "create") {
    return data(
      { error: uiCopy.common.messages.invalidIntent },
      { status: 400 },
    );
  }

  const { title, dueDate, priority, category, notes } = validation.data;
  const dueDateValue = dueDate ? new Date(dueDate) : null;

  const now = new Date();
  const todoId = crypto.randomUUID();

  // Create the todo
  await db.insert(todo).values({
    id: todoId,
    title,
    userId: patientId, // For compatibility, keeping userId as patientId
    patientId,
    createdBy: userId,
    dueDate: dueDateValue,
    priority: priority || "normal",
    category: category || "other",
    notes: notes || null,
    completed: false,
    createdAt: now,
    updatedAt: now,
  });

  // Get creator info for email
  const creator = await db
    .select({ name: user.name })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  const creatorName = creator.length > 0 ? creator[0]?.name : undefined;

  // Queue email notification (proxy patients notify the owning caregiver).
  const notificationRecipient =
    await resolveNotificationRecipientUser(patientId);

  if (notificationRecipient) {
    const priorityColors: Record<string, string> = {
      low: "#64748b",
      normal: "#0891b2",
      high: "#f59e0b",
      urgent: "#dc2626",
    };

    const language = await getUserLanguage(notificationRecipient.userId);
    const todosUrl = notificationRecipient.isProxyTarget
      ? `${appEnv.APP_BASE_URL}${managedPatientRoutes.tasks(patientId)}`
      : `${appEnv.APP_BASE_URL}${patientRoutes.tasks()}`;
    const emailData = {
      language,
      firstName: notificationRecipient.name || "there",
      title,
      dueDate: dueDateValue
        ? new Intl.DateTimeFormat(getIntlLocaleTag(language), {
            dateStyle: "full",
            timeStyle: "short",
          }).format(dueDateValue)
        : undefined,
      priority: priority || "normal",
      priorityColor:
        priorityColors[priority || "normal"] || priorityColors.normal,
      category: (category || "other").replace("_", " "),
      notes: notes || undefined,
      createdByName: creatorName,
      todosUrl,
      todoId,
    };

    await db.insert(emailNotifications).values({
      id: crypto.randomUUID(),
      to: notificationRecipient.email,
      subject: "",
      template: "todo_created",
      priority: "normal",
      status: "pending",
      data: JSON.stringify(emailData),
      createdAt: now,
    });
  }

  return data({ success: true, todoId }, { status: 201 });
}

async function handleUpdate(
  request: Request,
  patientId: string,
  _userId: string,
  uiCopy: ReturnType<typeof getMergedDictionary>,
) {
  const formData = (await request.json()) as Record<string, unknown>;
  const todoSchema = createTodoSchema(uiCopy);

  const validation = todoSchema.safeParse({
    intent: "update",
    ...formData,
  });

  if (!validation.success) {
    return data(
      {
        error: uiCopy.common.messages.validationFailed,
        issues: validation.error.issues,
      },
      { status: 400 },
    );
  }

  if (validation.data.intent !== "update") {
    return data(
      { error: uiCopy.common.messages.invalidIntent },
      { status: 400 },
    );
  }

  const { id, title, dueDate, priority, category, notes } = validation.data;

  // Verify todo belongs to this patient
  const existingTodo = await db
    .select()
    .from(todo)
    .where(and(eq(todo.id, id), eq(todo.patientId, patientId)))
    .limit(1);

  if (existingTodo.length === 0) {
    return data({ error: uiCopy.todos.errors.todoNotFound }, { status: 404 });
  }

  const now = new Date();

  // Build update object
  const updates: Record<string, unknown> = {
    updatedAt: now,
  };

  if (title !== undefined) updates.title = title;
  if (dueDate !== undefined) {
    updates.dueDate = dueDate ? new Date(dueDate) : null;
  }
  if (priority !== undefined) updates.priority = priority;
  if (category !== undefined) updates.category = category;
  if (notes !== undefined) updates.notes = notes;

  await db.update(todo).set(updates).where(eq(todo.id, id));

  return data({ success: true });
}

async function handleDelete(
  request: Request,
  patientId: string,
  _userId: string,
  uiCopy: ReturnType<typeof getMergedDictionary>,
) {
  const formData = (await request.json()) as { id?: string };

  if (!formData.id) {
    return data(
      { error: uiCopy.todos.apiErrors.todoIdRequired },
      { status: 400 },
    );
  }

  const id = formData.id;

  // Verify todo belongs to this patient
  const existingTodo = await db
    .select()
    .from(todo)
    .where(and(eq(todo.id, id), eq(todo.patientId, patientId)))
    .limit(1);

  if (existingTodo.length === 0) {
    return data({ error: uiCopy.todos.errors.todoNotFound }, { status: 404 });
  }

  // Soft delete
  const now = new Date();
  await db
    .update(todo)
    .set({ deletedAt: now, updatedAt: now })
    .where(eq(todo.id, id));

  return data({ success: true });
}
