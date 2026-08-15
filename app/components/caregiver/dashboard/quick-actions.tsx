import { ListTodoIcon, MessageSquareIcon, UsersIcon } from "lucide-react";
import { Link } from "react-router";
import { Button } from "~/components/ui/button";
import { useTranslations } from "~/lib/i18n/context";
import { supportRoutes } from "~/lib/routes";

export function QuickActions() {
  const translations = useTranslations();
  const t = translations.dashboard.caregiver.quickActions;

  return (
    <div className="flex flex-wrap gap-3">
      <Button asChild size="lg" className="h-12 px-6">
        <Link to={supportRoutes.queue()}>
          <ListTodoIcon className="mr-2 size-5" aria-hidden />
          {t.openQueue}
        </Link>
      </Button>
      <Button asChild variant="outline" size="lg" className="h-12 px-6">
        <Link to={supportRoutes.messages()}>
          <MessageSquareIcon className="mr-2 size-5" aria-hidden />
          {t.newMessage}
        </Link>
      </Button>
      <Button asChild variant="outline" size="lg" className="h-12 px-6">
        <Link to={supportRoutes.patients()}>
          <UsersIcon className="mr-2 size-5" aria-hidden />
          {t.viewPatients}
        </Link>
      </Button>
    </div>
  );
}
