import {
  Document,
  Page,
  renderToBuffer,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";

import type { TrialCandidateAssessment } from "~/lib/trial-candidate-assessment/contracts";
import type { ReviewDispositionEvent } from "~/lib/trial-candidate-assessment/persistence.server";
import {
  LEGACY_ASSESSMENT_NOTICE,
  SCREENING_ONLY_NOTICE,
} from "~/lib/trial-candidate-assessment/presentation";

// Assessment PDFs intentionally use the governed English export vocabulary
// until the export contract carries an explicit requested locale.
const PDF_COPY = {
  title: "Trial Candidate Assessment",
  assessment: "Assessment:",
  contract: "Contract:",
  lifecycle: "Lifecycle:",
  snapshot: "Patient Snapshot:",
  coverage: "Source coverage",
  retainedFailures: "retained; failures:",
  candidates: "Candidates",
  relevanceScore: "Relevance Score:",
  scoreUnavailable: "Not available in this assessment format",
  registryVersion: "registry version:",
  freshness: "freshness:",
  source: "Source:",
  unknowns: "Unknowns:",
  conflicts: "Verified conflicts:",
  criteria: "Criterion evidence and provenance:",
  registryEvidence: "registry evidence:",
  patientEvidence: "patient evidence:",
  method: "method:",
  interventions: "Interventions:",
  sites: "Sites:",
  history: "Clinician review history",
  correction: "Proposed correction to",
  noDispositions: "No Review Dispositions have been recorded.",
} as const;

function formatPdfScore(score: number | undefined): string {
  return score == null
    ? PDF_COPY.scoreUnavailable
    : `${Math.max(0, Math.min(100, Math.round(score)))}/100 (heuristic; not an eligibility probability)`;
}

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 9, lineHeight: 1.4 },
  title: { fontSize: 18, marginBottom: 12 },
  notice: { borderWidth: 1, padding: 8, marginBottom: 12 },
  heading: { fontSize: 13, marginTop: 12, marginBottom: 4 },
  item: { marginBottom: 7 },
  muted: { color: "#444" },
});

export async function buildTrialCandidateAssessmentPdf(
  assessment: TrialCandidateAssessment,
  dispositions: ReviewDispositionEvent[],
): Promise<Uint8Array> {
  const buffer = await renderToBuffer(
    <Document title={PDF_COPY.title}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>{PDF_COPY.title}</Text>
        <Text style={styles.notice}>{SCREENING_ONLY_NOTICE}</Text>
        {assessment.lifecycle === "legacy" ? (
          <Text style={styles.notice}>{LEGACY_ASSESSMENT_NOTICE}</Text>
        ) : null}
        <Text>
          {PDF_COPY.assessment} {assessment.id}
        </Text>
        <Text>
          {PDF_COPY.contract} {assessment.contractVersion}
        </Text>
        <Text>
          {PDF_COPY.lifecycle} {assessment.lifecycle}
        </Text>
        <Text>
          {PDF_COPY.snapshot} {assessment.snapshotId} ·{" "}
          {assessment.patientSnapshot.createdAt}
        </Text>
        <Text style={styles.heading}>{PDF_COPY.coverage}</Text>
        {assessment.coverage.map((source) => (
          <Text key={source.source} style={styles.item}>
            {source.source}: {source.status}; {source.retainedRecords}{" "}
            {PDF_COPY.retainedFailures}{" "}
            {source.failures.join(", ") || "none recorded"}
          </Text>
        ))}
        <Text style={styles.heading}>{PDF_COPY.candidates}</Text>
        {assessment.candidates.map((candidate, candidateIndex) => (
          <View key={candidate.id} style={styles.item}>
            <Text>
              Rank {candidateIndex + 1}: {candidate.title} —{" "}
              {candidate.reviewTier}
            </Text>
            <Text>
              Why this trial may be relevant:{" "}
              {candidate.tierReasons.join("; ") || "not recorded"}
            </Text>
            <Text>
              {PDF_COPY.relevanceScore}{" "}
              {formatPdfScore(candidate.relevanceScore)}
            </Text>
            <Text style={styles.muted}>
              {candidate.source} {candidate.sourceRecordId};{" "}
              {PDF_COPY.registryVersion} {candidate.registryVersionId};{" "}
              {PDF_COPY.freshness} {candidate.freshness}
            </Text>
            {/^NCT\d{8}$/i.test(candidate.sourceRecordId) ? (
              <Text>
                {PDF_COPY.source} https://clinicaltrials.gov/study/
                {candidate.sourceRecordId}
              </Text>
            ) : null}
            <Text>
              {PDF_COPY.unknowns}{" "}
              {candidate.criterionFindings
                .flatMap((finding) => finding.missingEvidence)
                .join("; ") || "none recorded"}
            </Text>
            <Text>
              {PDF_COPY.conflicts}{" "}
              {candidate.verifiedConflicts
                .map(
                  (conflict) =>
                    `${conflict.criterionId}: ${conflict.explanation} [${conflict.registryEvidenceRef}; patient evidence ${conflict.patientEvidenceRefs.join(", ")}; rule ${conflict.ruleVersion}]`,
                )
                .join("; ") || "none recorded"}
            </Text>
            <Text>{PDF_COPY.criteria}</Text>
            {candidate.criterionFindings.map((finding) => (
              <Text key={finding.criterionId} style={styles.muted}>
                {finding.criterionKind} {finding.criterionId}: {finding.state} —{" "}
                {finding.criterionText}; {PDF_COPY.registryEvidence}{" "}
                {finding.registryEvidenceRef}; {PDF_COPY.patientEvidence}{" "}
                {finding.patientEvidenceRefs.join(", ") || "none"};{" "}
                {PDF_COPY.method} {finding.method} {finding.methodVersion}
              </Text>
            ))}
            <Text>
              {PDF_COPY.interventions}{" "}
              {candidate.interventions
                .map(
                  (intervention) =>
                    `${intervention.sourceName} (${intervention.type}; provenance ${intervention.provenance})`,
                )
                .join("; ") || "none reported"}
            </Text>
            <Text>
              {PDF_COPY.sites}{" "}
              {candidate.sites
                .map(
                  (site) =>
                    `${site.name} (${site.status}; ${site.city ?? "city unavailable"}, ${site.region ?? "region unavailable"}, ${site.country ?? "country unavailable"}; distance ${site.distanceKm ?? "unavailable"} km; contacts ${
                      site.contacts
                        .map(
                          (contact) =>
                            `${contact.role ?? "role unavailable"}: ${contact.name ?? "name unavailable"}, ${contact.email ?? contact.phone ?? "details unavailable"} [source ${contact.source}; retrieved ${contact.retrievedAt}; checked ${contact.checkedAt ?? "not independently checked"}]`,
                        )
                        .join(" | ") || "none reported"
                    })`,
                )
                .join("; ") || "none reported"}
            </Text>
          </View>
        ))}
        <Text style={styles.heading}>{PDF_COPY.history}</Text>
        {dispositions.length > 0 ? (
          dispositions.map((event) => (
            <View key={event.id} style={styles.item}>
              <Text>
                {event.createdAt}: {event.eventType}; {event.disposition};{" "}
                {event.reason}
              </Text>
              {event.correction ? (
                <Text style={styles.muted}>
                  {PDF_COPY.correction} {event.correction.evidenceId}: “
                  {event.correction.proposedValue}” (
                  {event.correction.proposedVerification})
                </Text>
              ) : null}
            </View>
          ))
        ) : (
          <Text>{PDF_COPY.noDispositions}</Text>
        )}
      </Page>
    </Document>,
  );
  return new Uint8Array(buffer);
}
