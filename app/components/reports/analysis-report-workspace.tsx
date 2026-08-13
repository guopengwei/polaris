import {
  AlertTriangle,
  BookOpen,
  ClipboardList,
  Database,
  FileWarning,
  HelpCircle,
  ShieldCheck,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { useFetcher, useRevalidator, useSearchParams } from "react-router";

import { ReportViewModeToggle } from "~/components/patient/report-view-mode-toggle";
import { ReportMedicalNotice } from "~/components/reports/ReportMedicalNotice";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import {
  ANALYSIS_REPORT_CLINICIAN_REVIEW_WARNING,
  buildAnalysisReportMarkdown,
} from "~/lib/analysis-report/distribution";
import type { AnalysisReportManifestV2 } from "~/lib/analysis-report/manifest";
import { analysisReportManifestV2Schema } from "~/lib/analysis-report/manifest";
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
};

export type AnalysisReportArtifact = {
  id: string;
  engine: AnalysisReportEngine;
  promptVersion?: number | null;
  schemaVersion?: number | null;
  reportManifest?: unknown;
};

type UpgradeActionResult = {
  ok: boolean;
  status?: "scheduled" | "active" | "consumed";
  error?: string;
};

export type AnalysisReportWorkspaceLabels = {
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
  const section =
    input.section && input.sectionIds.includes(input.section)
      ? input.section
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
  contextLabel,
  generationStatus,
  defaultView,
  productSections,
  actions,
  hasNewerPatientData,
  labels,
}: {
  artifact: AnalysisReportArtifact;
  enabled: boolean;
  legacyViewer: ReactNode;
  title: string;
  contextLabel?: string | null;
  generationStatus: string;
  defaultView: AnalysisReportWorkspaceView;
  productSections?: AnalysisReportWorkspaceSection[];
  actions?: ReactNode;
  hasNewerPatientData?: boolean;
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

  if (!enabled && versions.compatibility !== "unsupported") {
    return legacyViewer;
  }

  return (
    <div className="space-y-3">
      <AnalysisReportWorkspace
        title={title}
        contextLabel={contextLabel}
        generationStatus={generationStatus}
        compatibility={versions.compatibility}
        manifest={manifest}
        defaultView={defaultView}
        productSections={productSections}
        actions={actions}
        hasNewerPatientData={hasNewerPatientData}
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
  contextLabel,
  generationStatus,
  compatibility,
  manifest,
  defaultView,
  productSections = [],
  actions,
  hasNewerPatientData = false,
  onUpgrade,
  upgradePending = false,
  labels = DEFAULT_ANALYSIS_REPORT_WORKSPACE_LABELS,
}: {
  title: string;
  contextLabel?: string | null;
  generationStatus: string;
  compatibility: AnalysisReportCompatibility;
  manifest: AnalysisReportManifestV2 | null;
  defaultView: AnalysisReportWorkspaceView;
  productSections?: AnalysisReportWorkspaceSection[];
  actions?: ReactNode;
  hasNewerPatientData?: boolean;
  onUpgrade?: () => void;
  upgradePending?: boolean;
  labels?: AnalysisReportWorkspaceLabels;
}) {
  const [searchParams, setSearchParams] = useSearchParams();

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
    { id: "evidence", title: labels.evidence, clinicalOnly: false },
    { id: "gaps", title: labels.gaps, clinicalOnly: false },
    {
      id: "discussion",
      title: labels.discussionItems,
      clinicalOnly: false,
    },
    { id: "provenance", title: labels.provenance, clinicalOnly: false },
  ];
  const initialState = resolveAnalysisWorkspaceUrlState({
    view: searchParams.get("view"),
    section: searchParams.get("section"),
    defaultView,
    sectionIds: sectionDefinitions.map((section) => section.id),
  });
  const visibleSections = sectionDefinitions.filter(
    (section) => initialState.view === "clinical" || !section.clinicalOnly,
  );
  const activeSection = visibleSections.some(
    (section) => section.id === initialState.section,
  )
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

  return (
    <article className="space-y-5" data-testid="analysis-report-workspace">
      <ReportMedicalNotice className="sticky top-2 z-20" />

      <header className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{labels.current}</Badge>
              <Badge variant="secondary">{generationStatus}</Badge>
              {hasNewerPatientData ? (
                <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                  {labels.newerData}
                </Badge>
              ) : null}
            </div>
            <h1 className="mt-3 text-balance font-semibold text-2xl tracking-tight sm:text-3xl">
              {title}
            </h1>
            {contextLabel ? (
              <p className="mt-1 text-muted-foreground text-sm">
                {contextLabel}
              </p>
            ) : null}
            <p className="mt-3 font-semibold text-destructive text-sm">
              {ANALYSIS_REPORT_CLINICIAN_REVIEW_WARNING}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2 print:hidden">
            {actions}
          </div>
        </div>
        <ReportViewModeToggle
          value={initialState.view}
          onChange={(view) => updateSearchState({ view, section: "overview" })}
          className="mt-5"
        />
      </header>

      <div className="grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav
          aria-label={labels.sectionSelector}
          className="hidden self-start rounded-xl border bg-card p-2 lg:sticky lg:top-44 lg:block"
        >
          {visibleSections.map((section) => (
            <button
              key={section.id}
              type="button"
              className={cn(
                "flex min-h-11 w-full items-center rounded-lg px-3 text-left font-medium text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none",
                activeSection === section.id
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted",
              )}
              aria-current={activeSection === section.id ? "page" : undefined}
              onClick={() => updateSearchState({ section: section.id })}
            >
              {section.title}
            </button>
          ))}
        </nav>

        <div className="min-w-0 space-y-4">
          <label className="block lg:hidden">
            <span className="mb-2 block font-medium text-sm">
              {labels.sectionSelector}
            </span>
            <select
              value={activeSection}
              onChange={(event) =>
                updateSearchState({ section: event.currentTarget.value })
              }
              className="min-h-11 w-full rounded-lg border bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {visibleSections.map((section) => (
                <option key={section.id} value={section.id}>
                  {section.title}
                </option>
              ))}
            </select>
          </label>

          <div
            className={cn(
              activeSection === "overview" ? "block" : "hidden",
              "print:block",
            )}
          >
            <OverviewSection
              manifest={manifest}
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
                  className="mb-3 font-semibold text-xl"
                >
                  {section.title}
                </h2>
                {section.content}
              </section>
            ) : null,
          )}
          <div
            className={cn(
              activeSection === "evidence" ? "block" : "hidden",
              "print:block",
            )}
          >
            <EvidenceSection manifest={manifest} labels={labels} />
          </div>
          <div
            className={cn(
              activeSection === "gaps" ? "block" : "hidden",
              "print:block",
            )}
          >
            <GapsSection
              manifest={manifest}
              labels={labels}
              sourceHref={sourceHref}
            />
          </div>
          <div
            className={cn(
              activeSection === "discussion" ? "block" : "hidden",
              "print:block",
            )}
          >
            <DiscussionSection
              manifest={manifest}
              labels={labels}
              sourceHref={sourceHref}
            />
          </div>
          <div
            className={cn(
              activeSection === "provenance" ? "block" : "hidden",
              "print:block",
            )}
          >
            <ProvenanceSection manifest={manifest} labels={labels} />
          </div>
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
    <section aria-labelledby="overview-title" className="space-y-4">
      <h2 id="overview-title" className="sr-only">
        {labels.overview}
      </h2>
      <Card className="border-primary/30 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="size-5" aria-hidden="true" />
            {labels.bottomLine}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-base leading-7">
          {manifest.bottomLine}
        </CardContent>
      </Card>

      {urgentItems.length > 0 ? (
        <Card className="border-amber-300 dark:border-amber-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle
                className="size-5 text-amber-700 dark:text-amber-300"
                aria-hidden="true"
              />
              {labels.urgentDiscussion}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {urgentItems.map((item) => (
                <li key={item.id}>{item.question}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="size-5" aria-hidden="true" />
            {labels.keyFindings}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {manifest.keyFindings.length > 0 ? (
            <ol className="space-y-4">
              {manifest.keyFindings.map((finding) => (
                <li key={finding.id} className="rounded-lg border p-3">
                  <p className="leading-6">{finding.statement}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge variant="secondary">
                      {labels.priority}: {finding.priority.replaceAll("_", " ")}
                    </Badge>
                    <Badge variant="outline">
                      {labels.certainty}:{" "}
                      {finding.certainty.replaceAll("_", " ")}
                    </Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <EvidenceReferenceLinks
                      references={finding.evidenceRefs}
                      labels={labels}
                      sourceHref={sourceHref}
                    />
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p role="status">{labels.insufficientEvidence}</p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <SummaryCard
          title={labels.dataCompleteness}
          icon={<Database className="size-5" aria-hidden="true" />}
        >
          <p>{manifest.assessmentStatus.replaceAll("_", " ")}</p>
          <p className="mt-2 text-muted-foreground text-sm">
            {manifest.dataGaps.length} {labels.gaps.toLowerCase()}
          </p>
        </SummaryCard>
        <SummaryCard
          title={labels.limitations}
          icon={<FileWarning className="size-5" aria-hidden="true" />}
        >
          <ul className="space-y-2 text-sm leading-6">
            {manifest.limitations.map((limitation) => (
              <li key={limitation}>{limitation}</li>
            ))}
          </ul>
        </SummaryCard>
      </div>
    </section>
  );
}

function SummaryCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function EvidenceSection({
  manifest,
  labels,
}: {
  manifest: AnalysisReportManifestV2;
  labels: AnalysisReportWorkspaceLabels;
}) {
  return (
    <section aria-labelledby="evidence-title">
      <h2 id="evidence-title" className="mb-3 font-semibold text-xl">
        {labels.evidence}
      </h2>
      <div className="space-y-3">
        {manifest.sources.map((source) => (
          <Card
            key={source.id}
            id={`source-${source.id.replace(/[^a-zA-Z0-9_-]/gu, "-")}`}
            tabIndex={-1}
            className="scroll-mt-44 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <BookOpen className="mt-1 size-5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-semibold">{source.title}</p>
                  <p className="mt-1 text-muted-foreground text-sm">
                    {source.type} · {source.freshness}
                    {source.date ? ` · ${source.date}` : ""}
                  </p>
                  {source.url ? (
                    <a
                      className="mt-3 inline-flex min-h-11 items-center text-primary underline outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      href={source.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {labels.openSource}
                    </a>
                  ) : null}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

function GapsSection({
  manifest,
  labels,
  sourceHref,
}: {
  manifest: AnalysisReportManifestV2;
  labels: AnalysisReportWorkspaceLabels;
  sourceHref: (reference: string) => string;
}) {
  return (
    <section aria-labelledby="gaps-title">
      <h2 id="gaps-title" className="mb-3 font-semibold text-xl">
        {labels.gaps}
      </h2>
      {manifest.dataGaps.length > 0 ? (
        <ul className="space-y-3">
          {manifest.dataGaps.map((gap) => (
            <li key={gap.id} className="rounded-xl border bg-card p-4">
              <p className="font-semibold">{gap.title}</p>
              <p className="mt-1 text-muted-foreground leading-6">
                {gap.details}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <EvidenceReferenceLinks
                  references={gap.evidenceRefs}
                  labels={labels}
                  sourceHref={sourceHref}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status">{labels.insufficientEvidence}</p>
      )}
    </section>
  );
}

function DiscussionSection({
  manifest,
  labels,
  sourceHref,
}: {
  manifest: AnalysisReportManifestV2;
  labels: AnalysisReportWorkspaceLabels;
  sourceHref: (reference: string) => string;
}) {
  return (
    <section aria-labelledby="discussion-title">
      <h2 id="discussion-title" className="mb-3 font-semibold text-xl">
        {labels.discussionItems}
      </h2>
      <ol className="space-y-3">
        {manifest.discussionItems.map((item) => (
          <li key={item.id} className="rounded-xl border bg-card p-4">
            <div className="flex gap-3">
              <HelpCircle
                className="mt-0.5 size-5 shrink-0"
                aria-hidden="true"
              />
              <span>{item.question}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2 pl-8">
              <EvidenceReferenceLinks
                references={item.evidenceRefs}
                labels={labels}
                sourceHref={sourceHref}
              />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function EvidenceReferenceLinks({
  references,
  labels,
  sourceHref,
}: {
  references: string[];
  labels: AnalysisReportWorkspaceLabels;
  sourceHref: (reference: string) => string;
}) {
  return references.map((reference) => (
    <a
      key={reference}
      href={sourceHref(reference)}
      className="inline-flex min-h-11 items-center rounded-md border px-3 font-medium text-primary text-sm underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      aria-label={`${labels.openSource}: ${reference}`}
    >
      {reference}
    </a>
  ));
}

function ProvenanceSection({
  manifest,
  labels,
}: {
  manifest: AnalysisReportManifestV2;
  labels: AnalysisReportWorkspaceLabels;
}) {
  return (
    <section aria-labelledby="provenance-title">
      <h2 id="provenance-title" className="mb-3 font-semibold text-xl">
        {labels.provenance}
      </h2>
      <Card>
        <CardContent className="grid gap-3 p-4 text-sm sm:grid-cols-2">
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
        </CardContent>
      </Card>
    </section>
  );
}
