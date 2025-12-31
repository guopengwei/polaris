import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { LanguageSwitcher } from "~/components/language-switcher";
import { Container } from "~/components/layout/container";
import { Separator } from "~/components/ui/separator";
import { SidebarTrigger } from "~/components/ui/sidebar";
import { Breadcrumbs } from "./breadcrumbs";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-app-header border-border/60 border-b bg-background/60 pt-safe backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <Container className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="flex items-center">
          <SidebarTrigger className="-ml-1.5" />
          <Separator orientation="vertical" className="!h-4 mr-3.5 ml-2" />
          <Breadcrumbs />
        </div>
        <div className="flex items-center gap-2">
          <ColorSchemeToggle />
          <LanguageSwitcher size="sm" />
        </div>
      </Container>
    </header>
  );
}
