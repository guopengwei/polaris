import { describe, expect, it } from "vitest";
import {
  extractCountriesFromLocation,
  extractCountryFromLocation,
  formatTrialPhaseLabel,
  getTrialMatchingProgress,
  locationMatchesCountry,
  normalizeTrialPhase,
  phaseComparator,
} from "~/lib/services/trial-matching/view-utils";

describe("trial matching view utils", () => {
  it("extracts the country from a location string", () => {
    expect(extractCountryFromLocation("Toronto, Ontario, Canada")).toBe(
      "Canada",
    );
    expect(extractCountryFromLocation("Berlin, Germany")).toBe("Germany");
    expect(extractCountryFromLocation(null)).toBeNull();
  });

  it("extracts and matches countries from multi-site location summaries", () => {
    const location =
      "Boston, Massachusetts, United States; Toronto, Ontario, Canada; +2 more";

    expect(extractCountriesFromLocation(location)).toEqual([
      "United States",
      "Canada",
    ]);
    expect(extractCountryFromLocation(location)).toBe("United States");
    expect(locationMatchesCountry(location, "Canada")).toBe(true);
    expect(locationMatchesCountry(location, "Germany")).toBe(false);
  });

  it("normalizes common trial phase formats", () => {
    expect(normalizeTrialPhase("Phase 2")).toBe("II");
    expect(normalizeTrialPhase("III")).toBe("III");
    expect(normalizeTrialPhase("2/3")).toBe("II/III");
    expect(normalizeTrialPhase("Dose escalation")).toBe("Dose escalation");
  });

  it("sorts normalized phases in expected order", () => {
    const phases = ["III", "I", "II/III", "II"];
    const sorted = phases.sort(phaseComparator);
    expect(sorted).toEqual(["I", "II", "II/III", "III"]);
    expect(formatTrialPhaseLabel("II", "Phase {phase}")).toBe("Phase II");
  });

  it("returns waiting phase for pending and queued statuses", () => {
    expect(getTrialMatchingProgress("pending")).toEqual({
      percent: 3,
      phase: "waiting",
    });
    expect(getTrialMatchingProgress("queued")).toEqual({
      percent: 8,
      phase: "waiting",
    });
  });

  it("returns searching phase when processing with no matches", () => {
    expect(getTrialMatchingProgress("processing", 0, 100)).toEqual({
      percent: 12,
      phase: "searching",
    });
  });

  it("computes analyzing progress from live match count", () => {
    const result = getTrialMatchingProgress("processing", 50, 100);
    expect(result.phase).toBe("analyzing");
    expect(result.percent).toBe(68);
  });

  it("caps progress at 95 when all matches are written", () => {
    const result = getTrialMatchingProgress("processing", 100, 100);
    expect(result.phase).toBe("saving");
    expect(result.percent).toBe(95);
  });

  it("returns done for completed and error for failed", () => {
    expect(getTrialMatchingProgress("completed")).toEqual({
      percent: 100,
      phase: "done",
    });
    expect(getTrialMatchingProgress("failed")).toEqual({
      percent: 0,
      phase: "error",
    });
  });
});
