import {
  Activity,
  Atom,
  BookOpen,
  Bot,
  Calendar,
  CheckSquare,
  FileText,
  Globe,
  LayoutDashboard,
  type LucideIcon,
  MessageSquare,
  Microscope,
  Search,
  Shield,
  Stethoscope,
  TestTube,
} from "lucide-react";
import { Link } from "react-router";
import { Badge } from "~/components/ui/badge";
import { useTranslations } from "~/lib/i18n/context";
import { supportPatientRoutes } from "~/lib/routes";
import type { PatientWorkspaceTab } from "~/lib/types/support";
import { cn } from "~/lib/utils";
import { WorkspaceNavCategory } from "./workspace-nav-category";

const TAB_ICONS: Record<PatientWorkspaceTab, LucideIcon> = {
  summary: LayoutDashboard,
  documents: FileText,
  messages: MessageSquare,
  tasks: CheckSquare,
  "self-reports": Activity,
  timeline: Calendar,
  guidelines: BookOpen,
  biomarkers: Microscope,
  trials: TestTube,
  "molecular-tumor-board": Atom,
  assistant: Bot,
  "deep-search": Search,
  "second-opinion": Stethoscope,
  access: Shield,
  "research-contribution": Globe,
};

// Extract nav item to separate component for proper reconciliation
function WorkspaceNavItem({
  tab,
  patientId,
  currentTab,
  labels,
  unreadCounts,
  onSelect,
}: {
  tab: PatientWorkspaceTab;
  patientId: string;
  currentTab: PatientWorkspaceTab;
  labels: Record<PatientWorkspaceTab, string>;
  unreadCounts?: { messages?: number; tasks?: number };
  onSelect?: () => void;
}) {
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

  const Icon = TAB_ICONS[tab];
  const isActive = currentTab === tab;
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
      onClick={onSelect}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-md px-3 py-2 font-medium text-sm transition-colors",
        isActive
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 break-words">{labels[tab]}</span>
      {typeof unreadCount === "number" && unreadCount > 0 && (
        <Badge
          variant="default"
          className="flex size-4 items-center justify-center p-0 text-[8px]"
        >
          {unreadCount}
        </Badge>
      )}
    </Link>
  );
}

type WorkspaceSidebarProps = {
  patientId: string;
  currentTab: PatientWorkspaceTab;
  tabs: PatientWorkspaceTab[];
  unreadCounts?: {
    messages?: number;
    tasks?: number;
  };
  onSelect?: () => void;
  className?: string;
};

function ConditionalNavItem({
  tab,
  tabs,
  patientId,
  currentTab,
  labels,
  unreadCounts,
  onSelect,
}: {
  tab: PatientWorkspaceTab;
  tabs: PatientWorkspaceTab[];
  patientId: string;
  currentTab: PatientWorkspaceTab;
  labels: Record<PatientWorkspaceTab, string>;
  unreadCounts?: { messages?: number; tasks?: number };
  onSelect?: () => void;
}) {
  if (!tabs.includes(tab)) return null;
  return (
    <WorkspaceNavItem
      key={tab}
      tab={tab}
      patientId={patientId}
      currentTab={currentTab}
      labels={labels}
      unreadCounts={unreadCounts}
      onSelect={onSelect}
    />
  );
}

export function WorkspaceSidebar({
  patientId,
  currentTab,
  tabs,
  unreadCounts,
  onSelect,
  className,
}: WorkspaceSidebarProps) {
  const translations = useTranslations();
  const t = translations.supportWorkspace.layout;
  const labels = t.tabs;
  const categories = t.categories;

  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-6", className)}>
      <WorkspaceNavCategory label={categories.overview}>
        <ConditionalNavItem
          tab="summary"
          tabs={tabs}
          patientId={patientId}
          currentTab={currentTab}
          labels={labels}
          unreadCounts={unreadCounts}
          onSelect={onSelect}
        />
      </WorkspaceNavCategory>

      <WorkspaceNavCategory label={categories.care}>
        <ConditionalNavItem
          tab="documents"
          tabs={tabs}
          patientId={patientId}
          currentTab={currentTab}
          labels={labels}
          unreadCounts={unreadCounts}
          onSelect={onSelect}
        />
        <ConditionalNavItem
          tab="messages"
          tabs={tabs}
          patientId={patientId}
          currentTab={currentTab}
          labels={labels}
          unreadCounts={unreadCounts}
          onSelect={onSelect}
        />
        <ConditionalNavItem
          tab="tasks"
          tabs={tabs}
          patientId={patientId}
          currentTab={currentTab}
          labels={labels}
          unreadCounts={unreadCounts}
          onSelect={onSelect}
        />
        <ConditionalNavItem
          tab="self-reports"
          tabs={tabs}
          patientId={patientId}
          currentTab={currentTab}
          labels={labels}
          unreadCounts={unreadCounts}
          onSelect={onSelect}
        />
        <ConditionalNavItem
          tab="timeline"
          tabs={tabs}
          patientId={patientId}
          currentTab={currentTab}
          labels={labels}
          unreadCounts={unreadCounts}
          onSelect={onSelect}
        />
      </WorkspaceNavCategory>

      <WorkspaceNavCategory label={categories.clinical}>
        <ConditionalNavItem
          tab="guidelines"
          tabs={tabs}
          patientId={patientId}
          currentTab={currentTab}
          labels={labels}
          unreadCounts={unreadCounts}
          onSelect={onSelect}
        />
        <ConditionalNavItem
          tab="biomarkers"
          tabs={tabs}
          patientId={patientId}
          currentTab={currentTab}
          labels={labels}
          unreadCounts={unreadCounts}
          onSelect={onSelect}
        />
        <ConditionalNavItem
          tab="trials"
          tabs={tabs}
          patientId={patientId}
          currentTab={currentTab}
          labels={labels}
          unreadCounts={unreadCounts}
          onSelect={onSelect}
        />
        <ConditionalNavItem
          tab="molecular-tumor-board"
          tabs={tabs}
          patientId={patientId}
          currentTab={currentTab}
          labels={labels}
          unreadCounts={unreadCounts}
          onSelect={onSelect}
        />
      </WorkspaceNavCategory>

      <WorkspaceNavCategory label={categories.aiTools}>
        <ConditionalNavItem
          tab="assistant"
          tabs={tabs}
          patientId={patientId}
          currentTab={currentTab}
          labels={labels}
          unreadCounts={unreadCounts}
          onSelect={onSelect}
        />
        <ConditionalNavItem
          tab="deep-search"
          tabs={tabs}
          patientId={patientId}
          currentTab={currentTab}
          labels={labels}
          unreadCounts={unreadCounts}
          onSelect={onSelect}
        />
        <ConditionalNavItem
          tab="second-opinion"
          tabs={tabs}
          patientId={patientId}
          currentTab={currentTab}
          labels={labels}
          unreadCounts={unreadCounts}
          onSelect={onSelect}
        />
      </WorkspaceNavCategory>

      <WorkspaceNavCategory label={categories.settings}>
        <ConditionalNavItem
          tab="access"
          tabs={tabs}
          patientId={patientId}
          currentTab={currentTab}
          labels={labels}
          unreadCounts={unreadCounts}
          onSelect={onSelect}
        />
        <ConditionalNavItem
          tab="research-contribution"
          tabs={tabs}
          patientId={patientId}
          currentTab={currentTab}
          labels={labels}
          unreadCounts={unreadCounts}
          onSelect={onSelect}
        />
      </WorkspaceNavCategory>
    </div>
  );
}
