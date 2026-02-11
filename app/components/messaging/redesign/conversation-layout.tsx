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
        "grid h-[calc(100vh-theme(spacing.16))] w-full overflow-hidden bg-background lg:grid-cols-[320px_1fr] lg:rounded-xl lg:border lg:shadow-sm xl:grid-cols-[360px_1fr]",
        className,
      )}
    >
      <aside
        className={cn(
          "flex h-full flex-col border-r bg-muted/5 lg:flex", // Always show on desktop
          !isSidebarOpen && "hidden", // Hide on mobile if thread is open
        )}
      >
        {sidebar}
      </aside>
      <main
        className={cn(
          "flex h-full min-w-0 flex-col bg-background lg:flex", // Always show on desktop
          isSidebarOpen && "hidden lg:flex", // Hide on mobile if sidebar is open
        )}
      >
        {children}
      </main>
    </div>
  );
}
