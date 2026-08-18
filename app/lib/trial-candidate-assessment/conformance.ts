import type { AssessmentAudience, TrialCandidateAssessment } from "./contracts";
import { buildAssessmentExport } from "./export";
import {
  buildPresentation,
  comparePresentationInvariants,
} from "./presentation";

const CONFORMANCE_SURFACES = [
  "patient",
  "managed-patient",
  "support",
  "clinician",
  "print",
  "export",
] as const satisfies readonly AssessmentAudience[];

export function buildPresentationConformanceReport(
  assessment: TrialCandidateAssessment,
) {
  const presentations = CONFORMANCE_SURFACES.map((audience) => ({
    audience,
    presentation: buildPresentation(assessment, {
      audience,
      patientId: assessment.patientId,
      canViewSensitiveEvidence: audience === "clinician",
      canAppendDisposition: audience === "clinician",
    }),
  }));
  const baseline = presentations[0]?.presentation;
  const findings = baseline
    ? presentations.flatMap(({ audience, presentation }) =>
        comparePresentationInvariants(baseline, presentation).map(
          (finding) => `${audience}: ${finding}`,
        ),
      )
    : ["patient: presentation-missing"];
  const publicSourceIdentity = assessment.candidates[0]?.sourceRecordId;
  for (const format of ["json", "csv", "markdown"] as const) {
    const output = buildAssessmentExport(assessment, {
      patientId: assessment.patientId,
      format,
    });
    if (
      publicSourceIdentity &&
      !output.content.includes(publicSourceIdentity)
    ) {
      findings.push(`${format}: source-identity-missing`);
    }
  }
  return {
    passed: findings.length === 0,
    contractVersion: assessment.contractVersion,
    surfaces: [...CONFORMANCE_SURFACES],
    findings,
  };
}
