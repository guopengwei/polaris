import { describe, expect, it } from "vitest";
import { PhiAnonymizer } from "../app/lib/anonymization/phi-anonymization";

describe("PhiAnonymizer identifier regressions", () => {
  it("removes uppercase, comma-separated, labelled, and clinician names", () => {
    const result = new PhiAnonymizer({ dateShiftDays: 0 }).anonymize(
      "Patient: DOE, JOHN; Name: JANE MARIE ROE; Dr JOHN SMITH reviewed this.",
      { removeAllDates: true },
    );

    expect(result).not.toContain("DOE");
    expect(result).not.toContain("JOHN");
    expect(result).not.toContain("JANE");
    expect(result).not.toContain("SMITH");
    expect(result).toContain("[NAME]");
  });

  it("removes alphanumeric medical record numbers and day-first dates", () => {
    const result = new PhiAnonymizer({ dateShiftDays: 0 }).anonymize(
      "DOB 5 May 1980; MRN: AB12345",
      { removeAllDates: true },
    );

    expect(result).not.toContain("5 May 1980");
    expect(result).not.toContain("AB12345");
    expect(result).toContain("[DATE]");
    expect(result).toContain("MRN: [REDACTED]");
  });
});
