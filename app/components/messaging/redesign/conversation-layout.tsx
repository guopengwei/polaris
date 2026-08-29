import {
  DASHBOARD_SPLIT_PANE_CLASS_NAME,
  DashboardPage,
} from "~/components/layout/dashboard-shell";
import { cn } from "~/lib/utils";

interface ConversationLayoutProps {
  sidebar: React.ReactNode;
  children: React.ReactNode;
  isSidebarOpen: boolean; // on mobile, true if no thread selected (sidebar visible)
  className?: string;
}

export function ConversationLayout({
  sidebar,
  children,
  isSidebarOpen,
  className,
}: ConversationLayoutProps) {
  return (
    <DashboardPage
      presentation="canvas"
      className={cn(
        DASHBOARD_SPLIT_PANE_CLASS_NAME,
        "grid grid-cols-1 grid-rows-1 overflow-hidden bg-background lg:rounded-xl lg:border lg:shadow-sm",
        className,
      )}
    >
      <aside
        className={cn(
          "col-start-1 row-start-1 flex h-full flex-col border-e bg-muted/5 transition-transform duration-200 ease-out lg:col-auto lg:row-auto lg:translate-x-0", // Always visible on desktop
          isSidebarOpen
            ? "translate-x-0"
            : "ltr:-translate-x-full rtl:translate-x-full",
        )}
      >
        {sidebar}
      </aside>
      <section
        className={cn(
          "col-start-1 row-start-1 flex h-full min-w-0 flex-col bg-background transition-transform duration-200 ease-out lg:col-auto lg:row-auto lg:translate-x-0", // Always visible on desktop
          isSidebarOpen
            ? "ltr:translate-x-full rtl:-translate-x-full"
            : "translate-x-0",
        )}
      >
        {children}
      </section>
    </DashboardPage>
  );
}
