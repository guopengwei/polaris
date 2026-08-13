import {
  Document,
  Page,
  renderToBuffer,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";

import type {
  ReviewDispositionEvent,
  TrialCandidateAssessment,
} from "~/lib/trial-candidate-assessment";
import { SCREENING_ONLY_NOTICE } from "~/lib/trial-candidate-assessment";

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
    <Document title="Trial Candidate Assessment">
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Trial Candidate Assessment</Text>
        <Text style={styles.notice}>{SCREENING_ONLY_NOTICE}</Text>
        <Text>Assessment: {assessment.id}</Text>
        <Text>Contract: {assessment.contractVersion}</Text>
        <Text>Lifecycle: {assessment.lifecycle}</Text>
        <Text style={styles.heading}>Source coverage</Text>
        {assessment.coverage.map((source) => (
          <Text key={source.source} style={styles.item}>
            {source.source}: {source.status}; {source.retainedRecords} retained;
            failures: {source.failures.join(", ") || "none recorded"}
          </Text>
        ))}
        <Text style={styles.heading}>Candidates</Text>
        {assessment.candidates.map((candidate) => (
          <View key={candidate.id} style={styles.item}>
            <Text>
              {candidate.title} — {candidate.reviewTier}
            </Text>
            <Text style={styles.muted}>
              {candidate.source} {candidate.sourceRecordId}; registry version:{" "}
              {candidate.registryVersionId}; freshness: {candidate.freshness}
            </Text>
            <Text>
              Unknowns:{" "}
              {candidate.criterionFindings
                .flatMap((finding) => finding.missingEvidence)
                .join("; ") || "none recorded"}
            </Text>
            <Text>
              Verified conflicts:{" "}
              {candidate.verifiedConflicts
                .map(
                  (conflict) =>
                    `${conflict.criterionId}: ${conflict.explanation} [${conflict.registryEvidenceRef}; patient evidence ${conflict.patientEvidenceRefs.join(", ")}; rule ${conflict.ruleVersion}]`,
                )
                .join("; ") || "none recorded"}
            </Text>
            <Text>Criterion evidence and provenance:</Text>
            {candidate.criterionFindings.map((finding) => (
              <Text key={finding.criterionId} style={styles.muted}>
                {finding.criterionKind} {finding.criterionId}: {finding.state} —{" "}
                {finding.criterionText}; registry evidence:{" "}
                {finding.registryEvidenceRef}; patient evidence:{" "}
                {finding.patientEvidenceRefs.join(", ") || "none"}; method:{" "}
                {finding.method} {finding.methodVersion}
              </Text>
            ))}
            <Text>
              Interventions:{" "}
              {candidate.interventions
                .map(
                  (intervention) =>
                    `${intervention.sourceName} (${intervention.type}; provenance ${intervention.provenance})`,
                )
                .join("; ") || "none reported"}
            </Text>
            <Text>
              Sites:{" "}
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
        <Text style={styles.heading}>Clinician review history</Text>
        {dispositions.length > 0 ? (
          dispositions.map((event) => (
            <View key={event.id} style={styles.item}>
              <Text>
                {event.createdAt}: {event.eventType}; {event.disposition};{" "}
                {event.reason}
              </Text>
              {event.correction ? (
                <Text style={styles.muted}>
                  Proposed correction to {event.correction.evidenceId}: “
                  {event.correction.proposedValue}” (
                  {event.correction.proposedVerification})
                </Text>
              ) : null}
            </View>
          ))
        ) : (
          <Text>No Review Dispositions have been recorded.</Text>
        )}
      </Page>
    </Document>,
  );
  return new Uint8Array(buffer);
}
