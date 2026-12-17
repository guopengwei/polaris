import type { PatientEvidence } from "./contracts";

export function governedScreeningEvidence(
  evidence: PatientEvidence[],
  assessedAt: string,
  policyVersion: "clinical-relevance/1" | "clinical-relevance/2",
): PatientEvidence[] {
  const assessedAtMs = Date.parse(assessedAt);
  return evidence.filter((fact) => {
    const observedAtMs = Date.parse(fact.observedAt);
    const ageDays = (assessedAtMs - observedAtMs) / 86_400_000;
    const kind = fact.kind.trim().toLocaleLowerCase("en-US");
    const maximumAgeDays = /(biomarker|mutation|variant|genomic)/u.test(kind)
      ? 730
      : /stage/u.test(kind)
        ? 180
        : 3650;
    const verified =
      fact.verification === "verified" && fact.precision === "exact";
    const resolvedPrimaryDisease =
      policyVersion === "clinical-relevance/2" &&
      ((fact.verification === "unverified" &&
        fact.evidenceAuthority === "resolved-primary-disease") ||
        // Verifying a diagnosis does not confer precision. Keep the explicit,
        // selected label available to recall, never to exact conflict rules.
        (fact.verification === "verified" &&
          fact.precision === "unknown" &&
          fact.evidenceAuthority === "clinician-verified" &&
          fact.id.startsWith("selected-disease:") &&
          (fact.review?.decision === "verify" ||
            fact.review?.decision === "correct"))) &&
      /^(disease|diagnosis|cancer|subtype)$/u.test(kind);
    const resolvedMolecularFinding =
      policyVersion === "clinical-relevance/2" &&
      fact.verification === "unverified" &&
      fact.evidenceAuthority === "resolved-molecular-finding" &&
      /(biomarker|mutation|variant|genomic)/u.test(kind) &&
      fact.precision === "exact";
    return (
      (verified || resolvedPrimaryDisease || resolvedMolecularFinding) &&
      fact.contradiction === "none" &&
      fact.permittedUse === "trial-screening" &&
      Number.isFinite(ageDays) &&
      ageDays >= 0 &&
      ageDays <= maximumAgeDays
    );
  });
}
