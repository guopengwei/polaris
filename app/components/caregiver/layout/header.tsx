import { ListTodoIcon, MessageSquareIcon, UsersIcon } from "lucide-react";
import { memo } from "react";
import { Link } from "react-router";
import { DashboardTopBar } from "~/components/layout/dashboard-top-bar";
import { Button } from "~/components/ui/button";
import { useTranslations } from "~/lib/i18n/context";
import { supportRoutes } from "~/lib/routes";

export const SupportTeamHeader = memo(function SupportTeamHeader() {
  const { dashboard: t } = useTranslations();
  const actions = [
    {
      to: supportRoutes.patients(),
      label: t.sidebarCaregiver.items.myPatients,
      icon: <UsersIcon className="size-4" aria-hidden />,
    },
    {
      to: supportRoutes.messages(),
      label: t.sidebarCaregiver.items.messages,
      icon: <MessageSquareIcon className="size-4" aria-hidden />,
    },
    {
      to: supportRoutes.tasks(),
      label: t.sidebarCaregiver.items.todos,
      icon: <ListTodoIcon className="size-4" aria-hidden />,
    },
  ];

  return (
    <DashboardTopBar
      mobileRootPaths={[supportRoutes.hub()]}
      mobileContext={
        <div className="flex min-h-14 min-w-full items-center px-3 py-2">
          <div className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-2">
            <UsersIcon className="size-4 text-primary" aria-hidden />
            <span className="font-semibold text-foreground text-sm">
              {t.sidebarCaregiver.supportHub}
            </span>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-2">
          <UsersIcon className="size-4 text-primary" aria-hidden />
          <span className="font-semibold text-foreground text-sm">
            {t.sidebarCaregiver.supportHub}
          </span>
        </div>
        <div className="hidden flex-wrap items-center gap-2 md:flex">
          {actions.map((action) => (
            <Button
              key={action.to}
              variant="outline"
              size="sm"
              className="min-h-10 gap-2 shadow-sm"
              asChild
            >
              <Link to={action.to} prefetch="intent">
                {action.icon}
                <span className="font-medium">{action.label}</span>
              </Link>
            </Button>
          ))}
        </div>
      </div>
    </DashboardTopBar>
  );
});
