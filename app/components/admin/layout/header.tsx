import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { LanguageSwitcher } from "~/components/language-switcher";
import { Separator } from "~/components/ui/separator";
import { SidebarTrigger } from "~/components/ui/sidebar";
import { Breadcrumbs } from "./breadcrumbs";

export function AppHeader() {
  return (
    <header className="flex h-12 shrink-0 gap-2 border-border/60 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
      <div className="flex w-full items-center justify-between px-4 sm:px-6">
        <div className="flex items-center">
          <SidebarTrigger className="-ml-1.5" />
          <Separator orientation="vertical" className="!h-4 mr-3.5 ml-2" />
          <Breadcrumbs />
        </div>
        <div className="flex items-center gap-2">
          <ColorSchemeToggle />
          <LanguageSwitcher size="sm" />
        </div>
      </div>
    </header>
  );
}
