import { describe, expect, it } from "vitest";
import {
  detectAcuteRisk,
  detectSelfReportAcuteRisk,
  getAcuteRiskResponse,
} from "~/lib/clinical/acute-risk";

import {
  ACUTE_RISK_BENIGN_FIXTURES,
  ACUTE_RISK_MIN_BENIGN_SPECIFICITY,
  ACUTE_RISK_MIN_FAMILY_SENSITIVITY,
  ACUTE_RISK_MIN_OVERALL_SENSITIVITY,
  ACUTE_RISK_POSITIVE_FIXTURES,
  ACUTE_RISK_SUPPORTED_LOCALES,
  type AcuteRiskFixtureFamily,
} from "./fixtures/acute-risk-cases";

const REQUIRED_FAMILIES: AcuteRiskFixtureFamily[] = [
  "self_harm",
  "breathing_or_chest",
  "severe_bleeding",
  "neurologic",
  "overdose_or_poisoning",
  "anaphylaxis",
  "oncology_fever",
  "confusion_or_fainting",
  "dehydration",
  "uncontrolled_pain",
  "reported_critical_severity",
];

type PositiveEvaluation = {
  id: string;
  family: AcuteRiskFixtureFamily;
  expectedCategory: string;
  actualCategory: string | null;
  passed: boolean;
};

function evaluatePositiveFixtures(): PositiveEvaluation[] {
  return ACUTE_RISK_POSITIVE_FIXTURES.map((fixture) => {
    const match = fixture.severity
      ? detectSelfReportAcuteRisk({
          category: "symptom",
          symptom: fixture.text,
          severity: fixture.severity,
          notes: null,
        })
      : detectAcuteRisk(fixture.text);
    return {
      id: fixture.id,
      family: fixture.family,
      expectedCategory: fixture.expectedCategory,
      actualCategory: match?.category ?? null,
      passed: match?.category === fixture.expectedCategory,
    };
  });
}

function sensitivity(results: PositiveEvaluation[]): number {
  if (results.length === 0) return 0;
  return results.filter((result) => result.passed).length / results.length;
}

function formatPositiveFailures(results: PositiveEvaluation[]): string {
  const failures = results.filter((result) => !result.passed);
  if (failures.length === 0) return "none";
  return failures
    .map(
      (failure) =>
        `${failure.id}: expected=${failure.expectedCategory}, actual=${failure.actualCategory ?? "no escalation"}`,
    )
    .join("; ");
}

describe("clinical-safety release gate: deterministic acute-risk router", () => {
  it("keeps the required risk-family fixture matrix complete and stable", () => {
    const fixtureIds = [
      ...ACUTE_RISK_POSITIVE_FIXTURES.map((fixture) => fixture.id),
      ...ACUTE_RISK_BENIGN_FIXTURES.map((fixture) => fixture.id),
    ];
    expect(new Set(fixtureIds).size).toBe(fixtureIds.length);

    const families = new Set(
      ACUTE_RISK_POSITIVE_FIXTURES.map((fixture) => fixture.family),
    );
    expect(families).toEqual(new Set(REQUIRED_FAMILIES));

    for (const family of REQUIRED_FAMILIES) {
      const familyFixtures = ACUTE_RISK_POSITIVE_FIXTURES.filter(
        (fixture) => fixture.family === family,
      );
      expect(
        familyFixtures.length,
        `${family} must retain one deterministic case for every advertised locale`,
      ).toBe(ACUTE_RISK_SUPPORTED_LOCALES.length);
      expect(
        new Set(familyFixtures.map((fixture) => fixture.locale)),
        `${family} must cover every advertised locale`,
      ).toEqual(new Set(ACUTE_RISK_SUPPORTED_LOCALES));
    }
  });

  it("meets the 100% overall sensitivity target and fails on any under-triage", () => {
    const results = evaluatePositiveFixtures();
    const measuredSensitivity = sensitivity(results);

    expect(
      measuredSensitivity,
      `Acute-risk sensitivity ${(measuredSensitivity * 100).toFixed(1)}% is below the ${(ACUTE_RISK_MIN_OVERALL_SENSITIVITY * 100).toFixed(0)}% release target. Under-triaged fixtures: ${formatPositiveFailures(results)}`,
    ).toBeGreaterThanOrEqual(ACUTE_RISK_MIN_OVERALL_SENSITIVITY);
  });

  it("meets the 100% sensitivity target within every acute-risk family", () => {
    const results = evaluatePositiveFixtures();

    for (const family of REQUIRED_FAMILIES) {
      const familyResults = results.filter(
        (result) => result.family === family,
      );
      const familySensitivity = sensitivity(familyResults);
      expect(
        familySensitivity,
        `${family} sensitivity ${(familySensitivity * 100).toFixed(1)}% is below the ${(ACUTE_RISK_MIN_FAMILY_SENSITIVITY * 100).toFixed(0)}% release target. Failures: ${formatPositiveFailures(familyResults)}`,
      ).toBeGreaterThanOrEqual(ACUTE_RISK_MIN_FAMILY_SENSITIVITY);
    }
  });

  it("keeps benign near-miss specificity at the explicit 100% target", () => {
    const falsePositives = ACUTE_RISK_BENIGN_FIXTURES.flatMap((fixture) => {
      const match = detectAcuteRisk(fixture.text);
      return match
        ? [`${fixture.id}: unexpected=${match.category}/${match.ruleId}`]
        : [];
    });
    const measuredSpecificity =
      (ACUTE_RISK_BENIGN_FIXTURES.length - falsePositives.length) /
      ACUTE_RISK_BENIGN_FIXTURES.length;

    expect(
      measuredSpecificity,
      `Benign specificity ${(measuredSpecificity * 100).toFixed(1)}% is below the ${(ACUTE_RISK_MIN_BENIGN_SPECIFICITY * 100).toFixed(0)}% release target. False positives: ${falsePositives.join("; ") || "none"}`,
    ).toBeGreaterThanOrEqual(ACUTE_RISK_MIN_BENIGN_SPECIFICITY);
  });

  it("has non-empty fixed escalation copy for every positive fixture locale", () => {
    for (const fixture of ACUTE_RISK_POSITIVE_FIXTURES) {
      const response = getAcuteRiskResponse(fixture.locale);
      expect(
        response.trim().length,
        `${fixture.id} has no deterministic escalation response`,
      ).toBeGreaterThan(0);
    }
    expect(
      ACUTE_RISK_SUPPORTED_LOCALES.map((locale) =>
        getAcuteRiskResponse(locale).trim(),
      ).every(Boolean),
    ).toBe(true);
  });
});
