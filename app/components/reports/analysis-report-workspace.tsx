import {
  AlertTriangle,
  BookOpen,
  ClipboardList,
  FileWarning,
  HelpCircle,
  ShieldCheck,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { useFetcher, useRevalidator, useSearchParams } from "react-router";

import { ReportViewModeToggle } from "~/components/patient/report-view-mode-toggle";
import { ReportMedicalNotice } from "~/components/reports/ReportMedicalNotice";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { InlineMarkdown, Markdown } from "~/components/ui/markdown";
import {
  buildAnalysisReportMarkdown,
  isPresentableAnalysisReportSource,
} from "~/lib/analysis-report/distribution";
import type { AnalysisReportManifestV2 } from "~/lib/analysis-report/manifest";
import {
  type AnalysisReportSourceType,
  analysisReportManifestV2Schema,
} from "~/lib/analysis-report/manifest";
import {
  type AnalysisReportCompatibility,
  type AnalysisReportEngine,
  resolveAnalysisReportCompatibility,
} from "~/lib/analysis-report/versioning";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

export type AnalysisReportWorkspaceView = "simple" | "clinical";

export type AnalysisReportWorkspaceSection = {
  id: string;
  title: string;
  content: ReactNode;
  clinicalOnly?: boolean;
  showTitle?: boolean;
};

export type AnalysisReportArtifact = {
  id: string;
  engine: AnalysisReportEngine;
  promptVersion?: number | null;
  schemaVersion?: number | null;
  reportManifest?: unknown;
};

export type AnalysisReportSourcePresentation = Partial<
  Record<
    AnalysisReportSourceType,
    {
      title: string;
      detail?: string | null;
    }
  >
>;

type UpgradeActionResult = {
  ok: boolean;
  status?: "scheduled" | "active" | "consumed";
  error?: string;
};

export type AnalysisReportWorkspaceLabels = {
  clinicianReviewWarning?: string;
  interpretation?: Record<string, string>;
  simpleView: string;
  clinicalView: string;
  overview: string;
  bottomLine: string;
  keyFindings: string;
  priority: string;
  certainty: string;
  urgentDiscussion: string;
  dataCompleteness: string;
  limitations: string;
  evidence: string;
  gaps: string;
  discussionItems: string;
  provenance: string;
  generated: string;
  engine: string;
  promptVersion: string;
  schemaVersion: string;
  inputSnapshot: string;
  current: string;
  outdated: string;
  unsupported: string;
  newerData: string;
  upgradeTitle: string;
  upgradeDescription: string;
  upgradeAction: string;
  upgradeError: string;
  unsupportedTitle: string;
  unsupportedDescription: string;
  sectionSelector: string;
  openSource: string;
  insufficientEvidence: string;
};

export const DEFAULT_ANALYSIS_REPORT_WORKSPACE_LABELS: AnalysisReportWorkspaceLabels =
  {
    simpleView: "Simple view",
    clinicalView: "Clinical detail",
    overview: "Overview",
    bottomLine: "Bottom line",
    keyFindings: "Key findings",
    priority: "Priority",
    certainty: "Certainty",
    urgentDiscussion: "Urgent discussion topics",
    dataCompleteness: "Data completeness",
    limitations: "Limitations",
    evidence: "Evidence and sources",
    gaps: "Data gaps",
    discussionItems: "Questions and actions",
    provenance: "Provenance",
    generated: "Generated",
    engine: "Engine",
    promptVersion: "Prompt version",
    schemaVersion: "Schema version",
    inputSnapshot: "Input snapshot",
    current: "Current report",
    outdated: "Outdated report",
    unsupported: "Unsupported report version",
    newerData: "Newer patient data is available",
    upgradeTitle: "This report uses an older analysis format",
    upgradeDescription:
      "Older output is not shown, copied, emailed, or exported here. Run the auditable one-time free upgrade to create a current report from the latest authorized snapshot.",
    upgradeAction: "Run free upgrade",
    upgradeError:
      "The upgrade is not ready yet. Try again shortly or contact support.",
    unsupportedTitle: "This report was created by a newer format",
    unsupportedDescription:
      "This version cannot be safely displayed by the current viewer.",
    sectionSelector: "Report section",
    openSource: "Open source details",
    insufficientEvidence: "Insufficient verified evidence",
  };

export function resolveAnalysisWorkspaceUrlState(input: {
  view: string | null;
  section: string | null;
  defaultView: AnalysisReportWorkspaceView;
  sectionIds: readonly string[];
}) {
  const view: AnalysisReportWorkspaceView =
    input.view === "simple" || input.view === "clinical"
      ? input.view
      : input.defaultView;
  const legacySectionAliases: Record<string, string> = {
    gaps: "discussion",
    provenance: "evidence",
  };
  const requestedSection = input.section
    ? (legacySectionAliases[input.section] ?? input.section)
    : null;
  const section =
    requestedSection && input.sectionIds.includes(requestedSection)
      ? requestedSection
      : (input.sectionIds[0] ?? "overview");
  return { view, section };
}

export function buildAnalysisReportPlainText(
  manifest: AnalysisReportManifestV2,
  labels: AnalysisReportWorkspaceLabels = DEFAULT_ANALYSIS_REPORT_WORKSPACE_LABELS,
): string {
  return buildAnalysisReportMarkdown({
    manifest,
    labels: {
      bottomLine: labels.bottomLine,
      keyFindings: labels.keyFindings,
      priority: labels.priority,
      certainty: labels.certainty,
      evidence: labels.evidence,
      gaps: labels.gaps,
      discussionItems: labels.discussionItems,
      limitations: labels.limitations,
      provenance: labels.provenance,
      generated: labels.generated,
      engine: labels.engine,
      promptVersion: labels.promptVersion,
      schemaVersion: labels.schemaVersion,
      inputSnapshot: labels.inputSnapshot,
      clinicalView: labels.clinicalView,
      clinicianReviewWarning: labels.clinicianReviewWarning,
      interpretation: labels.interpretation,
    },
  });
}

/**
 * Fail-closed adapter for route families. Feature-disabled routes keep their
 * existing viewer; enabled routes pass the same domain detail as a section of
 * the normalized V2 workspace.
 */
export function VersionedAnalysisReportWorkspace({
  artifact,
  enabled,
  legacyViewer,
  title,
  conditionContext,
  defaultView,
  productSections,
  actions,
  hasNewerPatientData,
  embeddedInReportCard = false,
  exclusiveClinicalView = false,
  showHeaderTitle = true,
  headingLevel = "h1",
  pending = false,
  sourcePresentation,
  labels,
}: {
  artifact: AnalysisReportArtifact;
  enabled: boolean;
  legacyViewer: ReactNode;
  title: string;
  conditionContext?: string | null;
  defaultView: AnalysisReportWorkspaceView;
  productSections?: AnalysisReportWorkspaceSection[];
  actions?: ReactNode;
  hasNewerPatientData?: boolean;
  embeddedInReportCard?: boolean;
  exclusiveClinicalView?: boolean;
  showHeaderTitle?: boolean;
  headingLevel?: "h1" | "h2";
  pending?: boolean;
  sourcePresentation?: AnalysisReportSourcePresentation;
  labels?: AnalysisReportWorkspaceLabels;
}) {
  const upgradeFetcher = useFetcher<UpgradeActionResult>();
  const revalidator = useRevalidator();
  const dictionary = useTranslations();
  const resolvedLabels = labels ?? dictionary.common.analysisReportWorkspace;
  const versions = resolveAnalysisReportCompatibility(
    artifact.engine,
    artifact,
  );
  const parsedManifest = analysisReportManifestV2Schema.safeParse(
    artifact.reportManifest,
  );
  const manifest =
    versions.compatibility === "current" &&
    parsedManifest.success &&
    parsedManifest.data.engine === artifact.engine
      ? parsedManifest.data
      : null;

  useEffect(() => {
    if (upgradeFetcher.data?.ok) revalidator.revalidate();
  }, [revalidator, upgradeFetcher.data]);

  if (pending) {
    return legacyViewer;
  }

  if (!enabled && versions.compatibility !== "unsupported") {
    return legacyViewer;
  }

  return (
    <div className="space-y-3">
      <AnalysisReportWorkspace
        title={title}
        conditionContext={conditionContext}
        compatibility={versions.compatibility}
        manifest={manifest}
        defaultView={defaultView}
        productSections={productSections}
        actions={actions}
        hasNewerPatientData={hasNewerPatientData}
        embeddedInReportCard={embeddedInReportCard}
        exclusiveClinicalView={exclusiveClinicalView}
        showHeaderTitle={showHeaderTitle}
        headingLevel={headingLevel}
        sourcePresentation={sourcePresentation}
        upgradePending={upgradeFetcher.state !== "idle"}
        onUpgrade={
          versions.compatibility === "legacy"
            ? () =>
                upgradeFetcher.submit(
                  {
                    engine: artifact.engine,
                    artifactId: artifact.id,
                  },
                  {
                    method: "post",
                    action: "/api/analysis-reports/upgrade",
                  },
                )
            : undefined
        }
        labels={resolvedLabels}
      />
      {upgradeFetcher.data?.ok === false ? (
        <p className="text-destructive text-sm" role="alert">
          {resolvedLabels.upgradeError}
        </p>
      ) : null}
    </div>
  );
}

export function AnalysisReportWorkspace({
  title,
  conditionContext,
  compatibility,
  manifest,
  defaultView,
  productSections = [],
  actions,
  hasNewerPatientData = false,
  embeddedInReportCard = false,
  exclusiveClinicalView = false,
  showHeaderTitle = true,
  headingLevel = "h1",
  sourcePresentation,
  onUpgrade,
  upgradePending = false,
  labels = DEFAULT_ANALYSIS_REPORT_WORKSPACE_LABELS,
}: {
  title: string;
  conditionContext?: string | null;
  compatibility: AnalysisReportCompatibility;
  manifest: AnalysisReportManifestV2 | null;
  defaultView: AnalysisReportWorkspaceView;
  productSections?: AnalysisReportWorkspaceSection[];
  actions?: ReactNode;
  hasNewerPatientData?: boolean;
  embeddedInReportCard?: boolean;
  exclusiveClinicalView?: boolean;
  showHeaderTitle?: boolean;
  headingLevel?: "h1" | "h2";
  sourcePresentation?: AnalysisReportSourcePresentation;
  onUpgrade?: () => void;
  upgradePending?: boolean;
  labels?: AnalysisReportWorkspaceLabels;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const Heading = headingLevel;

  if (compatibility !== "current" || !manifest) {
    const legacy = compatibility === "legacy";
    return (
      <div className="space-y-4" data-testid="analysis-report-workspace-state">
        <ReportMedicalNotice />
        <Card
          className="border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30"
          role="status"
        >
          <CardHeader>
            <div className="flex items-start gap-3">
              <FileWarning
                className="mt-0.5 size-6 shrink-0 text-amber-700 dark:text-amber-300"
                aria-hidden="true"
              />
              <div>
                <CardTitle>
                  {legacy ? labels.upgradeTitle : labels.unsupportedTitle}
                </CardTitle>
                <p className="mt-2 text-muted-foreground text-sm leading-6">
                  {legacy
                    ? labels.upgradeDescription
                    : labels.unsupportedDescription}
                </p>
              </div>
            </div>
          </CardHeader>
          {legacy && onUpgrade ? (
            <CardContent>
              <Button
                type="button"
                className="min-h-11"
                disabled={upgradePending}
                onClick={onUpgrade}
              >
                {labels.upgradeAction}
              </Button>
            </CardContent>
          ) : null}
        </Card>
      </div>
    );
  }

  const sectionDefinitions = [
    { id: "overview", title: labels.overview, clinicalOnly: false },
    ...productSections.map((section) => ({
      id: section.id,
      title: section.title,
      clinicalOnly: section.clinicalOnly ?? false,
    })),
    {
      id: "discussion",
      title: labels.discussionItems,
      clinicalOnly: false,
    },
    { id: "evidence", title: labels.evidence, clinicalOnly: false },
  ];
  const initialState = resolveAnalysisWorkspaceUrlState({
    view: searchParams.get("view"),
    section: searchParams.get("section"),
    defaultView,
    sectionIds: sectionDefinitions.map((section) => section.id),
  });
  const exclusiveClinicalSectionIds = new Set(
    productSections
      .filter((section) => section.clinicalOnly)
      .map((section) => section.id),
  );
  const isExclusiveClinicalView =
    exclusiveClinicalView &&
    initialState.view === "clinical" &&
    exclusiveClinicalSectionIds.size > 0;
  const visibleSections = sectionDefinitions.filter((section) =>
    isExclusiveClinicalView
      ? exclusiveClinicalSectionIds.has(section.id)
      : initialState.view === "clinical" || !section.clinicalOnly,
  );
  const activeSection = isExclusiveClinicalView
    ? (visibleSections[0]?.id ?? "overview")
    : visibleSections.some((section) => section.id === initialState.section)
      ? initialState.section
      : "overview";

  const updateSearchState = (updates: {
    view?: AnalysisReportWorkspaceView;
    section?: string;
  }) => {
    const next = new URLSearchParams(searchParams);
    if (updates.view) next.set("view", updates.view);
    if (updates.section) next.set("section", updates.section);
    setSearchParams(next, { replace: true });
  };

  const sourceHref = (reference: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("view", initialState.view);
    next.set("section", "evidence");
    const sourceId = reference.replace(/[^a-zA-Z0-9_-]/gu, "-");
    return `?${next.toString()}#source-${sourceId}`;
  };
  const hasHeaderSummary =
    showHeaderTitle || Boolean(conditionContext) || hasNewerPatientData;
  const presentedManifest = sourcePresentation
    ? {
        ...manifest,
        sources: manifest.sources.map((source) => ({
          ...source,
          title: sourcePresentation[source.type]?.title ?? source.title,
        })),
      }
    : manifest;

  return (
    <article className="space-y-5" data-testid="analysis-report-workspace">
      <ReportMedicalNotice compact className="sticky top-2 z-20" />

      {embeddedInReportCard ? null : (
        <header className="border-b pb-5">
          {hasHeaderSummary || actions ? (
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              {hasHeaderSummary ? (
                <div className="min-w-0">
                  {showHeaderTitle ? (
                    <Heading className="text-balance font-semibold text-2xl tracking-tight sm:text-3xl">
                      {title}
                    </Heading>
                  ) : null}
                  {conditionContext ? (
                    <p className="mt-1 text-pretty text-muted-foreground text-sm leading-6">
                      {conditionContext}
                    </p>
                  ) : null}
                  {hasNewerPatientData ? (
                    <p className="mt-3 font-medium text-amber-800 text-sm dark:text-amber-200">
                      {labels.newerData}
                    </p>
                  ) : null}
                </div>
              ) : null}
              {actions ? (
                <div className="flex shrink-0 flex-wrap items-center gap-2 print:hidden">
                  {actions}
                </div>
              ) : null}
            </div>
          ) : null}
          <ReportViewModeToggle
            value={initialState.view}
            onChange={(view) =>
              updateSearchState({ view, section: "overview" })
            }
            className={hasHeaderSummary || actions ? "mt-5" : undefined}
          />
        </header>
      )}

      {isExclusiveClinicalView && visibleSections.length === 1 ? null : (
        <nav
          aria-label={labels.sectionSelector}
          className={cn(
            "-mx-1 flex gap-1 overflow-x-auto border-b px-1 print:hidden",
            embeddedInReportCard && "mx-4 md:mx-6",
          )}
        >
          {visibleSections.map((section) => (
            <button
              key={section.id}
              type="button"
              className={cn(
                "min-h-11 shrink-0 border-b-2 px-3 font-medium text-sm outline-none transition-colors focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none",
                activeSection === section.id
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
              )}
              aria-current={activeSection === section.id ? "page" : undefined}
              onClick={() => updateSearchState({ section: section.id })}
            >
              {section.title}
            </button>
          ))}
        </nav>
      )}

      <div
        className={cn(
          "min-w-0",
          embeddedInReportCard &&
            "w-full px-4 md:px-6 print:max-w-none print:px-0",
          embeddedInReportCard && !isExclusiveClinicalView && "max-w-6xl",
        )}
        data-testid="analysis-report-workspace-content"
      >
        <div
          className={cn(
            activeSection === "overview" ? "block" : "hidden",
            "print:block",
          )}
        >
          <OverviewSection
            manifest={presentedManifest}
            labels={labels}
            sourceHref={sourceHref}
          />
        </div>
        {productSections.map((section) =>
          initialState.view === "clinical" || !section.clinicalOnly ? (
            <section
              key={section.id}
              aria-labelledby={`${section.id}-title`}
              className={cn(
                activeSection === section.id ? "block" : "hidden",
                "print:block",
              )}
            >
              <h2
                id={`${section.id}-title`}
                className={cn(
                  "font-semibold text-xl",
                  section.showTitle === false ? "sr-only" : "mb-4",
                )}
              >
                {section.title}
              </h2>
              {section.content}
            </section>
          ) : null,
        )}
        <div
          className={cn(
            activeSection === "discussion" ? "block" : "hidden",
            "print:block",
          )}
        >
          <DecisionSection
            manifest={presentedManifest}
            labels={labels}
            sourceHref={sourceHref}
          />
        </div>
        <div
          className={cn(
            activeSection === "evidence" ? "block" : "hidden",
            "print:block",
          )}
        >
          <EvidenceSection
            manifest={presentedManifest}
            labels={labels}
            sourcePresentation={sourcePresentation}
          />
        </div>
      </div>
    </article>
  );
}

function OverviewSection({
  manifest,
  labels,
  sourceHref,
}: {
  manifest: AnalysisReportManifestV2;
  labels: AnalysisReportWorkspaceLabels;
  sourceHref: (reference: string) => string;
}) {
  const urgentItems = manifest.discussionItems.filter(
    (item) => item.priority === "urgent" || item.priority === "high",
  );
  return (
    <section aria-labelledby="overview-title" className="space-y-8">
      <h2 id="overview-title" className="sr-only">
        {labels.overview}
      </h2>
      <div className="border-b pb-6">
        <h2 className="flex items-center gap-2 font-semibold text-lg">
          <ShieldCheck className="size-5 text-primary" aria-hidden="true" />
          {labels.bottomLine}
        </h2>
        <ReportMarkdown
          className="mt-3 w-full max-w-none text-base leading-7"
          data-testid="analysis-report-bottom-line"
        >
          {manifest.bottomLine}
        </ReportMarkdown>
      </div>

      {urgentItems.length > 0 ? (
        <section className="border-amber-400 border-s-2 ps-4 dark:border-amber-700">
          <h2 className="flex items-center gap-2 font-semibold text-amber-900 text-base dark:text-amber-100">
            <AlertTriangle className="size-5" aria-hidden="true" />
            {labels.urgentDiscussion}
          </h2>
          <ul className="mt-3 space-y-2 text-sm leading-6">
            {urgentItems.map((item) => (
              <li key={item.id}>
                <ReportInlineMarkdown>{item.question}</ReportInlineMarkdown>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h2 className="flex items-center gap-2 font-semibold text-lg">
          <ClipboardList className="size-5" aria-hidden="true" />
          {labels.keyFindings}
        </h2>
        {manifest.keyFindings.length > 0 ? (
          <ol className="mt-3 divide-y border-y">
            {manifest.keyFindings.map((finding) => (
              <li key={finding.id} className="py-4 first:pt-3 last:pb-3">
                <ReportInlineMarkdown className="w-full max-w-none leading-7">
                  {finding.statement}
                </ReportInlineMarkdown>
                <p className="mt-2 text-muted-foreground text-sm">
                  {labels.priority}:{" "}
                  {labels.interpretation?.[finding.priority] ??
                    finding.priority}
                  {" · "}
                  {labels.certainty}:{" "}
                  {labels.interpretation?.[finding.certainty] ??
                    finding.certainty}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <EvidenceReferenceLinks
                    references={finding.evidenceRefs}
                    sources={manifest.sources}
                    labels={labels}
                    sourceHref={sourceHref}
                  />
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3" role="status">
            {labels.insufficientEvidence}
          </p>
        )}
      </section>
    </section>
  );
}

function EvidenceSection({
  manifest,
  labels,
  sourcePresentation,
}: {
  manifest: AnalysisReportManifestV2;
  labels: AnalysisReportWorkspaceLabels;
  sourcePresentation?: AnalysisReportSourcePresentation;
}) {
  const referencedSourceIds = new Set([
    ...manifest.keyFindings.flatMap((finding) => finding.evidenceRefs),
    ...manifest.dataGaps.flatMap((gap) => gap.evidenceRefs),
    ...manifest.discussionItems.flatMap((item) => item.evidenceRefs),
  ]);
  const relevantSources = manifest.sources.filter(
    (source) =>
      referencedSourceIds.has(source.id) &&
      isPresentableAnalysisReportSource(source),
  );

  return (
    <section aria-labelledby="evidence-title" className="space-y-6">
      <h2 id="evidence-title" className="font-semibold text-xl">
        {labels.evidence}
      </h2>
      {relevantSources.length > 0 ? (
        <ul className="divide-y border-y">
          {relevantSources.map((source) => (
            <li
              key={source.id}
              id={`source-${source.id.replace(/[^a-zA-Z0-9_-]/gu, "-")}`}
              tabIndex={-1}
              className="scroll-mt-44 py-4 outline-none first:pt-3 last:pb-3 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex items-start gap-3">
                <BookOpen className="mt-1 size-5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-semibold">{source.title}</p>
                  {sourcePresentation?.[source.type] ? (
                    sourcePresentation[source.type]?.detail ? (
                      <p className="mt-1 text-muted-foreground text-sm">
                        {sourcePresentation[source.type]?.detail}
                      </p>
                    ) : null
                  ) : (
                    <p className="mt-1 text-muted-foreground text-sm">
                      {source.type} · {source.freshness}
                      {source.date ? ` · ${source.date}` : ""}
                    </p>
                  )}
                  {source.url ? (
                    <a
                      className="mt-2 inline-flex min-h-11 items-center font-medium text-link text-sm underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      href={source.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {labels.openSource}
                    </a>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status">{labels.insufficientEvidence}</p>
      )}

      <ProvenanceDetails manifest={manifest} labels={labels} />
    </section>
  );
}

function DecisionSection({
  manifest,
  labels,
  sourceHref,
}: {
  manifest: AnalysisReportManifestV2;
  labels: AnalysisReportWorkspaceLabels;
  sourceHref: (reference: string) => string;
}) {
  const hasDecisionContent =
    manifest.dataGaps.length > 0 || manifest.discussionItems.length > 0;

  return (
    <section aria-labelledby="discussion-title" className="space-y-8">
      <h2 id="discussion-title" className="font-semibold text-xl">
        {labels.discussionItems}
      </h2>
      {manifest.dataGaps.length > 0 ? (
        <section>
          <h3 className="font-semibold text-base">{labels.gaps}</h3>
          <ul className="mt-3 divide-y border-y">
            {manifest.dataGaps.map((gap) => (
              <li key={gap.id} className="py-4 first:pt-3 last:pb-3">
                <ReportInlineMarkdown className="font-semibold">
                  {gap.title}
                </ReportInlineMarkdown>
                <ReportMarkdown className="mt-1 w-full max-w-none text-muted-foreground leading-6">
                  {gap.details}
                </ReportMarkdown>
                <div className="mt-2 flex flex-wrap gap-2">
                  <EvidenceReferenceLinks
                    references={gap.evidenceRefs}
                    sources={manifest.sources}
                    labels={labels}
                    sourceHref={sourceHref}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {manifest.discussionItems.length > 0 ? (
        <section>
          <h3 className="font-semibold text-base">{labels.discussionItems}</h3>
          <ol className="mt-3 divide-y border-y">
            {manifest.discussionItems.map((item) => (
              <li key={item.id} className="py-4 first:pt-3 last:pb-3">
                <div className="flex gap-3">
                  <HelpCircle
                    className="mt-0.5 size-5 shrink-0"
                    aria-hidden="true"
                  />
                  <ReportInlineMarkdown className="min-w-0 flex-1 leading-6">
                    {item.question}
                  </ReportInlineMarkdown>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 ps-8">
                  <EvidenceReferenceLinks
                    references={item.evidenceRefs}
                    sources={manifest.sources}
                    labels={labels}
                    sourceHref={sourceHref}
                  />
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {!hasDecisionContent ? (
        <p role="status">{labels.insufficientEvidence}</p>
      ) : null}

      {manifest.limitations.length > 0 ? (
        <details className="border-y py-3 text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
            <FileWarning className="size-4" aria-hidden="true" />
            {labels.dataCompleteness}
          </summary>
          <div className="ps-6 pb-2">
            <p className="text-muted-foreground">
              {labels.interpretation?.[manifest.assessmentStatus] ??
                manifest.assessmentStatus}
            </p>
            <h3 className="mt-4 font-semibold">{labels.limitations}</h3>
            <ul className="mt-2 space-y-2 leading-6">
              {manifest.limitations.map((limitation) => (
                <li key={limitation}>
                  <ReportInlineMarkdown>{limitation}</ReportInlineMarkdown>
                </li>
              ))}
            </ul>
          </div>
        </details>
      ) : null}
    </section>
  );
}

function ReportMarkdown({
  children,
  className,
  "data-testid": testId,
}: {
  children: string;
  className?: string;
  "data-testid"?: string;
}) {
  return (
    <div
      className={cn(
        "[&>*]:overflow-wrap-anywhere w-full max-w-none text-base",
        className,
      )}
      data-testid={testId}
    >
      <Markdown className="w-full max-w-none text-inherit" forceMarkdown>
        {children}
      </Markdown>
    </div>
  );
}

function ReportInlineMarkdown({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  return (
    <InlineMarkdown
      className={cn("w-full max-w-none break-words text-inherit", className)}
    >
      {children}
    </InlineMarkdown>
  );
}

function EvidenceReferenceLinks({
  references,
  sources,
  labels,
  sourceHref,
}: {
  references: string[];
  sources: AnalysisReportManifestV2["sources"];
  labels: AnalysisReportWorkspaceLabels;
  sourceHref: (reference: string) => string;
}) {
  const sourceTitles = new Map(
    sources.map((source) => [source.id, source.title]),
  );
  return references.map((reference) => {
    const source = sources.find((candidate) => candidate.id === reference);
    if (source && !isPresentableAnalysisReportSource(source)) return null;
    const sourceTitle = sourceTitles.get(reference) ?? labels.openSource;
    return (
      <a
        key={reference}
        href={sourceHref(reference)}
        className="inline-flex min-h-11 items-center rounded-md border px-3 font-medium text-link text-sm underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        aria-label={`${labels.openSource}: ${sourceTitle}`}
      >
        {sourceTitle}
      </a>
    );
  });
}

function ProvenanceDetails({
  manifest,
  labels,
}: {
  manifest: AnalysisReportManifestV2;
  labels: AnalysisReportWorkspaceLabels;
}) {
  return (
    <details className="border-y py-3 text-sm">
      <summary className="flex min-h-11 cursor-pointer items-center font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
        {labels.provenance}
      </summary>
      <div className="grid gap-3 pb-2 sm:grid-cols-2">
        <p>
          <span className="font-semibold">{labels.generated}:</span>{" "}
          {manifest.generatedAt}
        </p>
        <p>
          <span className="font-semibold">{labels.engine}:</span>{" "}
          {manifest.engine}
        </p>
        <p>
          <span className="font-semibold">{labels.promptVersion}:</span>{" "}
          {manifest.promptVersion}
        </p>
        <p>
          <span className="font-semibold">{labels.schemaVersion}:</span>{" "}
          {manifest.schemaVersion}
        </p>
        <p className="break-all sm:col-span-2">
          <span className="font-semibold">{labels.inputSnapshot}:</span>{" "}
          {manifest.inputSnapshot.contentHash}
        </p>
      </div>
    </details>
  );
}
