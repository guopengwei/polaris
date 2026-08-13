import { MenuIcon } from "lucide-react";
import { useState } from "react";
import { Badge } from "~/components/ui/badge";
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
  const t = useTranslations().supportWorkspace.layout;
  const unreadCount =
    currentTab === "messages"
      ? unreadCounts?.messages
      : currentTab === "tasks"
        ? unreadCounts?.tasks
        : undefined;

  return (
    <div className="border-border border-y lg:hidden">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="break-words font-semibold text-sm">
            {t.tabs[currentTab]}
          </span>
          {typeof unreadCount === "number" && unreadCount > 0 ? (
            <Badge variant="secondary">{unreadCount}</Badge>
          ) : null}
        </div>

        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              className="min-h-11 max-w-[55%] shrink-0 gap-2 px-2"
            >
              <MenuIcon className="size-4" aria-hidden />
              <span className="break-words text-end leading-tight">
                {t.categories?.navigation ?? "Navigation"}
              </span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[min(20rem,90vw)] p-0">
            <SheetHeader className="border-border/50 border-b p-6">
              <SheetTitle className="flex flex-col gap-1 text-start">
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
    </div>
  );
}
