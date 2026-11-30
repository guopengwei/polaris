import { normalizeQueueLanguage } from "@workers/shared/queues";
import type { GuidelineAnalysisPayload } from "~/lib/guideline/contract";
import type { getGuidelineValidationIssues } from "~/lib/guideline/report";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";

export function isValidEnhancedGuidelineEvidence(
  payload: GuidelineAnalysisPayload,
): boolean {
  return getEnhancedEvidenceValidationIssues(payload).length === 0;
}

function getEvidenceGovernedArrayGroups(
  payload: GuidelineAnalysisPayload,
): ReadonlyArray<readonly [string, unknown[]]> {
  return [
    ["$.diagnosis.molecularProfile", payload.diagnosis.molecularProfile],
    ["$.diagnosis.criticalDataGaps", payload.diagnosis.criticalDataGaps],
    [
      "$.treatmentStrategy.decisionTree",
      payload.treatmentStrategy.decisionTree,
    ],
    [
      "$.treatmentStrategy.visualTimeline",
      payload.treatmentStrategy.visualTimeline,
    ],
    [
      "$.treatmentStrategy.clinicalTrialKeywords",
      payload.treatmentStrategy.clinicalTrialKeywords,
    ],
    [
      "$.toxicityManagement.sideEffectMatrix",
      payload.toxicityManagement.sideEffectMatrix,
    ],
    [
      "$.toxicityManagement.prehabilitationPlan",
      payload.toxicityManagement.prehabilitationPlan,
    ],
    [
      "$.holisticCare.nutritionalStrategy.specificRecommendations",
      payload.holisticCare.nutritionalStrategy.specificRecommendations,
    ],
    [
      "$.holisticCare.nutritionalStrategy.supplementInteractions",
      payload.holisticCare.nutritionalStrategy.supplementInteractions,
    ],
    ["$.questionsForDoctor", payload.questionsForDoctor],
  ] as const;
}

function getEvidenceGovernedReportPaths(
  payload: GuidelineAnalysisPayload,
): string[] {
  return getEvidenceGovernedArrayGroups(payload).flatMap(([path, entries]) =>
    entries.map((_, index) => `${path}[${index}]`),
  );
}

function getAllowedGuidelineReportPaths(
  payload: GuidelineAnalysisPayload,
): ReadonlySet<string> {
  return new Set([
    ...getEvidenceGovernedReportPaths(payload),
    "$.diagnosis.oneLineSummary",
    "$.diagnosis.tnmStaging",
    "$.holisticCare.nutritionalStrategy.dietaryApproach",
    "$.holisticCare.psychosocial.heritableRiskAnalysis",
    "$.holisticCare.psychosocial.familialPattern",
    "$.holisticCare.psychosocial.caregiverGuidance",
    "$.executiveSummary",
  ]);
}

export function sanitizeGuidelineEvidenceBindings(
  payload: GuidelineAnalysisPayload,
  language?: string,
): GuidelineAnalysisPayload {
  const sanitized = structuredClone(payload);
  const allowedPaths = getAllowedGuidelineReportPaths(sanitized);
  for (const finding of sanitized.evidenceAssessment?.findings ?? []) {
    finding.reportPaths = finding.reportPaths?.filter((path) =>
      allowedPaths.has(path),
    );
  }
  const linkedPaths = new Set(
    sanitized.evidenceAssessment?.findings.flatMap(
      (finding) => finding.reportPaths ?? [],
    ) ?? [],
  );
  let omittedScalar = false;
  const absent = getMergedDictionary(normalizeQueueLanguage(language)).common
    .analysisReportWorkspace.interpretation.not_assessed;
  if (!linkedPaths.has("$.diagnosis.oneLineSummary")) {
    sanitized.diagnosis.oneLineSummary = absent;
    omittedScalar = true;
  }
  if (
    sanitized.diagnosis.tnmStaging &&
    !linkedPaths.has("$.diagnosis.tnmStaging")
  ) {
    sanitized.diagnosis.tnmStaging = null;
    omittedScalar = true;
  }
  if (!linkedPaths.has("$.holisticCare.nutritionalStrategy.dietaryApproach")) {
    sanitized.holisticCare.nutritionalStrategy.dietaryApproach = absent;
    omittedScalar = true;
  }
  for (const field of ["heritableRiskAnalysis", "caregiverGuidance"] as const) {
    if (!linkedPaths.has(`$.holisticCare.psychosocial.${field}`)) {
      sanitized.holisticCare.psychosocial[field] = absent;
      omittedScalar = true;
    }
  }
  if (!linkedPaths.has("$.holisticCare.psychosocial.familialPattern"))
    sanitized.holisticCare.psychosocial.familialPattern = "not_assessed";
  if (!linkedPaths.has("$.executiveSummary")) {
    sanitized.executiveSummary = absent;
    omittedScalar = true;
  }
  if (omittedScalar) {
    sanitized.overallAssessment = "insufficient_evidence";
    sanitized.complianceScore = null;
  }
  const remappedPaths = new Map<string, string>();

  for (const [basePath, rows] of getEvidenceGovernedArrayGroups(sanitized)) {
    const supportedRows: unknown[] = [];
    rows.forEach((row, index) => {
      const originalPath = `${basePath}[${index}]`;
      if (linkedPaths.has(originalPath)) {
        remappedPaths.set(originalPath, `${basePath}[${supportedRows.length}]`);
        supportedRows.push(row);
      }
    });
    rows.splice(0, rows.length, ...supportedRows);
  }

  for (const finding of sanitized.evidenceAssessment?.findings ?? []) {
    finding.reportPaths = finding.reportPaths?.map(
      (path) => remappedPaths.get(path) ?? path,
    );
  }

  return sanitized;
}

