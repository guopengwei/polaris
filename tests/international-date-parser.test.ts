import { describe, expect, it } from "vitest";

import {
  extractDatesFromText,
  parseFirstValidDate,
  parseInternationalDate,
} from "~/lib/clinical/international-date-parser";

describe("parseInternationalDate", () => {
  describe("ISO formats", () => {
    it("parses compact YYYYMMDD dates", () => {
      expect(parseInternationalDate("20250916")).toBe("2025-09-16");
      expect(parseInternationalDate("20240229")).toBe("2024-02-29");
      for (const input of [
        "20250229",
        "20250230",
        "20251316",
        "20250900",
        "2025091",
        "1202509160",
        "16092025",
      ]) {
        expect(parseInternationalDate(input)).toBeNull();
      }
    });

    it("parses ISO format (YYYY-MM-DD)", () => {
      expect(parseInternationalDate("2025-01-15")).toBe("2025-01-15");
      expect(parseInternationalDate("2024-12-31")).toBe("2024-12-31");
      expect(parseInternationalDate("2025-02-28")).toBe("2025-02-28");
    });

    it("parses ISO format with slashes (YYYY/MM/DD)", () => {
      expect(parseInternationalDate("2025/01/15")).toBe("2025-01-15");
      expect(parseInternationalDate("2024/12/31")).toBe("2024-12-31");
    });

    it("handles single-digit months and days", () => {
      expect(parseInternationalDate("2025-1-5")).toBe("2025-01-05");
      expect(parseInternationalDate("2025/3/9")).toBe("2025-03-09");
    });
  });

  describe("US formats (MM/DD/YYYY)", () => {
    it("parses US date format with slashes", () => {
      expect(parseInternationalDate("01/15/2025")).toBe("2025-01-15");
      expect(parseInternationalDate("12/31/2024")).toBe("2024-12-31");
    });

    it("parses US date format with dashes", () => {
      expect(parseInternationalDate("01-15-2025")).toBe("2025-01-15");
      expect(parseInternationalDate("12-31-2024")).toBe("2024-12-31");
    });

    it("disambiguates MM/DD/YYYY when day > 12", () => {
      expect(parseInternationalDate("02/25/2025")).toBe("2025-02-25");
      expect(parseInternationalDate("03/20/2025")).toBe("2025-03-20");
    });
  });

  describe("European formats (DD/MM/YYYY)", () => {
    it("parses European date format with slashes", () => {
      // When day > 12, it's unambiguous
      expect(parseInternationalDate("15/01/2025")).toBe("2025-01-15");
      expect(parseInternationalDate("31/12/2024")).toBe("2024-12-31");
    });

    it("parses European date format with dashes", () => {
      expect(parseInternationalDate("15-01-2025")).toBe("2025-01-15");
      expect(parseInternationalDate("31-12-2024")).toBe("2024-12-31");
    });

    it("parses European date format with dots", () => {
      expect(parseInternationalDate("15.01.2025")).toBe("2025-01-15");
      expect(parseInternationalDate("31.12.2024")).toBe("2024-12-31");
    });

    it("rejects ambiguous dates instead of assuming a regional order", () => {
      expect(parseInternationalDate("05/06/2025")).toBeNull();
    });
  });

  describe("Asian formats", () => {
    it("parses Chinese/Japanese format (YYYY年MM月DD日)", () => {
      expect(parseInternationalDate("2025年01月15日")).toBe("2025-01-15");
      expect(parseInternationalDate("2024年12月31日")).toBe("2024-12-31");
    });

    it("parses Chinese/Japanese format without day character", () => {
      expect(parseInternationalDate("2025年1月15")).toBe("2025-01-15");
    });
  });

  describe("Text-based formats", () => {
    describe("English", () => {
      it("parses Month Day, Year format", () => {
        expect(parseInternationalDate("January 15, 2025")).toBe("2025-01-15");
        expect(parseInternationalDate("December 31, 2024")).toBe("2024-12-31");
      });

      it("parses abbreviated months", () => {
        expect(parseInternationalDate("Jan 15, 2025")).toBe("2025-01-15");
        expect(parseInternationalDate("Feb 28, 2025")).toBe("2025-02-28");
        expect(parseInternationalDate("Mar 10, 2025")).toBe("2025-03-10");
        expect(parseInternationalDate("Apr 5, 2025")).toBe("2025-04-05");
        expect(parseInternationalDate("Sept 15, 2025")).toBe("2025-09-15");
      });

      it("parses Day Month Year format", () => {
        expect(parseInternationalDate("15 January 2025")).toBe("2025-01-15");
        expect(parseInternationalDate("31 December 2024")).toBe("2024-12-31");
      });

      it("parses without commas", () => {
        expect(parseInternationalDate("Jan 15 2025")).toBe("2025-01-15");
        expect(parseInternationalDate("15 Jan 2025")).toBe("2025-01-15");
      });
    });

    describe("Spanish", () => {
      it("parses Spanish month names", () => {
        expect(parseInternationalDate("15 enero 2025")).toBe("2025-01-15");
        expect(parseInternationalDate("28 febrero 2025")).toBe("2025-02-28");
        expect(parseInternationalDate("10 marzo 2025")).toBe("2025-03-10");
        expect(parseInternationalDate("5 abril 2025")).toBe("2025-04-05");
        expect(parseInternationalDate("1 mayo 2025")).toBe("2025-05-01");
        expect(parseInternationalDate("15 diciembre 2025")).toBe("2025-12-15");
      });

      it("parses abbreviated Spanish months", () => {
        expect(parseInternationalDate("15 ene 2025")).toBe("2025-01-15");
        expect(parseInternationalDate("5 abr 2025")).toBe("2025-04-05");
        expect(parseInternationalDate("15 dic 2025")).toBe("2025-12-15");
      });
    });

    describe("French", () => {
      it("parses French month names", () => {
        expect(parseInternationalDate("15 janvier 2025")).toBe("2025-01-15");
        expect(parseInternationalDate("28 février 2025")).toBe("2025-02-28");
        expect(parseInternationalDate("10 mars 2025")).toBe("2025-03-10");
        expect(parseInternationalDate("5 avril 2025")).toBe("2025-04-05");
        expect(parseInternationalDate("1 mai 2025")).toBe("2025-05-01");
        expect(parseInternationalDate("15 décembre 2025")).toBe("2025-12-15");
      });

      it("handles accents and variations", () => {
        expect(parseInternationalDate("28 fevrier 2025")).toBe("2025-02-28");
        expect(parseInternationalDate("15 decembre 2025")).toBe("2025-12-15");
      });
    });

    describe("German", () => {
      it("parses German month names", () => {
        expect(parseInternationalDate("15 Januar 2025")).toBe("2025-01-15");
        expect(parseInternationalDate("28 Februar 2025")).toBe("2025-02-28");
        expect(parseInternationalDate("10 März 2025")).toBe("2025-03-10");
        expect(parseInternationalDate("15 Dezember 2025")).toBe("2025-12-15");
      });

      it("handles German abbreviations", () => {
        expect(parseInternationalDate("15 Jän 2025")).toBe("2025-01-15");
        expect(parseInternationalDate("10 Mär 2025")).toBe("2025-03-10");
        expect(parseInternationalDate("15 Dez 2025")).toBe("2025-12-15");
      });
    });

    describe("Portuguese", () => {
      it("parses Portuguese month names", () => {
        expect(parseInternationalDate("15 janeiro 2025")).toBe("2025-01-15");
        expect(parseInternationalDate("28 fevereiro 2025")).toBe("2025-02-28");
        expect(parseInternationalDate("10 março 2025")).toBe("2025-03-10");
        expect(parseInternationalDate("15 dezembro 2025")).toBe("2025-12-15");
      });
    });

    describe("Italian", () => {
      it("parses Italian month names", () => {
        expect(parseInternationalDate("15 gennaio 2025")).toBe("2025-01-15");
        expect(parseInternationalDate("28 febbraio 2025")).toBe("2025-02-28");
        expect(parseInternationalDate("10 marzo 2025")).toBe("2025-03-10");
        expect(parseInternationalDate("15 dicembre 2025")).toBe("2025-12-15");
      });
    });
  });

  describe("Validation", () => {
    it("rejects invalid dates", () => {
      expect(parseInternationalDate("2025-02-30")).toBeNull(); // Feb 30 doesn't exist
      expect(parseInternationalDate("2025-13-01")).toBeNull(); // Month 13 doesn't exist
      expect(parseInternationalDate("2025-00-15")).toBeNull(); // Month 0 doesn't exist
      expect(parseInternationalDate("2025-01-32")).toBeNull(); // Day 32 doesn't exist
    });

    it("rejects invalid year ranges", () => {
      expect(parseInternationalDate("1899-01-15")).toBeNull(); // Too old
      expect(parseInternationalDate("2101-01-15")).toBeNull(); // Too far in future
    });

    it("handles leap years correctly", () => {
      expect(parseInternationalDate("2024-02-29")).toBe("2024-02-29"); // 2024 is leap year
      expect(parseInternationalDate("2025-02-29")).toBeNull(); // 2025 is not leap year
    });

    it("returns null for empty or invalid input", () => {
      expect(parseInternationalDate("")).toBeNull();
      expect(parseInternationalDate("   ")).toBeNull();
      expect(parseInternationalDate("not a date")).toBeNull();
      expect(parseInternationalDate("abc/def/ghij")).toBeNull();
    });
  });

  describe("Real-world lab report formats", () => {
    it("parses Quest Diagnostics format", () => {
      expect(parseInternationalDate("01/15/2025")).toBe("2025-01-15");
    });

    it("parses LabCorp format", () => {
      expect(parseInternationalDate("15-Jan-2025")).toBe("2025-01-15");
    });

    it("parses European lab format", () => {
      expect(parseInternationalDate("15.01.2025")).toBe("2025-01-15");
    });

    it("parses Asian hospital format", () => {
      expect(parseInternationalDate("2025年1月15日")).toBe("2025-01-15");
    });

    it("parses UK NHS format", () => {
      expect(parseInternationalDate("15/01/2025")).toBe("2025-01-15");
    });
  });
});

