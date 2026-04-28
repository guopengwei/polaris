import { MenuIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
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
import { supportPatientRoutes } from "~/lib/routes";
import type { PatientWorkspaceTab } from "~/lib/types/support";
import { cn } from "~/lib/utils";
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
  const tabListRef = useRef<HTMLDivElement>(null);
  const translations = useTranslations();
  const t = translations.supportWorkspace.layout;
  const labels = t.tabs;

  const buildPath = (tab: PatientWorkspaceTab) => {
    const segments: Record<PatientWorkspaceTab, string | null> = {
      summary: null,
      documents: "documents",
      messages: "messages",
      tasks: "tasks",
      access: "access",
      "research-contribution": "research-contribution",
      guidelines: "guidelines",
      trials: "trials",
      biomarkers: "biomarkers",
      timeline: "timeline",
      assistant: "assistant",
      "self-reports": "self-reports",
      "deep-search": "deep-search",
      "second-opinion": "second-opinion",
      "molecular-tumor-board": "molecular-tumor-board",
    };

    const segment = segments[tab];
    const workspacePath = supportPatientRoutes.workspace(patientId);
    return segment ? `${workspacePath}/${segment}` : workspacePath;
  };

  useEffect(() => {
    const activeTab = tabListRef.current?.querySelector<HTMLElement>(
      `[data-tab='${currentTab}']`,
    );
    activeTab?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [currentTab]);

  return (
    <div className="lg:hidden">
      <div className="flex items-center gap-2">
        <div
          ref={tabListRef}
          className="scroll-momentum scrollbar-hide snap-x-mandatory flex flex-1 gap-2 overflow-x-auto py-1"
        >
          {tabs.map((tab) => {
            const isActive = tab === currentTab;
            const unreadCount =
              tab === "messages"
                ? unreadCounts?.messages
                : tab === "tasks"
                  ? unreadCounts?.tasks
                  : undefined;

            return (
              <Link
                key={tab}
                to={buildPath(tab)}
                prefetch="intent"
                data-active={isActive ? "true" : "false"}
                data-tab={tab}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex min-h-10 shrink-0 snap-start items-center whitespace-nowrap rounded-full border px-4 text-sm",
                  isActive
                    ? "border-primary/30 bg-primary/10 font-semibold text-primary"
                    : "border-border/60 bg-background font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {labels[tab]}
                {typeof unreadCount === "number" && unreadCount > 0 && (
                  <Badge
                    variant="default"
                    className="-right-1 -top-1 absolute flex size-4 items-center justify-center p-0 text-[8px]"
                  >
                    {unreadCount}
                  </Badge>
                )}
              </Link>
            );
          })}
        </div>

        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="min-h-10 min-w-10 shrink-0"
            >
              <MenuIcon className="size-4" />
              <span className="sr-only">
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
    </div>
  );
}
