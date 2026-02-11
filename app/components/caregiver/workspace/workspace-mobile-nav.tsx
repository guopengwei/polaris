import { MenuIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "~/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "~/components/ui/sheet";
import { useTranslations } from "~/lib/i18n/context";
import type { PatientWorkspaceTab } from "~/lib/types/support";
import { WorkspaceSidebar } from "./workspace-sidebar";

type WorkspaceMobileNavProps = {
  patientId: string;
  patientName: string;
  currentTab: PatientWorkspaceTab;
  tabs: PatientWorkspaceTab[];
  unreadCounts?: {
    messages?: number;
    tasks?: number;
  };
};

export function WorkspaceMobileNav({
  patientId,
  patientName,
  currentTab,
  tabs,
  unreadCounts,
}: WorkspaceMobileNavProps) {
  const [isOpen, setIsOpen] = useState(false);
  const translations = useTranslations();
  const t = translations.supportWorkspace.layout;
  const labels = t.tabs;

  return (
    <div className="lg:hidden">
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button
            variant="outline"
            className="flex h-12 w-full items-center justify-between gap-2 px-4"
          >
            <div className="flex items-center gap-2 overflow-hidden">
              <MenuIcon className="size-4 shrink-0" />
              <span className="truncate font-semibold">
                {labels[currentTab]}
              </span>
            </div>
            <span className="shrink-0 text-muted-foreground text-xs">
              {t.categories?.navigation ?? "Navigation"}
            </span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-[280px] p-0">
          <SheetHeader className="border-border/50 border-b p-6">
            <SheetTitle className="flex flex-col gap-1 text-left">
              <span className="font-normal text-muted-foreground text-xs">
                {t.categories?.patientWorkspace ?? "Patient Workspace"}
              </span>
              <span className="truncate">{patientName}</span>
            </SheetTitle>
          </SheetHeader>
          <div className="p-4">
            <WorkspaceSidebar
              patientId={patientId}
              currentTab={currentTab}
              tabs={tabs}
              unreadCounts={unreadCounts}
              onSelect={() => setIsOpen(false)}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
