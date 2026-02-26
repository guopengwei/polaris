import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { Container } from "~/components/layout/container";
import { Separator } from "~/components/ui/separator";
import { SidebarTrigger } from "~/components/ui/sidebar";
import { Breadcrumbs } from "./breadcrumbs";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-app-header px-4 pt-safe pb-2 sm:px-6 lg:px-8 print:hidden">
      <Container maxWidth="120rem" align="start" padding="none">
        <div className="relative flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-border/60 bg-background/95 px-2 py-2 shadow-sm backdrop-blur-sm sm:px-3">
          <div className="flex min-w-0 items-center">
            <SidebarTrigger className="size-10 md:size-9" />
            <Separator orientation="vertical" className="mx-2 h-5" />
            <div className="min-w-0 text-sm">
              <Breadcrumbs />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ColorSchemeToggle className="size-10 md:size-9" />
          </div>
        </div>
      </Container>
    </header>
  );
}
