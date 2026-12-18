// Offline synthetic qualification. This module is deliberately outside
// all three Worker entrypoints. Never accept an assessment from the client.
import { runTrialCandidateAssessment } from "../trial-candidate-assessment/assessment";
import type { TrialAssessmentJobInput } from "../trial-candidate-assessment/contracts";
import { governedScreeningEvidence } from "../trial-candidate-assessment/screening-evidence";
import type { checkTrialRows, TrialFindingProof } from "./qualification.server";
import { hash } from "./records.server";
import type { BoardPackage } from "./report-sources.server";

type Source = BoardPackage["pathology"];
type Registry = Parameters<typeof checkTrialRows>[1];
export type TrialPacket = { input: TrialAssessmentJobInput; digest: string };
// Only the exact synthetic registry, policy set and source receipt in
// scripts/v2/trial-fixture.ts qualify here. A new packet hash cannot authorize
// a replacement rule or site under the same version. Pin JSON bytes in
// fixture field order, excluding the registry's own digest field.
const fixtureRegistry =
  "a598c67d39c82268f2b706e125fadae70ce00cdaf40642190689bfec5ab91281";
const fixtureContext =
  "6a3e1c86cf90ccc0f7e3392769b6dd1ce9da6ed4bf2aee45fca5bfb38f31ec78";
function digestJson(value: unknown) {
  return hash(new TextEncoder().encode(JSON.stringify(value)).buffer);
}
export function trialDigest(input: TrialAssessmentJobInput, sources: Source[]) {
  return digestJson(["trial-review/1", input, sources]);
}
function requireBound(ok: unknown): asserts ok {
  if (!ok) throw new Error("Unbound trial assessment");
}
function coordinates(point: { latitude?: number; longitude?: number }) {
  const { latitude: x, longitude: y } = point;
  return (
    x !== undefined &&
    y !== undefined &&
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    Math.abs(x) <= 90 &&
    Math.abs(y) <= 180
  );
}
export async function trialFindings(
  packet: TrialPacket,
  selected: Registry,
  sources: Source[],
) {
  const { input, digest } = packet;
  const version = input.registryVersions[0];
  const evidence = input.snapshot.evidence;
  const origin = input.snapshot.preferences?.travelOrigin;
  requireBound(
    input.contractVersion === "trial-candidate-assessment/5" &&
      !input.modelAssessment &&
      version &&
      input.registryVersions.length === 1 &&
      version.id === selected.id &&
      version.source === "Synthetic registry" &&
      version.criteria.length === selected.criteria.length &&
      new Set(version.criteria.map((row) => row.id)).size ===
        selected.criteria.length &&
      version.criteria.length > 0 &&
      version.freshness === "current" &&
      input.sources.length === 1 &&
      input.sources[0]?.source === version.source &&
      input.sources[0]?.status === "complete" &&
      input.policyVersions.clinicalRelevance === "clinical-relevance/2" &&
      evidence.length === sources.length &&
      new Set(evidence.map((f) => f.id)).size === evidence.length &&
      (!origin ||
        (coordinates(origin) &&
          ["exact", "postal", "city", "region", "country", "unknown"].includes(
            origin.precision,
          ))) &&
      new Set(version.sites.map((s) => s.id)).size === version.sites.length &&
      version.sites.every(
        (s) =>
          s.id.trim() &&
          s.name.trim() &&
          s.distanceKm === undefined &&
          ((s.latitude === undefined && s.longitude === undefined) ||
            coordinates(s)),
      ) &&
      digest === (await trialDigest(input, sources)),
  );
  const { payloadDigest, ...registry } = version;
  requireBound(
    payloadDigest === `sha256:${fixtureRegistry}` &&
      (await digestJson(registry)) === fixtureRegistry &&
      (await digestJson([
        input.createdAt,
        input.policyVersions,
        input.sources,
      ])) === fixtureContext,
  );
  const governed = governedScreeningEvidence(
    evidence,
    input.createdAt,
    "clinical-relevance/2",
  );
  for (const fact of evidence) {
    const src = sources.find((s) => s.decision === fact.id);
    requireBound(
      src?.reportDate &&
        src.attestation &&
        src.quote.trim() &&
        src.quote === fact.value &&
        fact.observedAt === src.reportDate + "T00:00:00.000Z" &&
        fact.sourceId === src.assignment &&
        fact.sourceDigest === "sha256:" + src.digest &&
        fact.provenance === "attested/" + src.attestation &&
        fact.verification === "verified" &&
        fact.permittedUse === "trial-screening" &&
        fact.precision === "exact" &&
        fact.contradiction === "none" &&
        governed.includes(fact),
    );
  }
  for (const criterion of version.criteria) {
    const c = selected.criteria.find((row) => row.id === criterion.id);
    const rule = criterion.deterministicRule;
    requireBound(
      c &&
        c.kind === criterion.kind &&
        c.text === criterion.text &&
        c.text.trim() &&
        criterion.assessmentScope !== "audit-only" &&
        (!rule ||
          (rule.operator === "equals" &&
            typeof rule.approvedForVerifiedConflict === "boolean" &&
            rule.requiredPrecision === "exact" &&
            rule.valueType === "coded-string" &&
            Number.isSafeInteger(rule.maximumEvidenceAgeDays) &&
            rule.maximumEvidenceAgeDays >= 0 &&
            rule.comparisonVersion === "fixture-match/1" &&
            rule.allowedProvenancePrefixes.length === 1 &&
            rule.allowedProvenancePrefixes[0] === "attested/" &&
            rule.value.trim())),
    );
  }
  const [candidate] = runTrialCandidateAssessment(input).candidates;
  requireBound(
    candidate &&
      candidate.registryVersionId === selected.id &&
      candidate.criterionFindings.length === selected.criteria.length,
  );
  const proof = new Map<string, TrialFindingProof>();
  for (const finding of candidate.criterionFindings) {
    if (finding.state === "unknown") continue;
    const {
      criterionId: id,
      criterionText: text,
      criterionKind: kind,
      state,
      patientEvidenceRefs: decisions,
    } = finding;
    const ref = selected.id + "#" + id;
    requireBound(
      (kind === "inclusion" || kind === "exclusion") &&
        finding.method === "deterministic" &&
        finding.registryEvidenceRef === ref &&
        (state === "met" || state === "not_met"),
    );
    const conflict =
      kind === "inclusion" ? state === "not_met" : state === "met";
    requireBound(
      candidate.verifiedConflicts.some(
        (c) =>
          c.criterionId === id &&
          c.registryEvidenceRef === ref &&
          c.ruleVersion === finding.methodVersion &&
          JSON.stringify(c.patientEvidenceRefs) === JSON.stringify(decisions),
      ) === conflict,
    );
    proof.set(id, { registry: selected.id, kind, text, state, decisions });
  }
  const nearby = candidate.recruitingSiteProximity;
  const proximity =
    nearby?.status === "definitive" &&
    nearby.siteName &&
    nearby.distanceKm !== undefined &&
    Number.isFinite(nearby.distanceKm)
      ? "Recruiting site proximity only. " +
        nearby.siteName +
        " / " +
        nearby.distanceKm.toFixed(1) +
        " km / " +
        nearby.sitePrecision +
        " precision."
      : "Recruiting site proximity unknown.";
  return { proof, proximity };
}
