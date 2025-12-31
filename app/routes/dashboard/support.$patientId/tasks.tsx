import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, useLoaderData, useParams } from "react-router";

import { PageHeader } from "~/components/layout/page-header";
import { SupportTaskBoardView } from "~/components/support/task-board";
import { isCaregiverRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { TranslationDictionary } from "~/lib/i18n/types";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import { canManageSupportPatient } from "~/lib/services/support-patient-access.server";
import {
  createSupportTask,
  getSupportPatientTasks,
  moveSupportTask,
  type SupportTaskItemsByColumn,
  updateSupportTaskMetadata,
} from "~/lib/services/support-patient-tasks.server";
import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";
import {
  SUPPORT_TASK_COLUMNS,
  SUPPORT_TASK_PRIORITIES,
  type SupportTaskBoard as SupportTaskBoardData,
  type SupportTaskColumnValue,
  type SupportTaskItem,
} from "~/lib/types/support";

type LoaderData = {
  board: SupportTaskBoardData;
  canManage: boolean;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  const { language } = await resolveRequestLanguage(request);
  if (!patientId) {
    throw new Response(
      getMergedDictionary(language).supportWorkspace.messages.errors[
        "patient-id-required"
      ],
      { status: 400 },
    );
  }

  const user = await requireSupportWorkspaceUser(request, patientId);
  const canManage = await canManageSupportPatient({
    patientId,
    userId: user.id,
    userRole: user.role as
      | "admin"
      | "patient"
      | "caregiver_support"
      | "caregiver_family_doctor"
      | "caregiver_oncologist",
  });
  const taskBoardT = getMergedDictionary(language).dashboard.support.taskBoard;
  const tasksByColumn = await getSupportPatientTasks(patientId);
  const board = buildSupportTaskBoard(taskBoardT, tasksByColumn);

  // Log workspace view
  await logWorkspaceView({
    actorId: user.id,
    patientId,
    tab: "tasks",
  });

  return data<LoaderData>({
    board,
    canManage,
  });
}

function buildSupportTaskBoard(
  taskBoardT: TranslationDictionary["dashboard"]["support"]["taskBoard"],
  tasksByColumn: SupportTaskItemsByColumn,
): SupportTaskBoardData {
  return SUPPORT_TASK_COLUMNS.map((columnId) => ({
    id: columnId,
    title:
      columnId === "todo"
        ? taskBoardT.lanes.todo
        : columnId === "in_progress"
          ? taskBoardT.lanes.inProgress
          : taskBoardT.lanes.done,
    description:
      columnId === "todo"
        ? taskBoardT.laneDescriptions.todo
        : columnId === "in_progress"
          ? taskBoardT.laneDescriptions.inProgress
          : taskBoardT.laneDescriptions.done,
    tasks: tasksByColumn[columnId] ?? [],
  }));
}

export default function SupportPatientTasksRoute() {
  const { board, canManage } = useLoaderData<typeof loader>();
  const params = useParams();
  const pageTitle = useTranslations().supportWorkspace.layout.tabs.tasks;

  return (
    <div className="space-y-6">
      <PageHeader as="h2" size="md" title={pageTitle} />
      <SupportTaskBoardView
        columns={board}
        canManage={canManage}
        patientId={params.patientId}
      />
    </div>
  );
}

export async function action({ request, params }: ActionFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    return data({ error: "patient-id-required" }, { status: 400 });
  }

  const user = await requireSupportWorkspaceUser(request, patientId);
  const canManage = await canManageSupportPatient({
    patientId,
    userId: user.id,
    userRole: user.role as
      | "admin"
      | "patient"
      | "caregiver_support"
      | "caregiver_family_doctor"
      | "caregiver_oncologist",
  });
  const formData = await request.formData();
  const intent = formData.get("_intent");

  if (intent === "create-task") {
    if (!canManage) {
      return data({ error: "permission-denied" }, { status: 403 });
    }
    const title = formData.get("title");
    const column = formData.get("column");
    if (typeof title !== "string" || title.trim().length === 0) {
      return data({ error: "title-required" }, { status: 400 });
    }
    if (!isTaskColumn(column)) {
      return data({ error: "invalid-column" }, { status: 400 });
    }
    try {
      await createSupportTask({
        patientId,
        column,
        title,
        createdBy: user.id,
        assigneeId: isCaregiverRole(user.role) ? user.id : null,
      });
    } catch (error) {
      if (error instanceof Error && error.message === "title-required") {
        return data({ error: error.message }, { status: 400 });
      }
      throw error;
    }
    return data({ status: "success" });
  }

  if (intent === "move-task") {
    if (!canManage) {
      return data({ error: "permission-denied" }, { status: 403 });
    }
    const taskId = formData.get("taskId");
    const column = formData.get("column");
    if (typeof taskId !== "string" || taskId.length === 0) {
      return data({ error: "task-id-required" }, { status: 400 });
    }
    if (!isTaskColumn(column)) {
      return data({ error: "invalid-column" }, { status: 400 });
    }
    const beforeTask = formData.get("beforeTaskId");
    const beforeTaskId =
      typeof beforeTask === "string" && beforeTask.length > 0
        ? beforeTask
        : null;
    if (beforeTaskId === taskId) {
      return data({ status: "noop" });
    }
    try {
      await moveSupportTask({
        patientId,
        taskId,
        column,
        beforeTaskId,
        actorId: user.id,
      });
    } catch (error) {
      if (error instanceof Error && error.message === "task-not-found") {
        return data({ error: error.message }, { status: 404 });
      }
      throw error;
    }
    return data({ status: "success" });
  }

  if (intent === "update-task") {
    if (!canManage) {
      return data({ error: "permission-denied" }, { status: 403 });
    }
    const taskId = formData.get("taskId");
    if (typeof taskId !== "string" || taskId.length === 0) {
      return data({ error: "task-id-required" }, { status: 400 });
    }
    const assignAction = formData.get("assign");

    const hasDueDate = formData.has("dueDate");
    const dueDateValue = formData.get("dueDate");
    let dueDate: Date | null | undefined;
    if (hasDueDate) {
      if (typeof dueDateValue !== "string") {
        return data({ error: "invalid-due-date" }, { status: 400 });
      }
      dueDate =
        dueDateValue.trim().length === 0
          ? null
          : parseDateInput(dueDateValue.trim());
      if (dueDate === undefined) {
        return data({ error: "invalid-due-date" }, { status: 400 });
      }
    }

    let assigneeId: string | null | undefined;
    if (typeof assignAction === "string" && assignAction.length > 0) {
      if (assignAction === "self") {
        assigneeId = user.id;
      } else if (assignAction === "clear") {
        assigneeId = null;
      } else {
        return data({ error: "invalid-assignment" }, { status: 400 });
      }
    }

    let title: string | undefined;
    if (formData.has("title")) {
      const titleValue = formData.get("title");
      if (typeof titleValue !== "string" || titleValue.trim().length === 0) {
        return data({ error: "title-required" }, { status: 400 });
      }
      title = titleValue.trim();
    }

    let description: string | null | undefined;
    if (formData.has("description")) {
      const descriptionValue = formData.get("description");
      if (typeof descriptionValue !== "string") {
        return data({ error: "invalid-description" }, { status: 400 });
      }
      const normalized = descriptionValue.trim();
      description = normalized.length === 0 ? null : normalized;
    }

    let priority: SupportTaskItem["priority"] | undefined;
    if (formData.has("priority")) {
      const priorityValue = formData.get("priority");
      if (!isTaskPriority(priorityValue)) {
        return data({ error: "invalid-priority" }, { status: 400 });
      }
      priority = priorityValue;
    }

    if (
      typeof dueDate === "undefined" &&
      typeof assigneeId === "undefined" &&
      typeof title === "undefined" &&
      typeof description === "undefined" &&
      typeof priority === "undefined"
    ) {
      return data({ error: "no-changes" }, { status: 400 });
    }

    try {
      await updateSupportTaskMetadata({
        patientId,
        taskId,
        dueDate,
        assigneeId,
        title,
        description,
        priority,
        actorId: user.id,
      });
    } catch (error) {
      if (error instanceof Error && error.message === "task-not-found") {
        return data({ error: error.message }, { status: 404 });
      }
      throw error;
    }
    return data({ status: "success" });
  }

  return data({ error: "unsupported-action" }, { status: 400 });
}

function isTaskColumn(value: unknown): value is SupportTaskColumnValue {
  return SUPPORT_TASK_COLUMNS.includes(value as SupportTaskColumnValue);
}

function isTaskPriority(value: unknown): value is SupportTaskItem["priority"] {
  return SUPPORT_TASK_PRIORITIES.includes(value as SupportTaskItem["priority"]);
}

function parseDateInput(value: string): Date | undefined {
  if (!value) return undefined;
  const normalized = value.length === 10 ? `${value}T00:00:00Z` : value;
  const parsed = Date.parse(normalized);
  if (Number.isNaN(parsed)) {
    return undefined;
  }
  return new Date(parsed);
}
