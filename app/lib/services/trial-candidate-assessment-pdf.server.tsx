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

const V4_PDF_COPY = {
  sponsor: "Sponsor:",
  studyIntent: "Study intent:",
  assessmentCoverage: "Assessment coverage:",
  supported: "supported",
  possibleExclusions: "possible exclusions",
  questions: "questions",
  automaticUnconfirmed:
    "Automatic findings are unconfirmed and do not change study ordering.",
} as const;

const V5_PDF_COPY = {
  why: "Why it may fit:",
  screeningOutlook: "Screening outlook:",
  confirmationNeeded: "Confirmation needed:",
  nearestSite: "Registry-listed recruiting site:",
  proximityUnavailable: "Reliable proximity unavailable",
  straightLine: "km straight-line distance",
  portfolio: "Portfolio status:",
} as const;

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
  const threeAnswerCopy =
    getMergedDictionary(language).dashboard.trials.resultsExperience
      .threeAnswer ??
    getMergedDictionary("en").dashboard.trials.resultsExperience.threeAnswer;
  const safeSummaryOnly =
    assessment.contractVersion === "trial-candidate-assessment/4" &&
    assessment.patientSnapshot.evidence.length === 0;
  const versions = new Map(
    assessment.registryVersions.map((version) => [version.id, version]),
  );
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
            {safeSummaryOnly ? (
              <>
                <Text>
                  {copy.rank}{" "}
                  {getCanonicalExportRank(candidate, candidateIndex + 1)}:{" "}
                  {candidate.title}
                </Text>
                <Text>
                  {V4_PDF_COPY.sponsor}{" "}
                  {versions.get(candidate.registryVersionId)?.sponsor ??
                    copy.noneReported}
                </Text>
                <Text>
                  {V4_PDF_COPY.studyIntent}{" "}
                  {versions.get(candidate.registryVersionId)?.primaryPurpose ??
                    versions.get(candidate.registryVersionId)?.briefSummary ??
                    copy.noneReported}
                </Text>
                <Text>
                  {copy.interventions}{" "}
                  {candidate.interventions
                    .map((intervention) => intervention.sourceName)
                    .join("; ") || copy.noneReported}
                </Text>
                <Text>
                  {V4_PDF_COPY.assessmentCoverage}{" "}
                  {candidate.eligibilityAssessment?.status ?? "not-requested"}
                  {`; ${V4_PDF_COPY.supported} `}
                  {candidate.eligibilityAssessment?.automaticSupportedCount ??
                    0}
                  {`; ${V4_PDF_COPY.possibleExclusions} `}
                  {candidate.eligibilityAssessment
                    ?.automaticPossibleExclusionCount ?? 0}
                  {`; ${V4_PDF_COPY.questions} `}
                  {candidate.eligibilityAssessment?.automaticUnknownCount ?? 0}
                </Text>
                <Text style={styles.muted}>
                  {V4_PDF_COPY.automaticUnconfirmed}
                </Text>
              </>
            ) : candidate.clinicalRelevance &&
              candidate.screeningOutlook &&
              candidate.recruitingSiteProximity ? (
              <>
                <Text>
                  {copy.rank} {candidate.canonicalRank ?? candidateIndex + 1}:{" "}
                  {candidate.title}
                </Text>
                <Text>
                  {V5_PDF_COPY.why} {candidate.clinicalRelevance.summary}
                </Text>
                <Text>
                  {V5_PDF_COPY.screeningOutlook}{" "}
                  {candidate.screeningOutlook.label}
                </Text>
                <Text>
                  {V5_PDF_COPY.confirmationNeeded}{" "}
                  {candidate.screeningOutlook.confirmationNeeds.join("; ") ||
                    copy.noneRecorded}
                </Text>
                <Text>
                  {V5_PDF_COPY.nearestSite}{" "}
                  {candidate.recruitingSiteProximity.status === "definitive"
                    ? `${candidate.recruitingSiteProximity.siteName ?? candidate.recruitingSiteProximity.siteId}; ${candidate.recruitingSiteProximity.distanceKm} ${V5_PDF_COPY.straightLine}`
                    : `${V5_PDF_COPY.proximityUnavailable}; ${candidate.recruitingSiteProximity.limitation ?? copy.unavailable}`}
                </Text>
                <Text style={styles.muted}>
                  {candidate.recruitingSiteProximity.warning}
                </Text>
                <Text>
                  {V5_PDF_COPY.portfolio} {candidate.portfolioStatus}
                </Text>
                <Text style={styles.muted}>
                  {candidate.source} {candidate.sourceRecordId};{" "}
                  {copy.freshness} {candidate.recruitingSiteProximity.freshness}
                  ; {threeAnswerCopy?.sourceUpdated}{" "}
                  {candidate.recruitingSiteProximity.sourceUpdatedAt ??
                    copy.unavailable}
                </Text>
              </>
            ) : (
              <>
                <Text>
                  {copy.rank}{" "}
                  {getCanonicalExportRank(candidate, candidateIndex + 1)}:{" "}
                  {candidate.title} — {candidate.reviewTier}
                </Text>
                <Text>
                  {candidate.relevanceScore == null
                    ? // i18n-scan-ignore-next-line -- v3 governed staging terminology
                      "Why clinician review is warranted:"
                    : copy.whyRelevant}{" "}
                  {candidate.tierReasons.join("; ") || copy.noneRecorded}
                </Text>
                <Text>
                  {candidate.relevanceScore == null
                    ? // i18n-scan-ignore-next-line -- v3 governed staging terminology
                      `Review Priority: ${candidate.reviewTier}`
                    : `${copy.relevanceScore} ${formatPdfScore(candidate.relevanceScore, copy)}`}
                </Text>
                <Text style={styles.muted}>
                  {candidate.source} {candidate.sourceRecordId};{" "}
                  {copy.freshness} {candidate.freshness}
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
              </>
            )}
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
