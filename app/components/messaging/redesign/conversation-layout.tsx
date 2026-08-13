import { MOBILE_CONTENT_CANVAS_CLASS_NAME } from "~/components/layout/mobile-content-canvas";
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
        MOBILE_CONTENT_CANVAS_CLASS_NAME,
        "grid grid-cols-1 grid-rows-1 overflow-hidden bg-background md:h-[calc(100vh-theme(spacing.16))] lg:grid-cols-[320px_1fr] lg:rounded-xl lg:border lg:shadow-sm xl:grid-cols-[360px_1fr]",
        className,
      )}
    >
      <aside
        className={cn(
          "col-start-1 row-start-1 flex h-full flex-col border-r bg-muted/5 transition-transform duration-200 ease-out lg:col-auto lg:row-auto lg:translate-x-0", // Always visible on desktop
          isSidebarOpen
            ? "translate-x-0"
            : "ltr:-translate-x-full rtl:translate-x-full",
        )}
      >
        {sidebar}
      </aside>
      <main
        className={cn(
          "col-start-1 row-start-1 flex h-full min-w-0 flex-col bg-background transition-transform duration-200 ease-out lg:col-auto lg:row-auto lg:translate-x-0", // Always visible on desktop
          isSidebarOpen
            ? "ltr:translate-x-full rtl:-translate-x-full"
            : "translate-x-0",
        )}
      >
        {children}
      </main>
    </div>
  );
}
