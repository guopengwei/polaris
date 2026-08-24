import type { ReactNode, Ref } from "react";
import { Container } from "~/components/layout/container";
import { cn } from "~/lib/utils";

type AuthenticatedAppBarProps = {
  leading: ReactNode;
  title: ReactNode;
  accountAction: ReactNode;
  actions?: ReactNode;
  className?: string;
  desktopPresentation?: "inset" | "flat";
  containerWidth?: "capped" | "fluid";
  headerRef?: Ref<HTMLElement>;
};

export function AuthenticatedAppBar({
  leading,
  title,
  accountAction,
  actions,
  className,
  desktopPresentation = "inset",
  containerWidth = "capped",
  headerRef,
}: AuthenticatedAppBarProps) {
  const isInset = desktopPresentation === "inset";

  return (
    <header
      ref={headerRef}
      data-slot="authenticated-app-bar"
      className={cn(
        "sticky top-0 z-app-header border-border/70 border-b bg-background pt-safe print:hidden",
        isInset && "md:border-b-0 md:bg-transparent md:px-6 md:pb-2 lg:px-8",
        className,
      )}
    >
      <Container
        maxWidth={containerWidth === "fluid" ? "none" : "120rem"}
        align="start"
        padding="app"
        className={cn(isInset && "md:px-0")}
      >
        <div
          className={cn(
            "relative flex min-h-14 items-center gap-2",
            isInset &&
              "md:rounded-2xl md:border md:border-border/60 md:bg-background md:px-3 md:py-2 md:shadow-sm",
          )}
        >
          <div className="flex min-w-11 shrink-0 items-center">{leading}</div>
          <div className="pointer-events-none absolute start-1/2 max-w-[48%] -translate-x-1/2 truncate font-semibold text-sm md:pointer-events-auto md:static md:min-w-0 md:max-w-none md:flex-1 md:translate-x-0">
            {title}
          </div>
          <div className="ms-auto flex min-w-11 items-center justify-end gap-1 sm:gap-2">
            {actions}
            {accountAction}
          </div>
        </div>
      </Container>
    </header>
  );
}
