import { useTranslations } from "~/lib/i18n/context";

export function NewMessagesDivider() {
  const t = useTranslations().dashboard.messages;

  return (
    <div className="flex items-center gap-3 py-2" aria-hidden="true">
      <div className="h-px flex-1 bg-primary/40" />
      <span className="font-medium text-primary text-xs">
        {t.newMessagesDivider}
      </span>
      <div className="h-px flex-1 bg-primary/40" />
    </div>
  );
}
