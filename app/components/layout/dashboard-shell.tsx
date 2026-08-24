import type { CSSProperties, ReactNode } from "react";
import { SidebarInset, SidebarProvider } from "~/components/ui/sidebar";
import { cn } from "~/lib/utils";

export const DASHBOARD_PRIMARY_NAVIGATION_WIDTH = "clamp(12rem, 15vw, 14rem)";

export const DASHBOARD_SPLIT_PANE_CLASS_NAME =
  "grid min-w-0 gap-4 md:gap-6 lg:grid-cols-[clamp(16rem,24vw,22rem)_minmax(0,1fr)]";

export const DASHBOARD_COMPACT_FILTER_CLASS_NAME = "w-full sm:max-w-60";

type DashboardShellProps = {
  navigation: ReactNode;
  topBar: ReactNode;
  bottomNavigation: ReactNode;
  children: ReactNode;
  className?: string;
};

/**
 * The single layout seam for every dashboard experience. It owns the primary
 * navigation provider, responsive viewport, gutters, and mobile safe area.
 */
export function DashboardShell({
  navigation,
  topBar,
  bottomNavigation,
  children,
  className,
}: DashboardShellProps) {
  return (
    <SidebarProvider
      defaultOpen
      style={
        {
          "--sidebar-width": DASHBOARD_PRIMARY_NAVIGATION_WIDTH,
          "--sidebar-width-icon": "3.5rem",
        } as CSSProperties
      }
    >
      {navigation}
      <SidebarInset className="min-h-svh min-w-0 overflow-x-clip">
        {topBar}
        <div
          data-slot="dashboard-viewport"
          className="flex min-h-0 min-w-0 flex-1 flex-col bg-background md:bg-muted/10"
        >
          <div
            data-slot="dashboard-content"
            className={cn(
              "flex min-h-0 w-full min-w-0 flex-1 flex-col gap-4 px-3 py-4 pb-[calc(4rem+env(safe-area-inset-bottom))] text-base sm:px-6 md:gap-8 md:py-8 md:pb-8 lg:px-8 [&>*]:w-full [&>*]:min-w-0",
              className,
            )}
          >
            {children}
          </div>
        </div>
        {bottomNavigation}
      </SidebarInset>
    </SidebarProvider>
  );
}

type DashboardPageProps = React.ComponentProps<"div"> & {
  presentation?: "flow" | "canvas";
  measure?: "fluid" | "reader";
};

/** A dashboard page root. Flow pages scroll naturally; canvas pages fill the shell. */
export function DashboardPage({
  presentation = "flow",
  measure = "fluid",
  className,
  ...props
}: DashboardPageProps) {
  return (
    <div
      data-slot="dashboard-page"
      data-presentation={presentation}
      data-measure={measure}
      className={cn(
        "w-full min-w-0",
        presentation === "flow" && "flex flex-col gap-4 md:gap-8",
        presentation === "canvas" &&
          "flex min-h-0 flex-1 flex-col overflow-hidden",
        measure === "reader" && "mx-auto max-w-4xl",
        className,
      )}
      {...props}
    />
  );
}