describe("parseFirstValidDate", () => {
  it("returns first valid date from array", () => {
    const dates = ["invalid", "2025-01-15", "2025-02-20"];
    expect(parseFirstValidDate(dates)).toBe("2025-01-15");
  });

  it("returns null if no valid dates", () => {
    const dates = ["invalid", "not a date", "abc"];
    expect(parseFirstValidDate(dates)).toBeNull();
  });

  it("handles empty array", () => {
    expect(parseFirstValidDate([])).toBeNull();
  });
});

describe("extractDatesFromText", () => {
  it("extracts multiple dates from text", () => {
    const text = "Report Date: 2025-01-15. Collection Date: 2025-01-10.";
    const dates = extractDatesFromText(text);
    expect(dates).toContain("2025-01-15");
    expect(dates).toContain("2025-01-10");
  });

  it("extracts text-based dates", () => {
    const text =
      "Specimen collected on 15 January 2025 and finalized on Jan 20 2025.";
    const dates = extractDatesFromText(text);
    expect(dates).toContain("2025-01-15");
    expect(dates).toContain("2025-01-20");
  });

  it("removes duplicate dates", () => {
    const text = "Date: 2025-01-15. Repeated: 2025-01-15.";
    const dates = extractDatesFromText(text);
    expect(dates).toEqual(["2025-01-15"]);
  });

  it("returns empty array for text with no dates", () => {
    const text = "This text has no dates.";
    const dates = extractDatesFromText(text);
    expect(dates).toEqual([]);
  });
});
