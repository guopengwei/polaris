import { and, desc, eq, isNull } from "drizzle-orm";
import { data } from "react-router";
import { db } from "~/lib/database/db.server";
import { todo, user } from "~/lib/database/schema";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import { queueCreatedTask } from "~/lib/services/task-mail.server";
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

  await assertPatientCapability(
    currentUser.id,
    patientId,
    "task.read",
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

  await assertPatientCapability(
    currentUser.id,
    patientId,
    "task.write",
    uiCopy.common.messages.forbidden,
  );

  const method = request.method;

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

  await queueCreatedTask(patientId, todoId);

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
