import { data } from "react-router";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import { buildTrialCandidateAssessmentPdf } from "~/lib/services/trial-candidate-assessment-pdf.server";
import { loadTrialCandidateAssessmentForExport } from "~/lib/services/trial-candidate-assessment-read.server";
import {
  type AssessmentExportFormat,
  buildAssessmentExport,
  resolveAssessmentPresentationPermissions,
  scopeAssessmentCandidates,
  scopeReviewDispositions,
} from "~/lib/trial-candidate-assessment";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.trial-candidate-assessments.$assessmentId.export";

const FORMATS = new Set<AssessmentExportFormat | "pdf">([
  "json",
  "csv",
  "markdown",
  "print",
  "email",
  "pdf",
]);

export async function loader({ params, request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const patientId = params.patientId;
  const assessmentId = params.assessmentId;
  if (!patientId || !assessmentId) {
    return data({ error: "assessment_identifier_required" }, { status: 400 });
  }
  await assertPatientCapability(
    user.id,
    patientId,
    "clinical-report.read",
    "Forbidden",
  );
  const rawFormat = new URL(request.url).searchParams.get("format") ?? "pdf";
  if (!FORMATS.has(rawFormat as AssessmentExportFormat | "pdf")) {
    return data({ error: "unsupported_export_format" }, { status: 400 });
  }
  const loaded = await loadTrialCandidateAssessmentForExport({
    assessmentId,
    patientId,
    actorRole: user.role,
  });
  if (!loaded) throw new Response(null, { status: 404 });
  const requestedCandidateIds = new URL(request.url).searchParams.getAll(
    "candidate",
  );
  let assessment: typeof loaded.assessment;
  try {
    assessment = scopeAssessmentCandidates(
      loaded.assessment,
      requestedCandidateIds,
    );
  } catch {
    return data({ error: "invalid_candidate_shortlist" }, { status: 400 });
  }
  const presentationPermissions = resolveAssessmentPresentationPermissions({
    role: user.role,
    patientId,
  });
  if (!presentationPermissions.canViewSensitiveEvidence) {
    const conceal = (candidate: (typeof assessment.candidates)[number]) => ({
      ...candidate,
      relevanceScore: undefined,
      orderingFactors: [],
      criterionFindings: [],
      verifiedConflicts: [],
      ...(candidate.screeningOutlook
        ? { screeningOutlook: { ...candidate.screeningOutlook, reasons: [] } }
        : {}),
    });
    assessment = {
      ...assessment,
      patientSnapshot: {
        ...assessment.patientSnapshot,
        evidence: [],
        metadata: undefined,
      },
      registryVersions: assessment.registryVersions.map((version) => ({
        ...version,
        criteria: [],
        rawEligibilityText: undefined,
      })),
      candidates: assessment.candidates.map(conceal),
      portfolio: assessment.portfolio.map(conceal),
      discoveryDecisions: undefined,
      discoveredRegistryVersions: undefined,
    };
  }
  const dispositions = presentationPermissions.canViewSensitiveEvidence
    ? scopeReviewDispositions(loaded.dispositions, requestedCandidateIds)
    : [];
  if (rawFormat === "pdf") {
    const languageResolution = await resolveEffectiveAiLanguageResolution({
      request,
      user,
    });
    const content = await buildTrialCandidateAssessmentPdf(
      assessment,
      dispositions,
      languageResolution.effectiveLanguage,
    );
    const pdfBody = new ArrayBuffer(content.byteLength);
    new Uint8Array(pdfBody).set(content);
    return new Response(pdfBody, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": `attachment; filename="trial-candidate-assessment-${assessmentId.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 80)}.pdf"`,
        "Content-Type": "application/pdf",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  const exported = buildAssessmentExport(assessment, {
    patientId,
    format: rawFormat as AssessmentExportFormat,
    dispositions,
  });
  return new Response(exported.content, {
    headers: {
      ...exported.headers,
      "Content-Disposition": `${rawFormat === "print" ? "inline" : "attachment"}; filename="${exported.filename}"`,
      "Content-Type": exported.contentType,
    },
  });
}
