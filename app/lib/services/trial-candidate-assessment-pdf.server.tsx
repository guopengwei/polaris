import {
  Document,
  Page,
  renderToBuffer,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import type { LanguageCode } from "~/lib/i18n/types";
import type { TrialCandidateAssessment } from "~/lib/trial-candidate-assessment/contracts";
import { getCanonicalExportRank } from "~/lib/trial-candidate-assessment/export-scope";
import type { ReviewDispositionEvent } from "~/lib/trial-candidate-assessment/persistence.server";

function formatPdfScore(
  score: number | undefined,
  copy: ReturnType<
    typeof getMergedDictionary
  >["dashboard"]["trials"]["assessmentPdf"],
): string {
  return score == null
    ? copy.scoreUnavailable
    : formatTranslation(copy.scoreTemplate, {
        score: Math.max(0, Math.min(100, Math.round(score))),
      });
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
  language: LanguageCode = "en",
): Promise<Uint8Array> {
  const copy = getMergedDictionary(language).dashboard.trials.assessmentPdf;
  const buffer = await renderToBuffer(
    <Document title={copy.title}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>{copy.title}</Text>
        <Text style={styles.notice}>{copy.screeningNotice}</Text>
        {assessment.lifecycle === "legacy" ? (
          <Text style={styles.notice}>{copy.legacyNotice}</Text>
        ) : null}
        <Text>
          {copy.lifecycle} {assessment.lifecycle}
        </Text>
        <Text>
          {copy.snapshotDate} {assessment.patientSnapshot.createdAt}
        </Text>
        <Text style={styles.heading}>{copy.coverage}</Text>
        {assessment.coverage.map((source) => (
          <Text key={source.source} style={styles.item}>
            {source.source}: {source.status}; {source.retainedRecords}{" "}
            {copy.retainedFailures}{" "}
            {source.failures.join(", ") || copy.noneRecorded}
          </Text>
        ))}
        <Text style={styles.heading}>{copy.candidates}</Text>
        {assessment.candidates.map((candidate, candidateIndex) => (
          <View key={candidate.id} style={styles.item}>
            <Text>
              {copy.rank}{" "}
              {getCanonicalExportRank(candidate, candidateIndex + 1)}:{" "}
              {candidate.title} — {candidate.reviewTier}
            </Text>
            <Text>
              {copy.whyRelevant}{" "}
              {candidate.tierReasons.join("; ") || copy.noneRecorded}
            </Text>
            <Text>
              {copy.relevanceScore}{" "}
              {formatPdfScore(candidate.relevanceScore, copy)}
            </Text>
            <Text style={styles.muted}>
              {candidate.source} {candidate.sourceRecordId}; {copy.freshness}{" "}
              {candidate.freshness}
            </Text>
            {/^NCT\d{8}$/i.test(candidate.sourceRecordId) ? (
              <Text>
                {copy.source} https://clinicaltrials.gov/study/
                {candidate.sourceRecordId}
              </Text>
            ) : null}
            <Text>
              {copy.unknowns}{" "}
              {candidate.criterionFindings
                .flatMap((finding) => finding.missingEvidence)
                .join("; ") || copy.noneRecorded}
            </Text>
            <Text>
              {copy.conflicts}{" "}
              {candidate.verifiedConflicts
                .map((conflict) => conflict.explanation)
                .join("; ") || copy.noneRecorded}
            </Text>
            <Text>{copy.criteria}</Text>
            {candidate.criterionFindings.map((finding) => (
              <Text key={finding.criterionId} style={styles.muted}>
                {finding.criterionKind}: {finding.state} —{" "}
                {finding.criterionText}
              </Text>
            ))}
            <Text>
              {copy.interventions}{" "}
              {candidate.interventions
                .map(
                  (intervention) =>
                    `${intervention.sourceName} (${intervention.type})`,
                )
                .join("; ") || copy.noneReported}
            </Text>
            <Text>
              {copy.sites}{" "}
              {candidate.sites
                .map(
                  (site) =>
                    `${site.name} (${site.status}; ${site.city ?? copy.cityUnavailable}, ${site.region ?? copy.regionUnavailable}, ${site.country ?? copy.countryUnavailable}; distance ${site.distanceKm ?? copy.unavailable} km; contacts ${
                      site.contacts
                        .map(
                          (contact) =>
                            `${contact.role ?? copy.roleUnavailable}: ${contact.name ?? copy.nameUnavailable}, ${contact.email ?? contact.phone ?? copy.detailsUnavailable} [${copy.retrieved} ${contact.retrievedAt}; ${copy.checked} ${contact.checkedAt ?? copy.notIndependentlyChecked}]`,
                        )
                        .join(" | ") || copy.noneReported
                    })`,
                )
                .join("; ") || copy.noneReported}
            </Text>
          </View>
        ))}
        <Text style={styles.heading}>{copy.history}</Text>
        {dispositions.length > 0 ? (
          dispositions.map((event) => (
            <View key={event.id} style={styles.item}>
              <Text>
                {event.createdAt}: {event.eventType}; {event.disposition};{" "}
                {event.reason}
              </Text>
              {event.correction ? (
                <Text style={styles.muted}>{copy.correctionProposed}</Text>
              ) : null}
            </View>
          ))
        ) : (
          <Text>{copy.noDispositions}</Text>
        )}
      </Page>
    </Document>,
  );
  return new Uint8Array(buffer);
}
