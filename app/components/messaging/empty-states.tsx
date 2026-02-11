import { MessageSquareIcon, UsersIcon } from "lucide-react";
import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { useTranslations } from "~/lib/i18n/context";

interface EmptyThreadsProps {
  userRole: "patient" | "caregiver";
}

export function EmptyThreads({ userRole }: EmptyThreadsProps) {
  const t = useTranslations().dashboard.messages;

  return (
    <WorkspaceActionCard
      title={t.emptyThreads.title}
      description={
        userRole === "patient"
          ? t.emptyThreads.descriptionPatient
          : t.emptyThreads.descriptionCaregiver
      }
      icon={<UsersIcon className="size-5" aria-hidden />}
    />
  );
}

export function SelectThreadPlaceholder() {
  const t = useTranslations().dashboard.messages;

  return (
    <WorkspaceActionCard
      title={t.selectThread.title}
      description={t.selectThread.description}
      icon={<MessageSquareIcon className="size-5" aria-hidden />}
    />
  );
}

export function EmptyThread() {
  const t = useTranslations().dashboard.messages;

  return (
    <WorkspaceActionCard
      title={t.threadEmptyState.title}
      description={t.threadEmptyState.description}
      icon={<MessageSquareIcon className="size-5" aria-hidden />}
    />
  );
}
