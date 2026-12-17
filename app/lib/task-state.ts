import type { SupportTaskColumnValue } from "~/lib/types/support";

/** Legacy rows retain both values until an explicit completion or lane decision. */
export function hasTaskCompletionConflict(
  completed: boolean,
  column: SupportTaskColumnValue,
): boolean {
  return completed !== (column === "done");
}

export type TaskMutationReceipt = {
  status: "success";
  operationId: string;
  patientId: string;
  taskId: string;
  intent: "create" | "create-task" | "update-task";
};

export function readTaskOperationId(formData: FormData): string | null {
  const value = formData.get("operationId");
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
    ? value
    : null;
}

export function matchesTaskReceipt(
  receipt: unknown,
  expected: {
    intent: TaskMutationReceipt["intent"];
    operationId: string | null;
    patientId?: string;
    taskId?: string;
  },
): receipt is TaskMutationReceipt {
  return Boolean(
    expected.operationId &&
      receipt &&
      typeof receipt === "object" &&
      "status" in receipt &&
      receipt.status === "success" &&
      "intent" in receipt &&
      receipt.intent === expected.intent &&
      "operationId" in receipt &&
      receipt.operationId === expected.operationId &&
      "patientId" in receipt &&
      typeof receipt.patientId === "string" &&
      "taskId" in receipt &&
      typeof receipt.taskId === "string" &&
      (!expected.patientId || receipt.patientId === expected.patientId) &&
      (!expected.taskId || receipt.taskId === expected.taskId),
  );
}