export function getEnhancedEvidenceValidationIssues(
  payload: GuidelineAnalysisPayload,
  sources?: { patient: string; guideline: string },
): ReturnType<typeof getGuidelineValidationIssues> {
  const assessment = payload.evidenceAssessment;
  if (!assessment) {
    return [{ path: "$.evidenceAssessment", code: "required" }];
  }

  const issues: ReturnType<typeof getGuidelineValidationIssues> = [];
  const requiredRefs = new Set(["patient:1", "guideline:1"]);
  const refsAreValid = (references: string[]) => {
    const actualRefs = new Set(references);
    return (
      actualRefs.size === requiredRefs.size &&
      [...requiredRefs].every((reference) => actualRefs.has(reference))
    );
  };
  const assessed =
    payload.overallAssessment !== "insufficient_evidence" &&
    payload.overallAssessment !== "not_assessed";
  const allowedReportPaths = getAllowedGuidelineReportPaths(payload);
  const linkedPaths = new Set(
    assessment.findings.flatMap((finding) => finding.reportPaths ?? []),
  );
  if (assessed) {
    for (const path of allowedReportPaths) {
      if (path === "$.diagnosis.tnmStaging" && !payload.diagnosis.tnmStaging)
        continue;
      if (
        path === "$.holisticCare.psychosocial.familialPattern" &&
        payload.holisticCare.psychosocial.familialPattern === "not_assessed"
      )
        continue;
      if (!linkedPaths.has(path))
        issues.push({ path, code: "evidence_binding_required" });
    }
  }
  if (
    payload.holisticCare.psychosocial.familialPattern !== "not_assessed" &&
    !linkedPaths.has("$.holisticCare.psychosocial.familialPattern")
  ) {
    issues.push({
      path: "$.holisticCare.psychosocial.familialPattern",
      code: "evidence_binding_required",
    });
  }
  if (sources) {
    const sections = new Set(
      [...sources.guideline.matchAll(/^#{1,6}\s+(.+)$/gmu)].map((match) =>
        (match[1] ?? "").trim(),
      ),
    );
    if (!sections.size) sections.add("Supplied guideline excerpt");
    const sectionLists = [
      assessment.scoreRationale.guidelineSections,
      ...assessment.findings.map((finding) => finding.guidelineSections),
    ];
    if (
      sectionLists.some((list) =>
        list.some((section) => !sections.has(section)),
      )
    )
      issues.push({
        path: "$.evidenceAssessment",
        code: "unknown_guideline_section",
      });
    for (const finding of assessment.findings) {
      const excerpts = finding.sourceExcerpts ?? [];
      if (
        !["patient:1", "guideline:1"].every((ref) =>
          excerpts.some(
            (excerpt) =>
              excerpt.sourceRef === ref &&
              excerpt.quote.trim().length > 0 &&
              (ref === "patient:1"
                ? sources.patient
                : sources.guideline
              ).includes(excerpt.quote),
          ),
        )
      ) {
        issues.push({
          path: "$.evidenceAssessment.findings",
          code: "exact_source_excerpt_required",
        });
      }
    }
  }

  if (assessed && assessment.findings.length === 0) {
    issues.push({
      path: "$.evidenceAssessment.findings",
      code: "assessed_finding_required",
    });
  }
  if (!assessment.scoreRationale.explanation.trim()) {
    issues.push({
      path: "$.evidenceAssessment.scoreRationale.explanation",
      code: "required_string",
    });
  }
  if (!refsAreValid(assessment.scoreRationale.evidenceRefs)) {
    issues.push({
      path: "$.evidenceAssessment.scoreRationale.evidenceRefs",
      code: "both_evidence_references_required",
    });
  }
  if (assessment.scoreRationale.guidelineSections.length === 0) {
    issues.push({
      path: "$.evidenceAssessment.scoreRationale.guidelineSections",
      code: "guideline_section_required",
    });
  }

  for (const [index, finding] of assessment.findings.entries()) {
    const path = `$.evidenceAssessment.findings[${index}]`;
    if (!finding.statement.trim()) {
      issues.push({ path: `${path}.statement`, code: "required_string" });
    }
    if (!finding.scoreRationale.trim()) {
      issues.push({
        path: `${path}.scoreRationale`,
        code: "required_string",
      });
    }
    if (!refsAreValid(finding.evidenceRefs)) {
      issues.push({
        path: `${path}.evidenceRefs`,
        code: "both_evidence_references_required",
      });
    }
    if (finding.guidelineSections.length === 0) {
      issues.push({
        path: `${path}.guidelineSections`,
        code: "guideline_section_required",
      });
    }
    const reportPaths = finding.reportPaths ?? [];
    for (const reportPath of reportPaths) {
      if (!allowedReportPaths.has(reportPath)) {
        issues.push({
          path: `${path}.reportPaths`,
          code: "report_path_invalid",
        });
      }
    }
  }

  return issues;
}
