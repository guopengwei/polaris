import { describe, expect, it } from "vitest";
import {
  extractCountryFromLocation,
  formatTrialPhaseLabel,
  getTrialMatchingJobProgress,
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

  it("maps job status to a stable progress estimate", () => {
    expect(getTrialMatchingJobProgress("pending")).toBe(5);
    expect(getTrialMatchingJobProgress("queued")).toBe(15);
    expect(getTrialMatchingJobProgress("processing")).toBe(65);
    expect(getTrialMatchingJobProgress("completed")).toBe(100);
    expect(getTrialMatchingJobProgress("failed")).toBe(0);
  });
});
