import { describe, expect, it } from "vitest";

import { PhiAnonymizer } from "~/lib/anonymization/phi-anonymization";

describe("PhiAnonymizer", () => {
  it("redacts common PHI tokens", () => {
    const anonymizer = new PhiAnonymizer({ dateShiftDays: 5 });
    const input = [
      "Mr. John Doe",
      "visited 123 Main Street, Seattle, WA 98101",
      "Phone (415) 555-1234",
      "Email john@example.com",
      "MRN: 778899",
      "Account #54321",
    ].join(". ");

    const result = anonymizer.anonymize(input);

    expect(result).not.toMatch(/John|Doe|Seattle|415|54321/);
    expect(result).toContain("[NAME]");
    expect(result).toContain("[ADDRESS]");
    expect(result).toContain("[ZIP]");
    expect(result).toContain("[PHONE]");
    expect(result).toContain("[EMAIL]");
    expect(result).not.toMatch(/MRN:\s*\d+/);
    expect(result).not.toMatch(/Account\s+#?\s*\d+/);
  });

  it("shifts dates deterministically and caps ages", () => {
    const anonymizer = new PhiAnonymizer({ dateShiftDays: 10 });
    const input = "DOB 12/25/1999. Age: 93 years old.";

    const result = anonymizer.anonymize(input);

    expect(result).not.toContain("12/25/1999");
    expect(result).toContain("[DATE_SHIFT");
    expect(result).toContain(">89 years old");
  });

  it("removes all explicit dates when requested", () => {
    const anonymizer = new PhiAnonymizer({ dateShiftDays: 0 });
    const input = "Appointment on Jan 5, 2023 and 2023/01/05.";

    const result = anonymizer.anonymize(input, {
      removeAllDates: true,
      preserveAge: false,
    });

    const occurrences = (result.match(/\[DATE\]/g) ?? []).length;
    expect(occurrences).toBeGreaterThanOrEqual(2);
    expect(result).not.toMatch(/2023|Jan/);
  });
});
