import { useCallback, useEffect, useMemo } from "react";
import type { Components } from "react-markdown";

import { Button } from "~/components/ui/button";
import { Markdown } from "~/components/ui/markdown";
import { ScrollArea } from "~/components/ui/scroll-area";
import { cn } from "~/lib/utils";

import { MtbReferencesPanel } from "./MtbReferencesPanel";

export type MtbClinicalReportTab = {
  value: string;
  label: string;
  shortLabel: string;
  markdown: string;
};

const MTB_CLINICAL_TOP_ID = "mtb-clinical-top";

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
  reportMarkdownComponents: Components;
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
      onSelectTab(tabValue);
      if (typeof document === "undefined") return;
      scrollToTab(tabValue);
    },
    [onSelectTab, scrollToTab],
  );

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (!activeTabData) return;

    scrollToTab(activeTabData.value, "auto");
  }, [activeTabData, scrollToTab]);

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 border-t lg:grid-cols-[240px,1fr] print:hidden">
      <div className="border-border border-b bg-muted/10 lg:border-r lg:border-b-0">
        <ScrollArea className="max-h-40 lg:h-full lg:max-h-none">
          <div className="space-y-1 p-3 lg:sticky lg:top-0">
            {tabs.map((tab) => {
              const isActive = activeTabData?.value === tab.value;

              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => handleSelectTab(tab.value)}
                  className={cn(
                    "w-full rounded-md px-3 py-2 text-left text-sm transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-foreground/90 hover:bg-muted",
                  )}
                  title={tab.label}
                >
                  {tab.shortLabel}
                </button>
              );
            })}
          </div>
        </ScrollArea>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div id={MTB_CLINICAL_TOP_ID} className="space-y-8 p-6 md:p-8">
          {tabs.map((tab) => (
            <section
              key={tab.value}
              id={resolveSectionId(tab.value)}
              className="scroll-mt-6 space-y-4 border-border/50 border-b pb-8 last:border-b-0 last:pb-0"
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
      </ScrollArea>
    </div>
  );
}
