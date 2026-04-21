import { useCallback, useMemo } from "react";

import { Button } from "~/components/ui/button";
import { Markdown } from "~/components/ui/markdown";
import type { MarkdownComponents } from "~/components/ui/markdown-types";
import { cn } from "~/lib/utils";

import { MtbReferencesPanel } from "./MtbReferencesPanel";

export type MtbClinicalReportTab = {
  value: string;
  label: string;
  shortLabel: string;
  markdown: string;
};

function resolveSectionId(tabValue: string) {
  return `mtb-section-${tabValue}`;
}

export function MtbClinicalReportPanel({
  tabs,
  activeTab,
  onSelectTab,
  reportMarkdownClassName,
  reportMarkdownComponents,
  openReferencesLabel,
  openSourceLabel,
  emptyReferencesLabel,
  backToOverviewLabel,
}: {
  tabs: MtbClinicalReportTab[];
  activeTab: string;
  onSelectTab: (tabValue: string) => void;
  reportMarkdownClassName: string;
  reportMarkdownComponents: MarkdownComponents;
  openReferencesLabel: string;
  openSourceLabel: string;
  emptyReferencesLabel: string;
  backToOverviewLabel: string;
}) {
  const activeTabData =
    tabs.find((tab) => tab.value === activeTab) ?? tabs[0] ?? null;
  const firstNonReferencesTab =
    tabs.find((tab) => tab.value !== "references") ?? tabs[0] ?? null;
  const hasReferencesTab = tabs.some((tab) => tab.value === "references");

  const sectionIdByValue = useMemo(
    () => new Map(tabs.map((tab) => [tab.value, resolveSectionId(tab.value)])),
    [tabs],
  );

  const scrollToTab = useCallback(
    (tabValue: string, behavior: ScrollBehavior = "smooth") => {
      const sectionId = sectionIdByValue.get(tabValue);
      if (!sectionId) return;

      const target = document.getElementById(sectionId);
      if (!target) return;

      target.scrollIntoView({ behavior, block: "start" });
    },
    [sectionIdByValue],
  );

  const handleSelectTab = useCallback(
    (tabValue: string) => {
      if (tabValue === activeTab) return;

      onSelectTab(tabValue);

      if (typeof document === "undefined") return;
      window.requestAnimationFrame(() => {
        scrollToTab(tabValue);
      });
    },
    [activeTab, onSelectTab, scrollToTab],
  );

  return (
    <div className="flex flex-col border-t print:hidden">
      <div className="sticky top-0 z-10 border-b bg-background">
        <div className="scrollbar-hide scroll-momentum flex items-center gap-1 overflow-x-auto p-2 md:flex-wrap md:overflow-visible">
          {tabs.map((tab) => {
            const isActive = activeTabData?.value === tab.value;

            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => handleSelectTab(tab.value)}
                className={cn(
                  "whitespace-nowrap rounded-md px-3 py-1.5 text-sm transition-colors",
                  isActive
                    ? "bg-primary/10 font-medium text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
                title={tab.label}
              >
                {tab.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-8 p-6 md:p-8">
        {tabs.map((tab) => (
          <section
            key={tab.value}
            id={resolveSectionId(tab.value)}
            className="scroll-mt-24 space-y-4 border-border/50 border-b pb-8 last:border-b-0 last:pb-0"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold text-base">{tab.label}</h3>

              {tab.value !== "references" && hasReferencesTab ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleSelectTab("references")}
                >
                  {openReferencesLabel}
                </Button>
              ) : tab.value === "references" && firstNonReferencesTab ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleSelectTab(firstNonReferencesTab.value)}
                >
                  {backToOverviewLabel}
                </Button>
              ) : null}
            </div>

            {tab.value === "references" ? (
              <MtbReferencesPanel
                markdown={tab.markdown}
                openSourceLabel={openSourceLabel}
                emptyLabel={emptyReferencesLabel}
              />
            ) : (
              <Markdown
                className={reportMarkdownClassName}
                components={reportMarkdownComponents}
              >
                {tab.markdown}
              </Markdown>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
