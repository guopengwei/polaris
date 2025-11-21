import { memo } from "react";
import { Breadcrumbs } from "~/components/admin/layout/breadcrumbs";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { LanguageSwitcher } from "~/components/language-switcher";
import { Separator } from "~/components/ui/separator";
import { SidebarTrigger } from "~/components/ui/sidebar";

export const CaregiverHeader = memo(function CaregiverHeader() {
  return (
    <header className="border-border/60 border-b bg-background/60 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-sm">
          <SidebarTrigger className="-ml-1.5 sm:-ml-0" />
          <Separator orientation="vertical" className="hidden h-5 sm:block" />
          <Breadcrumbs />
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher size="sm" />
          <ColorSchemeToggle />
        </div>
      </div>
    </header>
  );
});
