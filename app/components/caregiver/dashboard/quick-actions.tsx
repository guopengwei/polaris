import { ListTodoIcon, MessageSquareIcon, UsersIcon } from "lucide-react";
import { Link } from "react-router";
import { Button } from "~/components/ui/button";
import { useTranslations } from "~/lib/i18n/context";

export function QuickActions() {
  const translations = useTranslations();
  const t = translations.dashboard.caregiver.quickActions;

  return (
    <div className="flex flex-wrap gap-3">
      <Button asChild size="lg" className="h-12 px-6">
        <Link to="/dashboard/caregiver">
          <ListTodoIcon className="mr-2 size-5" />
          {t.openQueue}
        </Link>
      </Button>
      <Button asChild variant="outline" size="lg" className="h-12 px-6">
        <Link to="/dashboard/messages">
          <MessageSquareIcon className="mr-2 size-5" />
          {t.newMessage}
        </Link>
      </Button>
      <Button asChild variant="outline" size="lg" className="h-12 px-6">
        <Link to="/dashboard/patients">
          <UsersIcon className="mr-2 size-5" />
          {t.viewPatients}
        </Link>
      </Button>
    </div>
  );
}
