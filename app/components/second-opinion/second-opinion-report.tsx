import { CopyIcon } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AiDataQualityCard } from "~/components/patient/ai-data-quality-card";
import {
  type ReportViewMode,
  ReportViewModeToggle,
} from "~/components/patient/report-view-mode-toggle";
import { SecondOpinionPatientOverview } from "~/components/patient/second-opinion/SecondOpinionPatientOverview";
import { ReportMedicalNotice } from "~/components/reports/ReportMedicalNotice";
import { ReportActionMenu } from "~/components/reports/report-action-menu";
import { ReportEmailDialog } from "~/components/reports/report-email-dialog";
import { SecondOpinionDisplayShell } from "~/components/reports/second-opinion-display-shell";
import { ActionPlanTab } from "~/components/second-opinion/ActionPlanTab";
import { CandidAssessmentTab } from "~/components/second-opinion/CandidAssessmentTab";
import { CriticalIssuesTab } from "~/components/second-opinion/CriticalIssuesTab";
import { DiagnosticReviewTab } from "~/components/second-opinion/DiagnosticReviewTab";
import { ExecutiveSummaryTab } from "~/components/second-opinion/ExecutiveSummaryTab";
import { TreatmentOptionsTab } from "~/components/second-opinion/TreatmentOptionsTab";
import { ConfidenceBadge } from "~/components/second-opinion/utils";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { useAuthUser } from "~/hooks/use-auth-user";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { buildAnalysisReportMarkdown } from "~/lib/analysis-report/distribution";
import { analysisReportManifestV2Schema } from "~/lib/analysis-report/manifest";
import {
  buildReportPdfDownloadPath,
  buildReportPdfEmailPath,
} from "~/lib/constants/report-pdf";
import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";
import { useTranslations } from "~/lib/i18n/context";
import type { TranslationDictionary } from "~/lib/i18n/types";
import type { SecondOpinionReportView } from "~/lib/queries/second-opinion.server";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
import { resolveSecondOpinionDisplayLayout } from "~/lib/second-opinion/display-layout";
import { normalizeSecondOpinionReport } from "~/lib/second-opinion/report";
import {
  formatRelative,
  type SnapshotEvidence,
} from "~/lib/second-opinion/workspace";
import { formatDate } from "~/lib/utils";
import { trackUxEvent } from "~/lib/ux-analytics/client";
export function SecondOpinionDisplay({
  reportEntry,
  snapshots,
  canViewCandid,
  patientName,
  embeddedInWorkspace = false,
}: {
  snapshots: SnapshotEvidence;
  canViewCandid: boolean;
  reportEntry: SecondOpinionReportView;
  patientName: string | null;
  embeddedInWorkspace?: boolean;
}) {
  const { user } = useAuthUser();
  const [detailsTab, setDetailsTab] = useState("overview");
  const [reportViewMode, setReportViewMode] =
    useState<ReportViewMode>("simple");
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const clinicalDetailsRef = useRef<HTMLDivElement | null>(null);
  const dictionary = useTranslations();
  const t = dictionary.dashboard.secondOpinionPage;
  const reportPdfActions = dictionary.common.reportPdfActions;
  const patientOverviewCopy = t.patientOverview;
  const formatRelativeTime = useRelativeTimeFormatter();
  const snapshotMeta = snapshots.snapshotMetaByHash[reportEntry.contextHash];
  const snapshotDocumentCount = snapshotMeta?.documentCount ?? null;
  const analysisSnapshotDataHash = snapshotMeta?.dataHash ?? null;
  const hasNewerData =
    snapshots.latestSnapshotDataHash && analysisSnapshotDataHash
      ? snapshots.latestSnapshotDataHash !== analysisSnapshotDataHash
      : Boolean(
          snapshots.latestSnapshotHash &&
            reportEntry.contextHash &&
            snapshots.latestSnapshotHash !== reportEntry.contextHash,
        );
  const pdfState = resolveReportPdfState({
    reportStatus: reportEntry.status,
    pdfKey: reportEntry.pdfKey,
  });
  const isPdfReady = pdfState === "ready";
  const isPdfFailed = pdfState === "failed";
  const isPdfGenerating = pdfState === "generating";
  const reportDownloadHref = buildReportPdfDownloadPath(
    "second-opinion",
    reportEntry.id,
  );
  const reportEmailEndpoint = buildReportPdfEmailPath(
    "second-opinion",
    reportEntry.id,
  );

  useReportPdfPolling({
    reportType: "second-opinion",
    reportId: reportEntry.id,
    reportStatus: reportEntry.status,
    pdfKey: reportEntry.pdfKey,
  });

  if (!reportEntry.report) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="font-semibold text-xl">
            {t.breadcrumb}
          </CardTitle>
          <CardDescription>{t.section.noReportData}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const report = normalizeSecondOpinionReport(
    reportEntry.report,
    t.report.fallback,
  );
  const diagnosticQualityNote = report.diagnosticCertainty.diagnosticQuality
    ?.replace(/\s+/g, " ")
    .trim();
  const trimmedDiagnosticQualityNote =
    diagnosticQualityNote && diagnosticQualityNote.length > 180
      ? `${diagnosticQualityNote.slice(0, 177)}...`
      : diagnosticQualityNote || null;

  const handleCopyReport = async () => {
    const clinicalDetail = formatSecondOpinionReportMarkdown({
      report,
      referenceId: reportEntry.id,
      patientName,
      generatedAt: reportEntry.generatedAt,
      language: reportEntry.language,
      reportTitle: t.printHeader.title,
      reportCopy: dictionary.common.reports,
    });
    const parsedManifest = analysisReportManifestV2Schema.safeParse(
      reportEntry.reportManifest,
    );
    const markdown =
      parsedManifest.success && parsedManifest.data.engine === "second_opinion"
        ? buildAnalysisReportMarkdown({
            manifest: parsedManifest.data,
            labels: dictionary.common.analysisReportWorkspace,
            clinicalDetail,
          })
        : clinicalDetail;
    try {
      await navigator.clipboard.writeText(markdown);
      toast.success(t.toasts.copied);
    } catch {
      toast.error(t.toasts.copyFailed);
    }
  };

  const handlePrintReport = () => {
    if (typeof window === "undefined") return;
    void trackUxEvent("second_opinion_print_clicked");
    window.setTimeout(() => window.print(), 0);
  };

  const openClinicalDetails = (tab?: string) => {
    if (tab) {
      setDetailsTab(tab);
    }

    setReportViewMode("clinical");

    if (typeof window === "undefined") return;
    window.setTimeout(() => {
      clinicalDetailsRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 0);
  };

  const handleReportViewModeChange = (mode: ReportViewMode) => {
    if (mode === "clinical") {
      openClinicalDetails();
      return;
    }

    setReportViewMode("simple");
    if (typeof window === "undefined") return;
    window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 0);
  };

  const displayLayout = resolveSecondOpinionDisplayLayout(
    embeddedInWorkspace,
    reportViewMode,
  );

  return (
    <>
      <SecondOpinionDisplayShell
        embeddedInWorkspace={embeddedInWorkspace}
        showReportHeader={displayLayout.showReportHeader}
        showViewModeToggle={displayLayout.showViewModeToggle}
        title={t.section.cardTitle}
        generatedLabel={t.section.generatedTemplate.replace(
          "{time}",
          formatRelative(
            reportEntry.generatedAt,
            t.section.unknownTime,
            formatRelativeTime,
          ),
        )}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyReport}
              title={t.reportActions.copyFullReport}
              aria-label={t.reportActions.copyFullReport}
            >
              <CopyIcon className="size-4" />
            </Button>
            <ReportActionMenu
              downloadHref={reportDownloadHref}
              onEmail={() => setIsEmailDialogOpen(true)}
              onPrint={handlePrintReport}
              isPdfReady={isPdfReady}
              isPdfGenerating={isPdfGenerating}
              isPdfFailed={isPdfFailed}
              labels={{
                downloadPdf: reportPdfActions.downloadPdf,
                emailReport: reportPdfActions.emailReport,
                printFallback: reportPdfActions.printFallback,
                generatingPdf: reportPdfActions.generatingPdf,
                pdfUnavailable: reportPdfActions.pdfUnavailable,
                menuAriaLabel: reportPdfActions.menuAriaLabel,
              }}
            />
          </>
        }
        viewModeToggle={
          <ReportViewModeToggle
            value={reportViewMode}
            onChange={handleReportViewModeChange}
          />
        }
      >
        <AiDataQualityCard
          updatedAt={reportEntry.generatedAt}
          documentCount={snapshotDocumentCount}
          confidence={<ConfidenceBadge confidence={report.overallConfidence} />}
          hasNewerData={hasNewerData}
          notes={
            trimmedDiagnosticQualityNote
              ? [trimmedDiagnosticQualityNote]
              : undefined
          }
        />

        {displayLayout.showPatientOverview ? (
          <SecondOpinionPatientOverview
            report={report}
            onViewActionPlan={() => openClinicalDetails("actions")}
            onViewAllQuestions={() => openClinicalDetails("actions")}
          />
        ) : null}

        {displayLayout.showClinicalDetails ? (
          <div ref={clinicalDetailsRef} className="space-y-3">
            {embeddedInWorkspace ? null : (
              <div className="space-y-1">
                <h3 className="font-semibold text-sm">
                  {patientOverviewCopy.clinicalDetailsTitle}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {patientOverviewCopy.clinicalDetailsDescription}
                </p>
              </div>
            )}

            <div
              className={
                embeddedInWorkspace
                  ? "min-w-0"
                  : "rounded-lg border border-border/60 bg-background"
              }
            >
              <Tabs
                value={detailsTab}
                onValueChange={(value) => setDetailsTab(value)}
                className="w-full"
              >
                <div className="border-b bg-muted/5 px-4 py-3">
                  <div className="rounded-lg bg-muted p-1">
                    <TabsList className="scrollbar-hide scroll-momentum flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto bg-transparent p-0 md:h-auto md:flex-wrap md:overflow-visible">
                      <TabsTrigger
                        value="overview"
                        className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                        title={t.tabs.overview}
                      >
                        {t.tabs.overview}
                      </TabsTrigger>
                      <TabsTrigger
                        value="diagnosis"
                        className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                        title={t.tabs.diagnosis}
                      >
                        {t.tabs.diagnosis}
                      </TabsTrigger>
                      <TabsTrigger
                        value="treatment"
                        className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                        title={t.tabs.treatment}
                      >
                        {t.tabs.treatment}
                      </TabsTrigger>
                      <TabsTrigger
                        value="critical"
                        className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                        title={t.tabs.critical}
                      >
                        {t.tabs.critical}
                      </TabsTrigger>
                      <TabsTrigger
                        value="actions"
                        className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                        title={t.tabs.actions}
                      >
                        {t.tabs.actions}
                      </TabsTrigger>
                      {canViewCandid ? (
                        <TabsTrigger
                          value="candid"
                          className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                          title={t.tabs.candid}
                        >
                          {t.tabs.candid}
                        </TabsTrigger>
                      ) : null}
                    </TabsList>
                  </div>
                </div>

                <TabsContent value="overview">
                  <ExecutiveSummaryTab
                    report={report}
                    showAssessmentSummary={!embeddedInWorkspace}
                  />
                </TabsContent>

                <TabsContent value="diagnosis">
                  <DiagnosticReviewTab report={report} />
                </TabsContent>

                <TabsContent value="treatment">
                  <TreatmentOptionsTab report={report} />
                </TabsContent>

                <TabsContent value="critical">
                  <CriticalIssuesTab report={report} />
                </TabsContent>

                <TabsContent value="actions">
                  <ActionPlanTab report={report} />
                </TabsContent>

                {canViewCandid ? (
                  <TabsContent value="candid">
                    <CandidAssessmentTab report={report} />
                  </TabsContent>
                ) : null}
              </Tabs>
            </div>
          </div>
        ) : null}

        {displayLayout.showMedicalNotice ? <ReportMedicalNotice /> : null}
      </SecondOpinionDisplayShell>

      <div className="hidden space-y-10 print:block">
        <section className="space-y-3">
          <h2 className="font-semibold text-foreground text-lg">
            {t.tabs.overview}
          </h2>
          <ExecutiveSummaryTab report={report} />
        </section>

        <section className="print-break-before-page space-y-3">
          <h2 className="font-semibold text-foreground text-lg">
            {t.tabs.diagnosis}
          </h2>
          <DiagnosticReviewTab report={report} />
        </section>

        <section className="print-break-before-page space-y-3">
          <h2 className="font-semibold text-foreground text-lg">
            {t.tabs.treatment}
          </h2>
          <TreatmentOptionsTab report={report} />
        </section>

        <section className="print-break-before-page space-y-3">
          <h2 className="font-semibold text-foreground text-lg">
            {t.tabs.critical}
          </h2>
          <CriticalIssuesTab report={report} />
        </section>

        <section className="print-break-before-page space-y-3">
          <h2 className="font-semibold text-foreground text-lg">
            {t.tabs.actions}
          </h2>
          <ActionPlanTab report={report} />
        </section>

        {canViewCandid ? (
          <section className="print-break-before-page space-y-3">
            <h2 className="font-semibold text-foreground text-lg">
              {t.tabs.candid}
            </h2>
            <CandidAssessmentTab report={report} />
          </section>
        ) : null}
      </div>
      <ReportEmailDialog
        open={isEmailDialogOpen}
        onOpenChange={setIsEmailDialogOpen}
        endpoint={reportEmailEndpoint}
        defaultEmail={user.email}
        labels={{
          title: reportPdfActions.emailDialog.title,
          description: reportPdfActions.emailDialog.description,
          emailLabel: reportPdfActions.emailDialog.emailLabel,
          emailPlaceholder: reportPdfActions.emailDialog.emailPlaceholder,
          cancel: reportPdfActions.emailDialog.cancel,
          send: reportPdfActions.emailDialog.send,
          sending: reportPdfActions.emailDialog.sending,
          success: reportPdfActions.emailDialog.success,
          errors: {
            invalidEmail: reportPdfActions.emailDialog.errors.invalidEmail,
            rateLimited: reportPdfActions.emailDialog.errors.rateLimited,
            reportNotFound: reportPdfActions.emailDialog.errors.reportNotFound,
            pdfGenerating: reportPdfActions.emailDialog.errors.pdfGenerating,
            pdfUnavailable: reportPdfActions.emailDialog.errors.pdfUnavailable,
            queueUnavailable:
              reportPdfActions.emailDialog.errors.queueUnavailable,
            generic: reportPdfActions.emailDialog.errors.generic,
          },
        }}
      />
    </>
  );
}

