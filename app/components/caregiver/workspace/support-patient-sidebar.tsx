import { ArrowLeftIcon, CircleAlertIcon } from "lucide-react";
import { Link } from "react-router";
import { AppLogo } from "~/components/app-logo";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "~/components/ui/sidebar";
import { useAttentionCopy } from "~/lib/i18n/attention-copy";
import { useTranslations } from "~/lib/i18n/context";
import { supportRoutes } from "~/lib/routes";
import type { PatientWorkspaceTab } from "~/lib/types/support";
import { WorkspaceSidebar } from "./workspace-sidebar";

type SupportPatientSidebarProps = {
  attentionCount?: number;
  patientId: string;
  patientName: string;
  currentTab: PatientWorkspaceTab;
  tabs: PatientWorkspaceTab[];
  unreadCounts: { messages: number; tasks: number };
};

export function SupportPatientSidebar({
  patientId,
  attentionCount = 0,
  patientName,
  currentTab,
  tabs,
  unreadCounts,
}: SupportPatientSidebarProps) {
  const attentionCopy = useAttentionCopy();
  const t = useTranslations().supportWorkspace.layout;

  return (
    <Sidebar variant="inset" collapsible="offcanvas">
      <SidebarHeader className="gap-3 border-sidebar-border/60 border-b pb-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link to={supportRoutes.hub()} prefetch="intent">
                <AppLogo />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip={t.backToPatients}>
              <Link to={supportRoutes.hub()} prefetch="intent">
                <ArrowLeftIcon aria-hidden />
                <span>{t.backToPatients}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <p className="truncate px-2 font-semibold text-sm" title={patientName}>
          {patientName}
        </p>
      </SidebarHeader>
      <SidebarContent className="px-3 py-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link
                to={`/dashboard/support/patients/${patientId}/needs-attention`}
              >
                <CircleAlertIcon aria-hidden />
                <span>
                  {attentionCopy.title} ({attentionCount})
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <WorkspaceSidebar
          patientId={patientId}
          currentTab={currentTab}
          tabs={tabs}
          unreadCounts={unreadCounts}
        />
      </SidebarContent>
    </Sidebar>
  );
}
