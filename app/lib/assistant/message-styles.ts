import { cn } from "~/lib/utils";

type AssistantWorkspaceMessageRole = "user" | "assistant";

export function getAssistantMessageContentClassName(
  role: AssistantWorkspaceMessageRole,
) {
  if (role === "user") {
    return cn(
      "group-[.is-user]:!rounded-2xl",
      "group-[.is-user]:!bg-primary",
      "group-[.is-user]:!px-5",
      "group-[.is-user]:!py-3.5",
      "group-[.is-user]:!text-primary-foreground",
      "shadow-sm",
    );
  }

  return cn("rounded-2xl bg-card px-5 py-3.5 shadow-sm ring-1 ring-border/60");
}
