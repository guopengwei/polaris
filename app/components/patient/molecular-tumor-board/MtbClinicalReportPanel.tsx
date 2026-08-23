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
  sectionNavigationLabel,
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
  sectionNavigationLabel: string;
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

  if (!activeTabData) return null;

  const activeSectionId = resolveSectionId(activeTabData.value);
  const activeTabId = `${activeSectionId}-tab`;
  const handleSelectTab = (tabValue: string) => {
    if (tabValue !== activeTabData.value) onSelectTab(tabValue);
  };

  return (
    <div className="grid w-full min-w-0 gap-5 lg:grid-cols-[14rem_minmax(0,1fr)] lg:items-start print:hidden">
      <nav
        aria-label={sectionNavigationLabel}
        className="sticky top-16 z-10 -mx-4 border-y bg-background px-4 py-2 md:-mx-6 md:px-6 lg:mx-0 lg:rounded-lg lg:border lg:p-2"
      >
        <div className="scrollbar-hide scroll-momentum flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
          {tabs.map((tab) => {
            const isActive = activeTabData.value === tab.value;
            const sectionId = resolveSectionId(tab.value);

            return (
              <button
                key={tab.value}
                id={`${sectionId}-tab`}
                type="button"
                onClick={() => handleSelectTab(tab.value)}
                className={cn(
                  "min-h-10 shrink-0 whitespace-nowrap rounded-md px-3 py-2 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:w-full lg:whitespace-normal",
                  isActive
                    ? "bg-primary/10 font-medium text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
                title={tab.label}
                aria-current={isActive ? "page" : undefined}
              >
                {tab.shortLabel}
              </button>
            );
          })}
        </div>
      </nav>

      <section
        id={activeSectionId}
        aria-labelledby={activeTabId}
        className="w-full min-w-0 max-w-[90rem] space-y-5 pb-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
          <h3 className="font-semibold text-lg">{activeTabData.label}</h3>

          {activeTabData.value !== "references" && hasReferencesTab ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleSelectTab("references")}
            >
              {openReferencesLabel}
            </Button>
          ) : activeTabData.value === "references" && firstNonReferencesTab ? (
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

        {activeTabData.value === "references" ? (
          <MtbReferencesPanel
            markdown={activeTabData.markdown}
            openSourceLabel={openSourceLabel}
            emptyLabel={emptyReferencesLabel}
          />
        ) : (
          <Markdown
            className={reportMarkdownClassName}
            components={reportMarkdownComponents}
          >
            {activeTabData.markdown}
          </Markdown>
        )}
      </section>
    </div>
  );
}