function formatSecondOpinionReportMarkdown(input: {
  report: ReturnType<typeof normalizeSecondOpinionReport>;
  referenceId: string;
  patientName: string | null;
  generatedAt: string | null;
  language: string;
  reportTitle: string;
  reportCopy: TranslationDictionary["common"]["reports"];
}): string {
  const formatLabel = (value: string) =>
    value
      .trim()
      .replace(/_/g, " ")
      .replace(/\b\w/g, (match) => match.toUpperCase());

  const generatedAt = input.generatedAt
    ? formatDate(input.generatedAt, "yyyy-MM-dd", input.language)
    : formatDate(new Date(), "yyyy-MM-dd", input.language);

  const lines: string[] = [
    `# ${input.reportTitle}`,
    "",
    input.reportCopy.tagline,
    "",
    `- ${input.reportCopy.fields.patient}: ${input.patientName || input.reportCopy.anonymousPatient}`,
    `- ${input.reportCopy.fields.generated}: ${generatedAt}`,
    `- ${input.reportCopy.fields.language}: ${input.language}`,
    `- ${input.reportCopy.fields.overallConfidence}: ${formatLabel(input.report.overallConfidence)}`,
    "",
    "## Executive summary",
    input.report.executiveSummary.trim(),
  ];

  if (input.report.keyTakeaways.length > 0) {
    lines.push("", "## Key takeaways");
    for (const takeaway of input.report.keyTakeaways) {
      lines.push(`- ${takeaway.trim()}`);
    }
  }

  lines.push("", "## Diagnostic certainty");
  lines.push(
    `- Assessment: ${formatLabel(input.report.diagnosticCertainty.assessment)}`,
  );
  lines.push(
    `- Confidence: ${formatLabel(input.report.diagnosticCertainty.confidence)}`,
  );
  if (input.report.diagnosticCertainty.diagnosticQuality.trim()) {
    lines.push(
      `- Diagnostic quality: ${input.report.diagnosticCertainty.diagnosticQuality.trim()}`,
    );
  }
  if (input.report.diagnosticCertainty.explanation.trim()) {
    lines.push("", "### Explanation");
    lines.push(input.report.diagnosticCertainty.explanation.trim());
  }

  if (input.report.diagnosticCertainty.differentialDiagnoses.length > 0) {
    lines.push("", "### Differential diagnoses");
    for (const differential of input.report.diagnosticCertainty
      .differentialDiagnoses) {
      const headerParts = [
        differential.condition.trim(),
        differential.likelihood.trim(),
      ].filter(Boolean);
      lines.push(`- **${headerParts.join(" — ")}**`);
      if (differential.rationale.trim()) {
        lines.push(`  - Rationale: ${differential.rationale.trim()}`);
      }
    }
  }

  if (input.report.diagnosticCertainty.recommendedTests.length > 0) {
    lines.push("", "### Recommended tests");
    for (const test of input.report.diagnosticCertainty.recommendedTests) {
      lines.push(
        `- **${test.test.trim()}** (Urgency: ${formatLabel(test.urgency)}): ${test.rationale.trim()}`,
      );
    }
  }

  lines.push("", "## Treatment review");
  if (input.report.treatmentReview.currentApproachAssessment.trim()) {
    lines.push("### Current approach assessment");
    lines.push(input.report.treatmentReview.currentApproachAssessment.trim());
  }
  if (input.report.treatmentReview.alignmentWithStandards.trim()) {
    lines.push("", "### Alignment with standards");
    lines.push(input.report.treatmentReview.alignmentWithStandards.trim());
  }

  if (input.report.treatmentReview.alternativeOptions.length > 0) {
    lines.push("", "### Alternative options");
    for (const [
      index,
      option,
    ] of input.report.treatmentReview.alternativeOptions.entries()) {
      const tags = [
        option.evidenceLevel.trim()
          ? `Evidence: ${option.evidenceLevel.trim()}`
          : "",
        option.nccnCategory ? `NCCN: ${option.nccnCategory}` : "",
        option.confidence
          ? `Confidence: ${formatLabel(option.confidence)}`
          : "",
      ].filter(Boolean);
      lines.push(
        `${index + 1}. **${option.name.trim()}**${tags.length > 0 ? ` (${tags.join(", ")})` : ""}`,
      );
      if (option.rationale.trim()) {
        lines.push(`   - Rationale: ${option.rationale.trim()}`);
      }
      if (option.tradeoffs.trim()) {
        lines.push(`   - Tradeoffs: ${option.tradeoffs.trim()}`);
      }
    }
  }

  if (input.report.treatmentReview.clinicalTrialMatching.length > 0) {
    lines.push("", "### Clinical trial matching");
    for (const trial of input.report.treatmentReview.clinicalTrialMatching) {
      lines.push(`- **${trial.indication.trim()}**`);
      if (trial.biomarkers.length > 0) {
        lines.push(`  - Biomarkers: ${trial.biomarkers.join(", ")}`);
      }
      if (trial.keywords.length > 0) {
        lines.push(`  - Keywords: ${trial.keywords.join(", ")}`);
      }
    }
  }

  if (input.report.treatmentReview.emergingTherapies.length > 0) {
    lines.push("", "### Emerging therapies");
    for (const therapy of input.report.treatmentReview.emergingTherapies) {
      lines.push(`- **${therapy.therapy.trim()}**`);
      if (therapy.status.trim()) {
        lines.push(`  - Status: ${therapy.status.trim()}`);
      }
      if (therapy.relevance.trim()) {
        lines.push(`  - Relevance: ${therapy.relevance.trim()}`);
      }
    }
  }

  if (
    input.report.gapsIdentified.length > 0 ||
    input.report.redFlags.length > 0
  ) {
    lines.push("", "## Gaps and red flags");

    if (input.report.gapsIdentified.length > 0) {
      lines.push("### Gaps identified");
      for (const gap of input.report.gapsIdentified) {
        lines.push(
          `- **${gap.gap.trim()}** (Urgency: ${formatLabel(gap.urgency)}): ${gap.impact.trim()}`,
        );
      }
      lines.push("");
    }

    if (input.report.redFlags.length > 0) {
      lines.push("### Red flags");
      for (const flag of input.report.redFlags) {
        lines.push(
          `- **${flag.flag.trim()}** (Severity: ${formatLabel(flag.severity)}): ${flag.reasoning.trim()}`,
        );
      }
    }
  }

  if (input.report.questionsForOncologist.length > 0) {
    lines.push("", "## Questions for oncologist");
    const byPriority = new Map<
      string,
      typeof input.report.questionsForOncologist
    >();
    for (const question of input.report.questionsForOncologist) {
      const key = question.priority;
      const current = byPriority.get(key) ?? [];
      current.push(question);
      byPriority.set(key, current);
    }

    const priorityOrder = ["critical", "important", "helpful"] as const;
    for (const priority of priorityOrder) {
      const questions = byPriority.get(priority);
      if (!questions || questions.length === 0) continue;
      lines.push(`### ${formatLabel(priority)}`);
      for (const question of questions) {
        lines.push(`- ${question.question.trim()}`);
        if (question.context.trim()) {
          lines.push(`  - Context: ${question.context.trim()}`);
        }
      }
      lines.push("");
    }
  }

  if (input.report.patientActions.length > 0) {
    lines.push("", "## Patient actions");
    const byUrgency = new Map<string, typeof input.report.patientActions>();
    for (const action of input.report.patientActions) {
      const key = action.urgency;
      const current = byUrgency.get(key) ?? [];
      current.push(action);
      byUrgency.set(key, current);
    }

    const urgencyOrder = ["immediate", "high", "moderate", "routine"] as const;
    for (const urgency of urgencyOrder) {
      const actions = byUrgency.get(urgency);
      if (!actions || actions.length === 0) continue;
      lines.push(`### ${formatLabel(urgency)}`);
      for (const action of actions) {
        lines.push(`- ${action.action.trim()}`);
        if (action.rationale.trim()) {
          lines.push(`  - Rationale: ${action.rationale.trim()}`);
        }
      }
      lines.push("");
    }
  }

  if (input.report.candidAssessment.trim()) {
    lines.push("", "## Candid assessment");
    lines.push(input.report.candidAssessment.trim());
  }

  lines.push(
    "",
    "---",
    "",
    input.reportCopy.markdown.disclaimer,
    "",
    input.reportCopy.url,
  );

  return lines.join("\n").trim();
}
