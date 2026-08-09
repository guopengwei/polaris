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
    <div
      className={cn(
        "grid h-[calc(100dvh-9rem-env(safe-area-inset-bottom))] min-h-96 w-full grid-cols-1 grid-rows-1 overflow-hidden bg-background md:h-[calc(100dvh-8rem)] lg:grid-cols-[320px_1fr] lg:rounded-xl lg:border lg:shadow-sm xl:grid-cols-[360px_1fr]",
        className,
      )}
    >
      <aside
        className={cn(
          "col-start-1 row-start-1 flex h-full flex-col border-r bg-muted/5 transition-transform duration-200 ease-out lg:col-auto lg:row-auto lg:translate-x-0", // Always visible on desktop
          isSidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {sidebar}
      </aside>
      <div
        className={cn(
          "col-start-1 row-start-1 flex h-full min-w-0 flex-col bg-background transition-transform duration-200 ease-out lg:col-auto lg:row-auto lg:translate-x-0", // Always visible on desktop
          isSidebarOpen ? "translate-x-full" : "translate-x-0",
        )}
      >
        {children}
      </div>
    </div>
  );
}
