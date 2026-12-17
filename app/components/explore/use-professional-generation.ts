import { type FormEvent, useState } from "react";
import { useFetcher } from "react-router";
import { useWorkflowControlsCopy } from "~/lib/i18n/workflow-controls-copy";

type Intent = "scheduleHisExport" | "schedulePatientEducation";
type Receipt = {
  operationId?: string | null;
  intent?: Intent;
  success: boolean;
  error?: string;
};

export function useProfessionalGeneration(intent: Intent) {
  const fetcher = useFetcher<Receipt>();
  const copy = useWorkflowControlsCopy();
  const [pendingOperation, setPendingOperation] = useState<string | null>(null);
  const response = fetcher.data;
  const failure =
    fetcher.state === "idle" &&
    pendingOperation &&
    response?.operationId === pendingOperation &&
    response.intent === intent &&
    !response.success
      ? response.error === "payment_required"
        ? copy.billing
        : copy.failed
      : null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (fetcher.state !== "idle") return;
    const operationId = crypto.randomUUID();
    const formData = new FormData(event.currentTarget);
    formData.set("operationId", operationId);
    setPendingOperation(operationId);
    void fetcher.submit(formData, { method: "post" });
  }

  return { fetcher, failure, submit };
}
